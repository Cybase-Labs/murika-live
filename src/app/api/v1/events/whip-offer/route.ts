import { NextResponse } from 'next/server'
import axios from 'axios'
import https from 'https'

type WhipProxyRequest = {
  ingestUrl?: string
  sdp?: string
}

const ALLOWED_WHIP_PREFIX = 'https://global-live.mux.com/webrtc/v1/whip/'
const RETRYABLE_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ECONNABORTED',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ENOTFOUND',
  'UND_ERR_SOCKET',
])

export const runtime = 'nodejs'

const IPV4_AGENT = new https.Agent({ keepAlive: false, family: 4 })
const DEFAULT_AGENT = new https.Agent({ keepAlive: false })

async function postWhipOffer(ingestUrl: string, sdp: string) {
  const agents = [IPV4_AGENT, DEFAULT_AGENT]
  let lastError: any = null

  for (const agent of agents) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        return await axios.post<string>(ingestUrl, sdp, {
          headers: {
            'Content-Type': 'application/sdp',
            Accept: 'application/sdp',
          },
          timeout: 20_000,
          responseType: 'text',
          transformResponse: [(value) => value],
          validateStatus: () => true,
          httpsAgent: agent,
        })
      } catch (error) {
        lastError = error
        const code = (error as any)?.code || (error as any)?.cause?.code || ''
        if (!RETRYABLE_NETWORK_CODES.has(code)) {
          throw error
        }
      }
    }
  }

  throw lastError || new Error('WHIP proxy could not reach Mux ingest.')
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WhipProxyRequest
    const ingestUrl = String(body?.ingestUrl || '')
    const sdp = String(body?.sdp || '')

    if (!ingestUrl.startsWith(ALLOWED_WHIP_PREFIX)) {
      return NextResponse.json(
        { message: 'Invalid WHIP ingest URL.' },
        { status: 400 },
      )
    }

    if (!sdp.trim()) {
      return NextResponse.json(
        { message: 'Missing SDP payload.' },
        { status: 400 },
      )
    }

    const upstream = await postWhipOffer(ingestUrl, sdp)
    const rawLocation = upstream.headers?.location || upstream.headers?.Location || ''
    let location = typeof rawLocation === 'string' ? rawLocation.trim() : ''
    if (location.startsWith('/')) {
      try {
        location = new URL(location, ingestUrl).toString()
      } catch {
        location = ''
      }
    }
    const headers: Record<string, string> = {
      'Content-Type': 'application/sdp; charset=utf-8',
      'Cache-Control': 'no-store',
    }
    if (location.startsWith(ALLOWED_WHIP_PREFIX)) {
      headers['X-Whip-Location'] = location
    }

    return new NextResponse(upstream.data || '', {
      status: upstream.status,
      headers,
    })
  } catch (error) {
    const err = error as any
    const code = err?.code || err?.cause?.code || null
    const details = err?.cause?.message || err?.message || 'Unexpected upstream network error.'

    return NextResponse.json(
      {
        message: 'WHIP proxy network failure.',
        code,
        details,
        hint: 'Check internet/firewall/proxy. If this persists, try OBS RTMP fallback while network is unstable.',
      },
      { status: 502 },
    )
  }
}


export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as { resourceUrl?: string }
    const resourceUrl = String(body?.resourceUrl || '')

    if (!resourceUrl.startsWith(ALLOWED_WHIP_PREFIX)) {
      return NextResponse.json({ message: 'Invalid WHIP resource URL.' }, { status: 400 })
    }

    await axios.delete(resourceUrl, {
      timeout: 10_000,
      validateStatus: () => true,
      httpsAgent: IPV4_AGENT,
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 })
  }
}
