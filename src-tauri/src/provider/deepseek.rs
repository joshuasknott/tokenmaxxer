//! DeepSeek API provider.
//!
//! Fetches the user balance from `https://api.deepseek.com/user/balance`
//! and converts it to GBP.

use super::{CostEstimate, Credentials, FetchResult, Provider, ProviderError, Snapshot};
use async_trait::async_trait;
use chrono::Utc;
use serde::Deserialize;

const BALANCE_URL: &str = "https://api.deepseek.com/user/balance";
const USD_TO_GBP: f64 = 0.79;
const CNY_TO_GBP: f64 = 0.11;

#[derive(Debug, Clone, Deserialize)]
pub struct DeepSeekCreds {
    pub api_key: String,
}

pub struct DeepSeekProvider {
    client: reqwest::Client,
}

impl DeepSeekProvider {
    pub fn new() -> Self {
        let client = reqwest::Client::builder()
            .user_agent("tokenmaxxer")
            .build()
            .expect("failed to build reqwest client");
        Self { client }
    }

    fn parse_creds(creds: &Credentials) -> Result<String, ProviderError> {
        // Support both a raw string (direct API key) and a JSON object containing `api_key`
        if let Some(s) = creds.as_str() {
            return Ok(s.to_string());
        }
        if let Some(obj) = creds.as_object() {
            if let Some(key) = obj.get("api_key").and_then(|v| v.as_str()) {
                return Ok(key.to_string());
            }
        }
        Err(ProviderError::InvalidCredentials(
            "expected a DeepSeek API key string or JSON with api_key".into(),
        ))
    }

    async fn fetch_balance(
        &self,
        api_key: &str,
        account_id: &str,
    ) -> Result<Snapshot, ProviderError> {
        let resp = self
            .client
            .get(BALANCE_URL)
            .bearer_auth(api_key)
            .send()
            .await?;

        if resp.status() == reqwest::StatusCode::UNAUTHORIZED {
            return Err(ProviderError::InvalidCredentials(
                "unauthorized - API key may be invalid".into(),
            ));
        }

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(ProviderError::Protocol(format!(
                "DeepSeek balance check failed ({status}): {body}"
            )));
        }

        #[derive(Deserialize)]
        struct BalanceInfo {
            currency: String,
            total_balance: String,
        }

        #[derive(Deserialize)]
        struct DeepSeekBalanceResponse {
            is_available: bool,
            balance_infos: Vec<BalanceInfo>,
        }

        let payload: DeepSeekBalanceResponse = resp
            .json()
            .await
            .map_err(|e| ProviderError::Protocol(format!("balance parse: {e}")))?;

        if !payload.is_available {
            return Err(ProviderError::Other(
                "DeepSeek API balance is unavailable".into(),
            ));
        }

        let info = payload.balance_infos.first();
        let balance_gbp = info.and_then(|i| convert_balance(&i.currency, &i.total_balance));

        let now = Utc::now();
        Ok(Snapshot {
            account_id: account_id.to_string(),
            timestamp: now.timestamp_millis(),
            plan_name: Some(match info {
                Some(i) if balance_gbp.is_some() => format!("Pay-as-you-go ({})", i.currency),
                _ => "Pay-as-you-go".into(),
            }),
            account_detail: Some("DeepSeek Account".into()),
            provider_kind: Some("deepseek".into()),
            windows: vec![],
            cost: CostEstimate::default(),
            balance_gbp,
            is_stale: false,
            error: None,
        })
    }
}

#[async_trait]
impl Provider for DeepSeekProvider {
    async fn validate(&self, creds: &Credentials) -> Result<(), ProviderError> {
        let key = Self::parse_creds(creds)?;
        self.fetch_balance(&key, "validate").await?;
        Ok(())
    }

    async fn fetch(
        &self,
        account_id: &str,
        creds: &Credentials,
    ) -> Result<FetchResult, ProviderError> {
        let key = Self::parse_creds(creds)?;
        let snapshot = self.fetch_balance(&key, account_id).await?;
        Ok(FetchResult::snapshot_only(snapshot))
    }
}

fn convert_balance(currency: &str, amount: &str) -> Option<f64> {
    let rate = match currency {
        "USD" => USD_TO_GBP,
        "CNY" => CNY_TO_GBP,
        _ => return None,
    };
    amount
        .parse::<f64>()
        .ok()
        .filter(|v| v.is_finite())
        .map(|v| v * rate)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distinguish_zero_from_unknown_balance() {
        assert_eq!(convert_balance("USD", "0"), Some(0.0));
        assert_eq!(convert_balance("CNY", "1"), Some(CNY_TO_GBP));
        assert_eq!(convert_balance("USD", "NaN"), None);
        assert_eq!(convert_balance("USD", ""), None);
        assert_eq!(convert_balance("unknown", "1"), None);
    }
}
