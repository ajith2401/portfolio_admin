// src/app/api/upload-image/route.js
import { NextResponse } from 'next/server';
import { uploadImage } from '@/lib/cloudinary';
import { requireAuth, validateOrigin } from '@/lib/auth';
import { applyRateLimit } from '@/lib/rateLimit';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE, validateImageMagicBytes } from '@/lib/image-validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = ALLOWED_IMAGE_MIME_TYPES;
const MAX_FILE_SIZE = MAX_IMAGE_SIZE;

export async function POST(request) {
  const auth = await requireAuth(request, ['admin', 'editor']);
  if (!auth.authorized) {
    return auth.response;
  }

  if (!validateOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden: Invalid request origin' }, { status: 403 });
  }

  const rateLimit = applyRateLimit(request, 'upload-image', 20, 60 * 1000);
  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  try {
    const formData = await request.formData();
    const image = formData.get('image');

    if (!image || typeof image !== 'object') {
      return NextResponse.json(
        { message: 'No valid image file provided' },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(image.type)) {
      return NextResponse.json(
        { message: 'Invalid file type. Only JPEG, PNG, WEBP, and GIF images are allowed' },
        { status: 400 }
      );
    }

    if (image.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: 'Image size exceeds maximum limit of 5MB' },
        { status: 400 }
      );
    }

    const arrayBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!validateImageMagicBytes(buffer, image.type)) {
      return NextResponse.json(
        { message: 'File contents do not match the expected image signature' },
        { status: 400 }
      );
    }

    const base64Image = buffer.toString('base64');
    const dataURI = `data:${image.type};base64,${base64Image}`;
    
    const result = await uploadImage(dataURI);

    return NextResponse.json({ success: true, imageUrls: result });
  } catch (error) {
    console.error('Error uploading image:', error);
    return NextResponse.json(
      { success: false, message: 'Image processing failed' },
      { status: 500 }
    );
  }
}
