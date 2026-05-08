import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const password = body?.password
    const expected = process.env.NEXT_PUBLIC_PREVIEW_PIN

    if (!expected) {
      return NextResponse.json({ ok: false, message: 'Server not configured' }, { status: 500 })
    }

    if (password === expected) {
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ ok: false }, { status: 401 })
  } catch (e) {
    return NextResponse.json({ ok: false, message: 'Invalid request' }, { status: 400 })
  }
}

export async function GET() {
  return NextResponse.json({ ok: false })
}
