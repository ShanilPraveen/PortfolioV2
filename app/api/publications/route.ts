import { connection, NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { validateUrl } from '@/lib/validation';
import Publication from '@/models/Publication';

export async function GET() {
  await connection();

  try {
    await connectDB();
    const publications = await Publication.find()
      .select('title authors venue link description')
      .sort({ _id: -1 })
      .lean();

    return NextResponse.json(publications, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error fetching publications:', error);
    return NextResponse.json({ error: 'Failed to fetch publications.' }, { status: 500 });
  }
}

function readText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return text.length <= maxLength ? text : '';
}

export async function POST(request: NextRequest) {
  const authError = verifyToken(request);
  if (authError) return authError;

  const { success } = rateLimit(`publications:${getClientIp(request)}`, 10, 10 * 60 * 1000);
  if (!success) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json({ error: 'Expected a publication object.' }, { status: 400 });
  }

  const fields = payload as Record<string, unknown>;
  const title = readText(fields.title, 300);
  const venue = readText(fields.venue, 300);
  const description = readText(fields.description, 5000);
  const link = readText(fields.link, 2048);
  const authors = Array.isArray(fields.authors) && fields.authors.length <= 100
    ? fields.authors.map((author) => readText(author, 200))
    : [];

  if (!title || !venue || !description) {
    return NextResponse.json(
      { error: 'Enter a title and venue up to 300 characters each and a description up to 5,000 characters.' },
      { status: 400 }
    );
  }
  if (!authors.length || authors.some((author) => !author)) {
    return NextResponse.json(
      { error: 'Enter 1 to 100 author names, up to 200 characters each.' },
      { status: 400 }
    );
  }
  if (!validateUrl(link)) {
    return NextResponse.json(
      { error: 'Enter a valid HTTPS paper link up to 2,048 characters.' },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const publication = await Publication.create({ title, authors, venue, link, description });
    return NextResponse.json({
      _id: publication.id,
      title: publication.title,
      authors: publication.authors,
      venue: publication.venue,
      link: publication.link,
      description: publication.description,
    }, { status: 201 });
  } catch (error) {
    console.error('Error adding publication:', error);
    return NextResponse.json({ error: 'Failed to add publication.' }, { status: 500 });
  }
}
