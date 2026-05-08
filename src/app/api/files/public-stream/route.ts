import { NextRequest, NextResponse } from 'next/server';

const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const filename = searchParams.get('filename');
    const fileId = searchParams.get('fileId');

    // If fileId is provided, use the direct stream endpoint
    if (fileId && !filename) {
      try {
        // Use the direct stream endpoint: /v1/files/stream/id/{fileId}
        const streamUrl = `${API_FILE_URL}/v1/files/stream/id/${fileId}`;
        
        const streamResponse = await fetch(streamUrl, {
          headers: {
            'Accept': 'image/*',
          },
        });

        if (streamResponse.ok) {
          const imageBuffer = await streamResponse.arrayBuffer();
          const contentType = streamResponse.headers.get('content-type') || 'image/jpeg';
          return new NextResponse(imageBuffer, {
            status: 200,
            headers: {
              'Content-Type': contentType,
              'Cache-Control': 'public, max-age=3600',
            },
          });
        } else {
          console.error('❌ Public stream: Failed to stream with fileId, status:', streamResponse.status);
          return NextResponse.json(
            { error: 'Failed to stream file' },
            { status: streamResponse.status }
          );
        }
      } catch (error) {
        console.error('❌ Public stream: Error processing fileId:', fileId, error);
        return NextResponse.json(
          { error: 'Failed to fetch file.' },
          { status: 500 }
        );
      }
    }

    // If filename is provided, use it directly (existing behavior)
    if (!filename) {
      return NextResponse.json(
        { error: 'Filename or fileId parameter is required' },
        { status: 400 }
      );
    }

    // Construct the stream URL - public endpoint doesn't require auth
    const streamUrl = `${API_FILE_URL}/v1/files/stream/${encodeURIComponent(filename)}`;

    // Fetch the image from the file service without auth header (public access)
    const response = await fetch(streamUrl, {
      headers: {
        'Accept': 'image/*',
      },
    });

    if (!response.ok) {
      console.error('Public stream API error:', response.status, response.statusText);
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
    console.error('Error proxying public stream request:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

