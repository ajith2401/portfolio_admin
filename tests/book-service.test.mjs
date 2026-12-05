import test from "node:test";
import assert from "node:assert/strict";
import { buildBookChanges } from "../src/lib/book-service.js";
import { notifyPortfolio } from "../src/lib/revalidate.js";

test("create requires title, description and a sane publishYear", () => {
  assert.ok(buildBookChanges({}).errors.length >= 3);
  assert.equal(buildBookChanges({ title: "T", description: "D", publishYear: 2024 }).errors.length, 0);
  assert.ok(buildBookChanges({ title: "T", description: "D", publishYear: 12 }).errors.length);
});

test("status must be a known value; unknown and null are rejected, never stored", () => {
  for (const status of ["scheduled", null, "Published", 1]) {
    assert.ok(buildBookChanges({ status }, { partial: true }).errors.length, String(status));
  }
  for (const status of ["draft", "published", "archived"]) assert.equal(buildBookChanges({ status }, { partial: true }).changes.status, status);
});

test("fields outside the whitelist cannot be set (mass assignment)", () => {
  const { changes } = buildBookChanges({ title: "T", reviews: [{ rating: 5 }], shortCode: "x", averageRating: 5, slugHistory: [{ slug: "a" }], performance: { views: 9 }, _id: "z" }, { partial: true });
  assert.deepEqual(Object.keys(changes), ["title"]);
});

test("Tamil titles are NFC-normalised and trimmed", () => {
  assert.equal(buildBookChanges({ title: "  கோல் " }, { partial: true }).changes.title, "கோல்".normalize("NFC"));
});

test("notifyPortfolio sends the section and previous slugs, with the bearer secret", async () => {
  let seen;
  const r = await notifyPortfolio(
    { slug: "new", previousSlugs: ["old"], section: "book" },
    { env: { PORTFOLIO_REVALIDATE_URL: "http://127.0.0.1:9/api/revalidate", REVALIDATE_SECRET: "s".repeat(20) }, fetchImpl: async (u, o) => { seen = o; return { ok: true }; } },
  );
  assert.equal(r.status, "ok");
  assert.deepEqual(JSON.parse(seen.body), { slug: "new", section: "book", previousSlugs: ["old"] });
  assert.equal(seen.headers.Authorization, "Bearer " + "s".repeat(20));
  assert.equal(seen.redirect, "manual"); // redirects are never followed automatically (see below)
});

test("notifyPortfolio omits section for writings and never throws when the site is down", async () => {
  let body;
  await notifyPortfolio({ slug: "a" }, { env: { PORTFOLIO_REVALIDATE_URL: "http://localhost:9/x", REVALIDATE_SECRET: "k" }, fetchImpl: async (u, o) => { body = JSON.parse(o.body); return { ok: true }; } });
  assert.equal("section" in body, false);
  const r = await notifyPortfolio({ slug: "a", section: "book" }, { env: { PORTFOLIO_REVALIDATE_URL: "http://localhost:9/x", REVALIDATE_SECRET: "k" }, fetchImpl: async () => { throw new Error("ECONNREFUSED"); } });
  assert.equal(r.status, "failed");
});

test("notifyPortfolio follows only the apex -> www hop, re-sending to the same path", async () => {
  const env = { PORTFOLIO_REVALIDATE_URL: "https://ajithkumarr.com/api/revalidate", REVALIDATE_SECRET: "k" };
  const calls = [];
  const redirectTo = (loc, status = 308) => ({ ok: false, status, headers: new Headers({ location: loc }) });
  const r = await notifyPortfolio({ slug: "a" }, { env, fetchImpl: async (u, o) => {
    calls.push([u, o.headers.Authorization, o.redirect]);
    return calls.length === 1 ? redirectTo("https://www.ajithkumarr.com/api/revalidate") : { ok: true, status: 200 };
  } });
  assert.equal(r.status, "ok");
  assert.deepEqual(calls, [
    ["https://ajithkumarr.com/api/revalidate", "Bearer k", "manual"],
    ["https://www.ajithkumarr.com/api/revalidate", "Bearer k", "manual"],
  ]);
});

test("notifyPortfolio never sends the secret to any other redirect target", async () => {
  const env = { PORTFOLIO_REVALIDATE_URL: "https://ajithkumarr.com/api/revalidate", REVALIDATE_SECRET: "k" };
  for (const loc of [
    "https://evil.example/api/revalidate",
    "https://www.ajithkumarr.com.evil.example/api/revalidate",
    "http://www.ajithkumarr.com/api/revalidate",
    "https://www.ajithkumarr.com/other",
    "https://www.ajithkumarr.com:8443/api/revalidate",
    "",
  ]) {
    const urls = [];
    const r = await notifyPortfolio({ slug: "a" }, { env, fetchImpl: async (u) => { urls.push(u); return { ok: false, status: 307, headers: new Headers(loc ? { location: loc } : {}) }; } });
    assert.equal(r.status, "failed", loc);
    assert.match(r.warning, /PORTFOLIO_REVALIDATE_URL/);
    assert.deepEqual(urls, ["https://ajithkumarr.com/api/revalidate"], loc);
  }
  // a second redirect after the www hop is reported, not followed
  const urls = [];
  const r = await notifyPortfolio({ slug: "a" }, { env, fetchImpl: async (u) => { urls.push(u); return { ok: false, status: 308, headers: new Headers({ location: "https://www.ajithkumarr.com/api/revalidate" }) }; } });
  assert.equal(r.status, "failed");
  assert.equal(urls.length, 2);
});
