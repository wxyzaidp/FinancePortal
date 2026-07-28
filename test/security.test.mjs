import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const debugRoute = path.join(process.cwd(), "app", "api", "test-teller", "route.ts")

test("production source does not expose the Teller diagnostic endpoint", () => {
  assert.equal(fs.existsSync(debugRoute), false)
})
