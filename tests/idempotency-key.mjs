import assert from "node:assert/strict";

import { createIdempotencyKey } from "../src/utils/idempotency-key.ts";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function assertKeys() {
  const keys = Array.from({ length: 100 }, createIdempotencyKey);
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, keys.length);
}

assertKeys();

// Pages opened over plain HTTP on a LAN address have no crypto.randomUUID.
const randomUUID = crypto.randomUUID;
crypto.randomUUID = undefined;
try {
  assertKeys();
} finally {
  crypto.randomUUID = randomUUID;
}

console.log("idempotency key: ok");
