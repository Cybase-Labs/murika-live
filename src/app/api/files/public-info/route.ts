import { NextRequest, NextResponse } from 'next/server';

const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const fileId = searchParams.get('fileId');

    if (!fileId) {
      return NextResponse.json(
        { error: 'File ID parameter is required' },
        { status: 400 }
      );
    }

    // Call the file info endpoint (public access)
    const infoUrl = `${API_FILE_URL}/v1/files/info/${fileId}`;

    const infoResponse = await fetch(infoUrl, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!infoResponse.ok) {
      console.error('❌ Public file info: Failed to fetch file info, status:', infoResponse.status);
      return NextResponse.json(
        { error: 'Failed to fetch file information' },
        { status: infoResponse.status }
      );
    }

    const fileInfo = await infoResponse.json();
    
    return NextResponse.json(fileInfo, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('❌ Public file info: Error fetching file info:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


