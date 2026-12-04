// src/app/api/projects/[id]/route.js
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Comment, Project } from '@/models';
import { uploadImage } from '@/lib/cloudinary';
import { deleteOwnedImages } from '@/lib/image-cleanup';
import { generateAsciiSlug, ensureUniqueSlug } from '@/utils/slugGenerator';
import { getAuthenticatedUser, requireAuth, validateOrigin } from '@/lib/auth';
import { sanitizeHtml } from '@/lib/sanitize';
import { applyRichBody } from '@/lib/rich-body';
import { sanitizeContentPayload, applyStatusOnUpdate } from '@/lib/content-update';
import { readValidatedImage } from '@/lib/image-validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    
    const project = await Project.findById(id);
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (project.status !== 'published') {
      const auth = await getAuthenticatedUser(request);
      if (!auth.valid || !['admin', 'editor'].includes(auth.user.role)) {
        return NextResponse.json({ error: 'Project not found' }, { status: 404 });
      }
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json({ error: 'Failed to fetch project' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = await requireAuth(request, ['admin', 'editor']);
  if (!auth.authorized) {
    return auth.response;
  }

  if (!validateOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden: Invalid request origin' }, { status: 403 });
  }

  try {
    await connectDB();
    const { id } = await params;

    const existingProject = await Project.findById(id);
    if (!existingProject) {
      return NextResponse.json(
        { error: 'Project not found' }, 
        { status: 404 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let updates;
    let image;
    
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawData = formData.get('content') || formData.get('project');
      try {
        updates = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      } catch {
        return NextResponse.json({ error: 'Invalid content data format' }, { status: 400 });
      }
      image = formData.get('image');
    } else if (contentType.includes('application/json')) {
      try {
        updates = await request.json();
      } catch {
        return NextResponse.json({ error: 'Invalid JSON data' }, { status: 400 });
      }
      image = null;
    } else {
      return NextResponse.json(
        { error: 'Unsupported content type' },
        { status: 400 }
      );
    }

    // Validate everything BEFORE any side effect (the image branch deletes the old images):
    // only allowlisted, type-checked fields; first publish sets publishedAt.
    const clean = sanitizeContentPayload('project', updates);
    if (clean.error) return NextResponse.json({ error: clean.error }, { status: 400 });
    updates = clean.data;
    const statusError = applyStatusOnUpdate(updates, existingProject);
    if (statusError) return NextResponse.json({ error: statusError }, { status: 400 });
    const bodyError = applyRichBody(updates, 'longDescription', 10000);
    if (bodyError) return NextResponse.json({ error: bodyError }, { status: 400 });

    // Validate the new image (type, size, signature) before touching storage.
    let newImageURI = null;
    if (image && typeof image === 'object' && image.type) {
      const img = await readValidatedImage(image);
      if (img.error) return NextResponse.json({ error: img.error }, { status: 400 });
      newImageURI = img.dataURI;
    }

    // Sanitize fields
    if (updates.title) updates.title = sanitizeHtml(updates.title).trim();
    if (updates.shortDescription) updates.shortDescription = sanitizeHtml(updates.shortDescription).trim();
    if (updates.longDescription) updates.longDescription = sanitizeHtml(updates.longDescription);

    // Generate slug if title changed
    if (updates.title && updates.title !== existingProject.title && !updates.slug) {
      const baseSlug = generateAsciiSlug(updates.title);
      if (baseSlug) {
        updates.slug = await ensureUniqueSlug(
          baseSlug,
          async (slug) => Project.findOne({ slug, _id: { $ne: id } }),
          id
        );
      }
    }


    // Upload the new image first; the old images are removed only after the update succeeds,
    // so a failed request never leaves the project pointing at deleted files.
    if (newImageURI) {
      try {
        updates.images = await uploadImage(newImageURI);
      } catch (error) {
        console.error('Error handling project image update:', error);
        return NextResponse.json({ error: 'Failed to update image' }, { status: 500 });
      }
    }

    const project = await Project.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (newImageURI && existingProject.images) {
      const keep = new Set(Object.values(updates.images || {}).flat());
      const old = Object.values(existingProject.toObject?.().images || existingProject.images)
        .filter((url) => url && typeof url === 'string' && !keep.has(url));
      try {
        await deleteOwnedImages(old, { ownerModel: 'Project', ownerId: existingProject._id });
      } catch (error) {
        console.error('Old project image cleanup failed:', error);
      }
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: 'Validation failed', details: validationErrors }, 
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update project' }, 
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireAuth(request, ['admin']);
  if (!auth.authorized) {
    return auth.response;
  }

  if (!validateOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden: Invalid request origin' }, { status: 403 });
  }

  try {
    await connectDB();
    const { id } = await params;
    
    const project = await Project.findById(id);
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' }, 
        { status: 404 }
      );
    }

    if (project.images) {
      await deleteOwnedImages(
        Object.values(project.images).filter(url => url && typeof url === 'string'),
        { ownerModel: 'Project', ownerId: project._id },
      );
    }

    await Comment.deleteMany({ parentId: id });
    await Project.findByIdAndDelete(id);

    return NextResponse.json({ 
      message: 'Project and associated data deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' }, 
      { status: 500 }
    );
  }
}
