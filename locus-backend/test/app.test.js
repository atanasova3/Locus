const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

let server;
let base;

test.before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

const post = (path, body, headers = {}) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });

test("paid endpoints need a signed-in user", async () => {
  for (const path of [
    "/api/trips/generate",
    "/api/trips/chat",
    "/api/trips/chat/stream",
    "/api/voice/speak",
    "/api/guide/narrate",
  ]) {
    const res = await post(path, "{}");
    assert.equal(res.status, 401, path);
  }
  assert.equal((await fetch(`${base}/api/trips/saved`)).status, 401);
});

test("voice status stays public", async () => {
  assert.equal((await fetch(`${base}/api/voice/status`)).status, 200);
});

test("unknown routes give 404 JSON", async () => {
  const res = await fetch(`${base}/api/nothing`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: "Not found" });
});

test("broken and huge bodies are refused cleanly", async () => {
  assert.equal((await post("/api/login", "{bad json")).status, 400);
  const huge = JSON.stringify({ email: "a".repeat(2 * 1024 * 1024) });
  assert.equal((await post("/api/login", huge)).status, 413);
});
