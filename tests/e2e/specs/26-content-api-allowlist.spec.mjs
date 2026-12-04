// Tech Blog / Project write APIs against a real production build on the throwaway DB:
// allowlisted fields only, operator keys rejected, and no image side effect before validation.
import { test, expect } from "@playwright/test";
import mongoose from "mongoose";
import { api } from "../helpers.mjs";

const URI = process.env.E2E_MONGODB_URI || "mongodb://127.0.0.1:27118/admin_test";
let db;
test.beforeAll(async () => {
  expect(URI).toMatch(/^mongodb:\/\/(127\.0\.0\.1|localhost):.*test/);
  await mongoose.connect(URI);
  db = mongoose.connection.db;
  await db.collection("projects").deleteMany({ title: /^ZZ26/ });
  await db.collection("techblogs").deleteMany({ title: /^ZZ26/ });
});
test.afterAll(async () => {
  await db.collection("projects").deleteMany({ title: /^ZZ26/ });
  await db.collection("techblogs").deleteMany({ title: /^ZZ26/ });
  await mongoose.disconnect();
});

// multipart PUT from inside the page (cookie + same origin)
const putMultipart = (page, url, content, bytes, type) =>
  page.evaluate(async ([u, c, b, t]) => {
    const fd = new FormData();
    fd.append("content", JSON.stringify(c));
    fd.append("image", new Blob([new Uint8Array(b)], { type: t }), "x.png");
    const r = await fetch(u, { method: "PUT", credentials: "include", body: fd });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, [url, content, bytes, type]);

test.describe.serial("content write APIs", () => {
  let P, B;
  const OLD = { small: "https://res.cloudinary.com/e2etestcloud/image/upload/v1/projects/old.jpg", medium: "", large: "" };

  test("create drops server-managed fields and rejects operators", async ({ page }) => {
    await page.goto("/login");
    const ok = await api(page, "POST", "/api/projects", {
      title: "ZZ26 Project", category: "web", status: "draft", shortDescription: "s", longDescription: "l",
      performance: { views: 9999 }, shortCode: "hijack", averageRating: 5, _id: "000000000000000000000001",
      links: { github: "https://github.com/x/y" },
    });
    expect(ok.status, JSON.stringify(ok.body)).toBe(201);
    P = await db.collection("projects").findOne({ title: "ZZ26 Project" });
    expect(P.performance?.views ?? 0).toBe(0);
    expect(P.shortCode).not.toBe("hijack");
    expect(String(P._id)).not.toBe("000000000000000000000001");
    expect(P.averageRating).toBeUndefined();

    expect((await api(page, "POST", "/api/projects", { title: "ZZ26 Bad", category: "web", "performance.views": 1 })).status).toBe(400);
    expect((await api(page, "POST", "/api/projects", { title: { $ne: "" }, category: "web" })).status).toBe(400);
    expect((await api(page, "POST", "/api/tech-blog", { title: "ZZ26 Bad", content: "x", category: "javascript", $where: "1" })).status).toBe(400);

    const tb = await api(page, "POST", "/api/tech-blog", {
      title: "ZZ26 தமிழ் Post", content: "body", contentFormat: "markdown", category: "javascript", status: "draft",
      ratings: [{ rating: 5, email: "x@y.z" }], totalRatings: 50,
    });
    expect(tb.status, JSON.stringify(tb.body)).toBe(201);
    B = await db.collection("techblogs").findOne({ title: "ZZ26 தமிழ் Post" });
    expect(B.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const allTamil = await api(page, "POST", "/api/tech-blog", { title: "ZZ26 தமிழ் மட்டும்".replace("ZZ26 ", "ZZ26"), content: "x", contentFormat: "markdown", category: "javascript", status: "draft" });
    expect(allTamil.status, JSON.stringify(allTamil.body)).toBe(201);
    expect(B.ratings ?? []).toHaveLength(0);
    expect(B.totalRatings ?? 0).toBe(0);
  });

  test("update ignores server-managed fields and rejects unsafe URLs / dotted keys", async ({ page }) => {
    await page.goto("/login");
    const r = await api(page, "PUT", `/api/projects/${P._id}`, { title: "ZZ26 Project", performance: { views: 777 }, readTime: 99 });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const after = await db.collection("projects").findOne({ _id: P._id });
    expect(after.performance?.views ?? 0).toBe(0);
    for (const bad of [{ links: { live: "javascript:alert(1)" } }, { images: { gallery: ["//evil.test/x.png"] } }, { "links.demo": "javascript:1" }, { seo: { canonicalUrl: "data:text/html,x" } }]) {
      expect((await api(page, "PUT", `/api/projects/${P._id}`, bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await api(page, "PUT", `/api/tech-blog/${B._id}`, { images: { thumbnail: "javascript:1" } })).status).toBe(400);
    expect((await api(page, "PUT", `/api/tech-blog/${B._id}`, { status: "live" })).status).toBe(400);
    const pub = await api(page, "PUT", `/api/tech-blog/${B._id}`, { status: "published", performance: { views: 5 } });
    expect(pub.status).toBe(200);
    const b2 = await db.collection("techblogs").findOne({ _id: B._id });
    expect(b2.publishedAt).toBeTruthy();
    expect(b2.title).toBe("ZZ26 தமிழ் Post"); // Tamil title untouched
    expect(b2.performance?.views ?? 0).toBe(0);
  });

  test("project PUT with an invalid image or invalid fields never deletes the existing images", async ({ page }) => {
    await db.collection("projects").updateOne({ _id: P._id }, { $set: { images: OLD } });
    await page.goto("/login");
    const html = [...Buffer.from("<html><script>alert(1)</script></html>")];
    const r1 = await putMultipart(page, `/api/projects/${P._id}`, { title: "ZZ26 Project" }, html, "image/png");
    expect(r1.status).toBe(400);
    expect(r1.body.error).toMatch(/does not match/);
    const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0];
    const r2 = await putMultipart(page, `/api/projects/${P._id}`, { links: { demo: "javascript:alert(1)" } }, png, "image/png");
    expect(r2.status).toBe(400);
    const after = await db.collection("projects").findOne({ _id: P._id });
    expect(after.images.small).toBe(OLD.small);
  });
});
