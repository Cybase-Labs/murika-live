import { NextRequest, NextResponse } from 'next/server';

const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL;

/**
 * GET /api/files/stream/id/[fileId]
 * Proxies to backend: GET /api/v1/files/stream/id/{fileId}
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await params;
    if (!fileId) {
      return NextResponse.json(
        { error: 'fileId is required' },
        { status: 400 }
      );
    }

    const streamUrl = `${API_FILE_URL}/v1/files/stream/id/${fileId}`;

    const authToken = request.cookies.get('authToken')?.value;
    const headers: HeadersInit = {
      Accept: 'image/*',
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(streamUrl, { headers });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch file' },
        { status: response.status }
      );
    }

    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error proxying stream by id:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
