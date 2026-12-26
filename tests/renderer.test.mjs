import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

test("Remotion's encoder process launcher can start a child process", async () => {
  // Exercise the renderer's own execa resolution without requiring a browser or video encode.
  const cli = createRequire(import.meta.resolve("@remotion/cli"));
  const renderer = createRequire(cli.resolve("@remotion/renderer"));
  const execa = renderer("execa");
  const { stdout } = await execa(process.execPath, ["--version"]);
  assert.equal(stdout, process.version);
});
