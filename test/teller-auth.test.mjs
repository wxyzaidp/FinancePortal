import test from "node:test"
import assert from "node:assert/strict"

import { normalizePem } from "../lib/teller-auth.ts"

test("normalizePem restores a single-line certificate environment variable", () => {
  const input = "-----BEGIN CERTIFICATE----- QUJD REVGRw== -----END CERTIFICATE-----"

  assert.equal(
    normalizePem(input),
    "-----BEGIN CERTIFICATE-----\nQUJDREVGRw==\n-----END CERTIFICATE-----\n",
  )
})

test("normalizePem preserves valid PEM content", () => {
  const input = "-----BEGIN PRIVATE KEY-----\nQUJDREVGRw==\n-----END PRIVATE KEY-----\n"

  assert.equal(normalizePem(input), input)
})

test("normalizePem rejects malformed values", () => {
  assert.throws(() => normalizePem("not a pem"), /Invalid PEM value/)
})
