const test = require("node:test");
const assert = require("node:assert/strict");
const { rateLimit } = require("../src/middleware/rateLimit");
const { requireUser } = require("../src/middleware/requireUser");

function fakeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    set(k, v) {
      this.headers[k] = v;
      return this;
    },
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

test("rate limit blocks after the limit, per user", () => {
  const limit = rateLimit({ name: "t", limit: 2, windowMs: 60000 });
  const run = (id) => {
    const res = fakeRes();
    let passed = false;
    limit({ user: { id } }, res, () => (passed = true));
    return { passed, res };
  };
  assert.ok(run("u1").passed);
  assert.ok(run("u1").passed);
  const third = run("u1");
  assert.equal(third.passed, false);
  assert.equal(third.res.statusCode, 429);
  assert.ok(Number(third.res.headers["Retry-After"]) > 0);
  assert.ok(run("u2").passed, "another user is not affected");
});

test("requireUser needs a valid bearer token", async () => {
  const check = async (token) =>
    token === "good" ? { data: { user: { id: "u1" } } } : { error: new Error("bad") };
  const guard = requireUser({ check });
  const call = async (auth) => {
    const req = { get: () => auth };
    const res = fakeRes();
    let passed = false;
    await guard(req, res, () => (passed = true));
    return { req, res, passed };
  };

  const none = await call("");
  assert.equal(none.res.statusCode, 401);
  const bad = await call("Bearer nope");
  assert.equal(bad.res.statusCode, 401);
  const good = await call("Bearer good");
  assert.ok(good.passed);
  assert.equal(good.req.user.id, "u1");
});
