// Comment moderation for the CMS: list comments by status, and approve / reject / reset them in bulk.
// Public comments are created as `pending` and the public site shows only `approved` ones.
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Comment, Writing, TechBlog, Project } from '@/models';
import { requireAuth, validateOrigin } from '@/lib/auth';
import { buildSearchFilter, withSearch, SEARCH_MAX_TIME_MS } from '@/lib/admin-search';
import { parseModerationQuery, parseModerationAction, COMMENT_STATUSES } from '@/lib/comment-moderation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PARENT_MODELS = { Writing, TechBlog, Project };
const PARENT_PATHS = { Writing: 'writings', TechBlog: 'tech-blog', Project: 'projects' };

export async function GET(request) {
  const auth = await requireAuth(request, ['admin', 'editor']);
  if (!auth.authorized) return auth.response;

  try {
    await connectDB();
    const { status, parent, page, limit, search } = parseModerationQuery(new URL(request.url).searchParams);
    let query = {};
    if (status) query.status = status;
    if (parent) query.parentModel = parent;
    query = withSearch(query, buildSearchFilter('comment', search));

    const [comments, total, counts] = await Promise.all([
      Comment.find(query)
        .select('parentId parentModel name email comment rating status isEdited createdAt updatedAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .maxTimeMS(SEARCH_MAX_TIME_MS)
        .lean(),
      Comment.countDocuments(query).maxTimeMS(SEARCH_MAX_TIME_MS),
      Comment.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]).option({ maxTimeMS: SEARCH_MAX_TIME_MS }),
    ]);

    // Titles of the posts the comments belong to, one query per parent type.
    const titles = {};
    await Promise.all(Object.entries(PARENT_MODELS).map(async ([name, Model]) => {
      const ids = comments.filter((c) => c.parentModel === name).map((c) => c.parentId);
      if (!ids.length) return;
      const docs = await Model.find({ _id: { $in: ids } }).select('title slug status').lean();
      for (const d of docs) titles[String(d._id)] = { title: d.title, slug: d.slug, status: d.status };
    }));

    const byStatus = Object.fromEntries(COMMENT_STATUSES.map((s) => [s, 0]));
    for (const c of counts) if (c._id in byStatus) byStatus[c._id] = c.n;

    return NextResponse.json({
      comments: comments.map((c) => ({
        ...c,
        _id: String(c._id),
        parentId: String(c.parentId),
        parent: titles[String(c.parentId)] || null,
        parentPath: PARENT_PATHS[c.parentModel] || null,
      })),
      pagination: { total, page, pages: Math.max(1, Math.ceil(total / limit)), limit },
      counts: byStatus,
    });
  } catch (error) {
    if (error?.code === 50) { // MaxTimeMSExpired
      return NextResponse.json({ error: 'Search took too long. Try a more specific term.' }, { status: 503 });
    }
    console.error('Error listing comments:', error);
    return NextResponse.json({ error: 'Failed to load comments' }, { status: 500 });
  }
}

// Bulk status change: { ids: [...], status: 'approved' | 'rejected' | 'pending' }.
export async function PATCH(request) {
  const auth = await requireAuth(request, ['admin', 'editor']);
  if (!auth.authorized) return auth.response;
  if (!validateOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden: Invalid request origin' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const action = parseModerationAction(body);
  if (action.error) return NextResponse.json({ error: action.error }, { status: 400 });

  try {
    await connectDB();
    const result = await Comment.updateMany(
      { _id: { $in: action.ids } },
      { $set: { status: action.status, updatedAt: new Date() } },
    );
    return NextResponse.json({ matched: result.matchedCount, modified: result.modifiedCount, status: action.status });
  } catch (error) {
    console.error('Error moderating comments:', error);
    return NextResponse.json({ error: 'Failed to update comments' }, { status: 500 });
  }
}
