import { NextRequest, NextResponse } from 'next/server';

const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const filename = searchParams.get('filename');
    const fileId = searchParams.get('fileId');

    if (!filename && !fileId) {
      return NextResponse.json(
        { error: 'Either filename or fileId parameter is required' },
        { status: 400 }
      );
    }

    // Get auth token from cookie (should be synced from localStorage by client)
    const authToken = request.cookies.get('authToken')?.value;

    // Construct the stream URL - use fileId if available, otherwise use filename
    let streamUrl: string;
    if (fileId) {
      // Use fileId directly: /v1/files/stream/id/{fileId}
      // This endpoint doesn't require authentication (works on Swagger without auth)
      streamUrl = `${API_FILE_URL}/v1/files/stream/id/${fileId}`;
    } else {
      // Use filename: /v1/files/stream/{filename}
      // Filename endpoint may require auth
      if (!authToken) {
        return NextResponse.json(
          { error: 'Authentication required for filename-based streaming' },
          { status: 401 }
        );
      }
      streamUrl = `${API_FILE_URL}/v1/files/stream/${encodeURIComponent(filename!)}`;
    }

    // Fetch the image from the file service
    // Only include auth header if token is available (for filename-based requests)
    const headers: HeadersInit = {
      'Accept': 'image/*',
    };
    
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(streamUrl, {
      headers,
    });

    if (!response.ok) {
      console.error('Stream API error:', response.status, response.statusText);
      return NextResponse.json(
        { error: 'Failed to fetch image' },
        { status: response.status }
      );
    }

    // Get the image data
    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    // Return the image with proper headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error proxying stream request:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

