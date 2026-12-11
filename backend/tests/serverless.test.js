const test = require("node:test");
const assert = require("node:assert/strict");

test("server exports an Express application without starting a listener", () => {
  const app = require("../server");

  assert.equal(typeof app, "function");
});
