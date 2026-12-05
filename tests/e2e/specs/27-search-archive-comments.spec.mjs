// Admin search (partial, Tamil, NFC, literal), archive/restore, comment moderation and the editor's
// unsaved-changes guard, against a production build on the throwaway DB. Test rows are prefixed ZZ27.
import { test, expect } from "@playwright/test";
import mongoose from "mongoose";
import { api } from "../helpers.mjs";

const URI =
  process.env.E2E_MONGODB_URI || "mongodb://127.0.0.1:27118/admin_test";
let db;
const clean = async () => {
  await db.collection("techblogs").deleteMany({ title: /^ZZ27/ });
  await db.collection("comments").deleteMany({ name: /^ZZ27/ });
};
test.beforeAll(async () => {
  expect(URI).toMatch(/^mongodb:\/\/(127\.0\.0\.1|localhost):.*test/);
  await mongoose.connect(URI);
  db = mongoose.connection.db;
  await clean();
});
test.afterAll(async () => {
  await clean();
  await mongoose.disconnect();
});

test.describe.serial("search, archive, moderation", () => {
  let id;
  const TITLE = "ZZ27 தமிழ் கொடி Hooks (v2)";

  test("tech blog search: partial English, Tamil substring, decomposed input, literal metacharacters", async ({
    page,
  }) => {
    await page.goto("/login");
    const r = await api(page, "POST", "/api/tech-blog", {
      title: TITLE,
      content: "body text",
      excerpt: "e",
      category: "web-development",
      status: "draft",
    });
    expect(r.status).toBeLessThan(300);
    id = r.body?._id;
    expect(id).toBeTruthy();
    const find = async (q) =>
      (
        await api(page, "GET", `/api/tech-blog?search=${encodeURIComponent(q)}`)
      ).body?.techBlogs?.map((b) => b.title) || [];
    expect(await find("hook")).toContain(TITLE);
    expect(await find("தமி")).toContain(TITLE);
    expect(await find("கொ".normalize("NFD"))).toContain(TITLE);
    expect(await find("(v2)")).toContain(TITLE);
    expect(await find(".*")).not.toContain(TITLE);
    const stored = await db
      .collection("techblogs")
      .findOne({ _id: new mongoose.Types.ObjectId(id) });
    expect(stored.title).toBe(TITLE); // search never rewrites stored text
  });

  test("archive hides from the draft list, restore returns it as a draft", async ({
    page,
  }) => {
    await page.goto("/login");
    expect(
      (await api(page, "PUT", `/api/tech-blog/${id}`, { status: "archived" }))
        .status,
    ).toBe(200);
    const archived = (
      await api(page, "GET", "/api/tech-blog?status=archived&search=ZZ27")
    ).body.techBlogs.map((b) => b._id);
    expect(archived).toContain(id);
    const drafts = (
      await api(page, "GET", "/api/tech-blog?status=draft&search=ZZ27")
    ).body.techBlogs.map((b) => b._id);
    expect(drafts).not.toContain(id);
    expect(
      (await api(page, "PUT", `/api/tech-blog/${id}`, { status: "draft" }))
        .status,
    ).toBe(200);
    const doc = await db
      .collection("techblogs")
      .findOne({ _id: new mongoose.Types.ObjectId(id) });
    expect(doc.status).toBe("draft");
    expect(doc.title).toBe(TITLE);
  });

  // 2e88126 dropped `const search` but kept it in the response, so every writings list returned 500
  // ("search is not defined"): the Writings page and the Poem Studio's poem picker were empty.
  test("writings list answers with and without a search term", async ({
    page,
  }) => {
    await page.goto("/login");
    const all = await api(page, "GET", "/api/writings?category=poem&limit=5");
    expect(all.status, JSON.stringify(all.body)).toBe(200);
    expect(Array.isArray(all.body.writings)).toBe(true);
    expect(all.body.filters.search).toBeNull();
    const found = await api(page, "GET", "/api/writings?search=ZZ27");
    expect(found.status, JSON.stringify(found.body)).toBe(200);
    expect(found.body.filters.search).toBe("ZZ27");
  });

  test("comment moderation: list pending, approve/reject, invalid input rejected", async ({
    page,
  }) => {
    const parentId = new mongoose.Types.ObjectId(id);
    const ins = await db.collection("comments").insertMany([
      {
        parentId,
        parentModel: "TechBlog",
        name: "ZZ27 a",
        email: "a@example.test",
        comment: "அருமை",
        rating: 5,
        status: "pending",
        createdAt: new Date(),
      },
      {
        parentId,
        parentModel: "TechBlog",
        name: "ZZ27 b",
        email: "b@example.test",
        comment: "spam link",
        rating: 1,
        status: "pending",
        createdAt: new Date(),
      },
    ]);
    const [a, b] = Object.values(ins.insertedIds).map(String);
    await page.goto("/login");
    const list = await api(
      page,
      "GET",
      "/api/comments?status=pending&search=ZZ27",
    );
    expect(list.status).toBe(200);
    expect(list.body.comments.map((c) => c._id).sort()).toEqual([a, b].sort());
    expect(list.body.comments[0].parent.title).toBe(TITLE);

    expect(
      (
        await api(page, "PATCH", "/api/comments", {
          ids: [a],
          status: "approved",
        })
      ).body.modified,
    ).toBe(1);
    expect(
      (
        await api(page, "PATCH", "/api/comments", {
          ids: [b],
          status: "rejected",
        })
      ).body.modified,
    ).toBe(1);
    expect(
      (
        await api(page, "PATCH", "/api/comments", {
          ids: [{ $gt: "" }],
          status: "approved",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await api(page, "PATCH", "/api/comments", {
          ids: [a],
          status: "deleted",
        })
      ).status,
    ).toBe(400);

    const statusOf = async (x) =>
      (
        await db
          .collection("comments")
          .findOne({ _id: new mongoose.Types.ObjectId(x) })
      ).status;
    expect(await statusOf(a)).toBe("approved");
    expect(await statusOf(b)).toBe("rejected");
    const pending = await api(
      page,
      "GET",
      "/api/comments?status=pending&search=ZZ27",
    );
    expect(pending.body.comments).toHaveLength(0);
  });

  test("moderation API refuses anonymous callers", async ({ browser }) => {
    const ctx = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await ctx.newPage();
    await page.goto("/login");
    expect((await api(page, "GET", "/api/comments")).status).toBe(401);
    expect(
      (
        await api(page, "PATCH", "/api/comments", {
          ids: ["a".repeat(24)],
          status: "approved",
        })
      ).status,
    ).toBe(401);
    await ctx.close();
  });

  test("moderation page: approve from the list", async ({ page }) => {
    await db.collection("comments").insertOne({
      parentId: new mongoose.Types.ObjectId(id),
      parentModel: "TechBlog",
      name: "ZZ27 ui",
      email: "u@example.test",
      comment: "நன்று UI",
      rating: 4,
      status: "pending",
      createdAt: new Date(),
    });
    await page.goto("/admin/comments");
    await page.getByLabel("Search comments").fill("ZZ27 ui");
    const item = page.getByRole("listitem").filter({ hasText: "நன்று UI" });
    await expect(item).toBeVisible();
    await item.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "approved" }),
    ).toBeVisible();
    await expect(page.getByText("No comments match")).toBeVisible();
  });

  test("editor dialog asks before discarding unsaved changes", async ({
    page,
  }) => {
    await page.goto("/admin/tech-blog");
    await page.getByRole("button", { name: "Add New" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const field = dialog.locator("input[type=text], input:not([type])").first();
    await field.fill("ZZ27 unsaved");
    let asked = 0;
    page.on("dialog", (d) => {
      asked += 1;
      d.dismiss();
    });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible(); // confirm dismissed -> editor stays open with the text
    expect(asked).toBe(1);
    await expect(field).toHaveValue("ZZ27 unsaved");
    page.removeAllListeners("dialog");
    page.on("dialog", (d) => d.accept());
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
