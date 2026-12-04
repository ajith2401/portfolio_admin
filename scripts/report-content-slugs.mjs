// READ-ONLY report on Tech Blog and Project slugs: missing, invalid for the schema validator
// (/^[a-z0-9]+(?:-[a-z0-9]+)*$/), or duplicated. It proposes the slug a backfill would assign and
// writes NOTHING (there is deliberately no --apply flag; see docs for the owner-approved apply plan).
//   MONGODB_URI=mongodb://127.0.0.1:27118/<test-db> node scripts/report-content-slugs.mjs [--json]
// Never prints credentials or document bodies.
import mongoose from "mongoose";
import { generateAsciiSlug } from "../src/utils/slugGenerator.js";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Nothing was contacted.");
  process.exit(2);
}
const VALID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

await mongoose.connect(uri, { readPreference: "secondaryPreferred" });
const db = mongoose.connection.db;
const report = {};
for (const coll of ["techblogs", "projects"]) {
  const docs = await db
    .collection(coll)
    .find({}, { projection: { title: 1, slug: 1, status: 1 } })
    .toArray();
  const taken = new Set(
    docs
      .map((d) => d.slug)
      .filter((s) => typeof s === "string" && VALID.test(s)),
  );
  const seen = new Map();
  const r = {
    total: docs.length,
    missing: 0,
    invalid: 0,
    duplicates: 0,
    proposals: [],
  };
  for (const d of docs) {
    const s = d.slug;
    if (typeof s === "string" && VALID.test(s)) {
      seen.set(s, (seen.get(s) || 0) + 1);
      continue;
    }
    if (s == null || s === "") r.missing += 1;
    else r.invalid += 1;
    let base =
      generateAsciiSlug(d.title || "") ||
      `${coll === "techblogs" ? "post" : "project"}-${String(d._id).slice(-6)}`;
    let next = base;
    for (let n = 2; taken.has(next); n++) next = `${base}-${n}`;
    taken.add(next);
    r.proposals.push({
      _id: String(d._id),
      status: d.status,
      current: s ?? null,
      proposed: next,
    });
  }
  r.duplicates = [...seen.values()].filter((c) => c > 1).length;
  report[coll] = r;
}
await mongoose.disconnect();

if (process.argv.includes("--json"))
  console.log(JSON.stringify(report, null, 2));
else
  for (const [coll, r] of Object.entries(report)) {
    console.log(
      `${coll}: total ${r.total}, missing ${r.missing}, invalid ${r.invalid}, duplicate slugs ${r.duplicates}`,
    );
    for (const p of r.proposals.slice(0, 20))
      console.log(
        `  ${p._id} (${p.status}) ${JSON.stringify(p.current)} -> ${p.proposed}`,
      );
  }
