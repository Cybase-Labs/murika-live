import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const password = body?.password
    const expected = process.env.PREVIEW_PIN

    if (!expected || expected.length < 12) {
      return NextResponse.json({ ok: false, message: 'Server not configured' }, { status: 500 })
    }

    const supplied = Buffer.from(typeof password === 'string' ? password : '')
    const configured = Buffer.from(expected)
    if (supplied.length === configured.length && timingSafeEqual(supplied, configured)) {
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
