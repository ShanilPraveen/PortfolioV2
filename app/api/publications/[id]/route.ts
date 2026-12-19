import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { validateMongoId } from '@/lib/validation';
import Publication from '@/models/Publication';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = verifyToken(request);
  if (authError) return authError;

  const { id } = await params;
  if (!validateMongoId(id)) {
    return NextResponse.json({ error: 'Invalid publication ID.' }, { status: 400 });
  }

  try {
    await connectDB();
    const publication = await Publication.findByIdAndDelete(id);
    if (!publication) {
      return NextResponse.json({ error: 'Publication not found.' }, { status: 404 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error deleting publication:', error);
    return NextResponse.json({ error: 'Failed to delete publication.' }, { status: 500 });
  }
}
