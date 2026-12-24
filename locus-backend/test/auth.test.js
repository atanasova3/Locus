const test = require("node:test");
const assert = require("node:assert/strict");
const { stubModule } = require("./helpers");

// Fake email and Supabase
const sent = [];
const created = [];
stubModule("src/services/emailService.js", {
  sendVerificationCode: async (email, code) => sent.push({ email, code }),
});
stubModule("src/config/supabase.js", {
  hasSupabaseCredentials: true,
  supabaseServiceRoleKey: "secret",
  supabaseAdminClient: {
    auth: {
      admin: {
        createUser: async (u) => {
          if (created.some((c) => c.email === u.email))
            return { error: new Error("User already registered") };
          created.push(u);
          return { data: { user: { id: `id-${created.length}`, email: u.email } } };
        },
      },
    },
  },
  sessionClient: () => ({
    auth: {
      signInWithPassword: async ({ email, password }) => {
        const user = created.find((c) => c.email === email && c.password === password);
        return user
          ? {
              data: {
                user,
                session: { access_token: "at", refresh_token: "rt", expires_at: 1, extra: "x" },
              },
            }
          : { error: new Error("Invalid login credentials") };
      },
    },
  }),
});

const auth = require("../src/services/authService");
const lastCode = () => sent.at(-1).code;

test("a code only works for its own sign-up", async () => {
  const victim = await auth.startRegistration({
    username: "v",
    email: "Same@Example.com",
    password: "victimpass",
  });
  const victimCode = lastCode();
  assert.equal(victim.email, "same@example.com");

  await assert.rejects(
    auth.startRegistration({ username: "a", email: "same@example.com", password: "attackerpass" }),
    (e) => e.statusCode === 429
  );

  const wrong = victimCode === "0000" ? "1111" : "0000";
  await assert.rejects(
    auth.verifyRegistration({ registrationId: victim.registrationId, code: wrong }),
    /not correct/
  );

  const done = await auth.verifyRegistration({
    registrationId: victim.registrationId,
    code: victimCode,
  });
  assert.equal(created[0].password, "victimpass");
  assert.deepEqual(done.session, { access_token: "at", refresh_token: "rt", expires_at: 1 });

  await assert.rejects(
    auth.verifyRegistration({ registrationId: victim.registrationId, code: victimCode }),
    (e) => e.statusCode === 410
  );
});

test("wrong codes are limited per sign-up", async () => {
  const r = await auth.startRegistration({
    username: "x",
    email: "limit@example.com",
    password: "secret1",
  });
  const right = lastCode();
  const wrong = right === "0000" ? "1111" : "0000";
  for (let i = 0; i < 5; i++) {
    await assert.rejects(
      auth.verifyRegistration({ registrationId: r.registrationId, code: wrong }),
      /not correct/
    );
  }
  await assert.rejects(
    auth.verifyRegistration({ registrationId: r.registrationId, code: right }),
    (e) => e.statusCode === 429
  );
});

test("bad input is refused before an email is sent", async () => {
  const before = sent.length;
  await assert.rejects(
    auth.startRegistration({ username: "x", email: "nope", password: "secret1" }),
    /valid email/
  );
  await assert.rejects(
    auth.startRegistration({ username: "x", email: "a@b.co", password: "123" }),
    /6 characters/
  );
  assert.equal(sent.length, before);
});

test("an existing account gets a clear 409", async () => {
  created.push({ email: "taken@example.com", password: "whatever" });
  const r = await auth.startRegistration({
    username: "x",
    email: "taken@example.com",
    password: "another",
  });
  await assert.rejects(
    auth.verifyRegistration({ registrationId: r.registrationId, code: lastCode() }),
    (e) => e.statusCode === 409 && /already has an account/.test(e.message)
  );
});

test("login returns only the session tokens", async () => {
  const out = await auth.loginUser({ email: " SAME@example.com ", password: "victimpass" });
  assert.deepEqual(out.session, { access_token: "at", refresh_token: "rt", expires_at: 1 });
  await assert.rejects(
    auth.loginUser({ email: "same@example.com", password: "wrong" }),
    (e) => e.statusCode === 401
  );
});
