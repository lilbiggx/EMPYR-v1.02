import test from "node:test";
import assert from "node:assert/strict";
import { findUndefinedRefErrors } from "../scripts/check-undefined-refs.mjs";

test("all JS, JSX, TS, and TSX files in src/ have zero undefined identifiers or missing JSX imports", () => {
  const errors = findUndefinedRefErrors(process.cwd());
  assert.deepEqual(errors, [], `Found undefined references:\n${errors.join("\n")}`);
});
