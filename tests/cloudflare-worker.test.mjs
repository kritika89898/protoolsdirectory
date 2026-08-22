import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const adminEmail = "kritikabhanariya101@gmail.com";
const baseEnv = {
  AUTH_PROVIDER: "cloudflare_access",
  ADMIN_EMAILS: adminEmail,
  ADMIN_USER_IDS: "",
  CF_ACCESS_TEAM_DOMAIN: "protools-test.cloudflareaccess.com",
  CF_ACCESS_AUD: "test-audience",
};

test("public pages remain public while both admin aliases require authentication", async () => {
  const home = await worker.fetch(new Request("https://example.test/"), baseEnv, {});
  assert.equal(home.status, 200);
  for (const path of ["/admin", "/admin.html"]) {
    const response = await worker.fetch(new Request(`https://example.test${path}`), baseEnv, {});
    assert.equal(response.status, 401);
  }
});

test("OpenAI-style headers cannot bypass Cloudflare authentication mode", async () => {
  const response = await worker.fetch(new Request("https://example.test/admin", { headers: {
    "oai-authenticated-user-email": adminEmail,
    "oai-authenticated-user-id": "spoofed-id",
  } }), baseEnv, {});
  assert.equal(response.status, 401);
});

test("Cloudflare runtime identity is still checked against the administrator allowlist", async () => {
  const denied = await worker.fetch(new Request("https://example.test/admin"), baseEnv, {
    access: { getIdentity: async () => ({ email: "someone@example.com", id: "other" }) },
  });
  assert.equal(denied.status, 403);
  const allowed = await worker.fetch(new Request("https://example.test/admin"), baseEnv, {
    access: { getIdentity: async () => ({ email: adminEmail, id: "owner" }) },
  });
  assert.equal(allowed.status, 200);
  const html = await allowed.text();
  assert.match(html, /protected by Cloudflare Access/);
  assert.match(html, /Sign out/);
  const crossSiteMutation = await worker.fetch(new Request("https://example.test/api/admin/submissions/1", {
    method: "PATCH",
    headers: { origin: "https://attacker.example" },
  }), baseEnv, { access: { getIdentity: async () => ({ email: adminEmail, id: "owner" }) } });
  assert.equal(crossSiteMutation.status, 403);
});

test("validates the Access JWT signature, issuer, audience, expiry, and email", async () => {
  const keyPair = await webcrypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const publicJwk = await webcrypto.subtle.exportKey("jwk", keyPair.publicKey);
  publicJwk.kid = "test-key";
  publicJwk.alg = "RS256";
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => String(input).endsWith("/cdn-cgi/access/certs")
    ? Response.json({ keys: [publicJwk] })
    : originalFetch(input);
  try {
    const now = Math.floor(Date.now() / 1000);
    const token = await signJwt(keyPair.privateKey, {
      aud: [baseEnv.CF_ACCESS_AUD],
      email: adminEmail,
      exp: now + 300,
      iat: now,
      iss: `https://${baseEnv.CF_ACCESS_TEAM_DOMAIN}`,
      sub: "access-user-id",
    });
    const allowed = await worker.fetch(new Request("https://example.test/admin", {
      headers: { "Cf-Access-Jwt-Assertion": token },
    }), baseEnv, {});
    assert.equal(allowed.status, 200);

    const wrongAudience = await signJwt(keyPair.privateKey, {
      aud: ["wrong-audience"], email: adminEmail, exp: now + 300, iat: now,
      iss: `https://${baseEnv.CF_ACCESS_TEAM_DOMAIN}`, sub: "access-user-id",
    });
    const denied = await worker.fetch(new Request("https://example.test/admin", {
      headers: { "Cf-Access-Jwt-Assertion": wrongAudience },
    }), baseEnv, {});
    assert.equal(denied.status, 401);

    const expired = await signJwt(keyPair.privateKey, {
      aud: [baseEnv.CF_ACCESS_AUD], email: adminEmail, exp: now - 1, iat: now - 300,
      iss: `https://${baseEnv.CF_ACCESS_TEAM_DOMAIN}`, sub: "access-user-id",
    });
    const expiredResponse = await worker.fetch(new Request("https://example.test/admin", {
      headers: { "Cf-Access-Jwt-Assertion": expired },
    }), baseEnv, {});
    assert.equal(expiredResponse.status, 401);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

async function signJwt(privateKey, payload) {
  const header = encode({ alg: "RS256", kid: "test-key", typ: "JWT" });
  const body = encode(payload);
  const message = new TextEncoder().encode(`${header}.${body}`);
  const signature = await webcrypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, message);
  return `${header}.${body}.${Buffer.from(signature).toString("base64url")}`;
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}
