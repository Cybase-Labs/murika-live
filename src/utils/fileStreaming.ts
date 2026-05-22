import { API_BASE_URL, API_FILE_URL } from '@/config/api'

export const getStreamUrl = (fileId?: string | null, filename?: string | null): string | null => {
  const baseUrl = API_FILE_URL || API_BASE_URL
  if (!baseUrl) return null

  if (fileId) {
    return `${baseUrl}/v1/files/stream/id/${fileId}`
  }
  if (filename) {
    return `${baseUrl}/v1/files/stream/${encodeURIComponent(filename)}`
  }
  return null
}

export const extractFileIdFromUrl = (url: string | null | undefined): string | null => {
  if (!url) return null
  try {
    const match = url.match(/\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i)
    if (match && match[1]) {
      return match[1]
    }
    const urlParts = url.split('/')
    const lastPart = urlParts[urlParts.length - 1]
    if (lastPart && /^[a-f0-9-]{36}$/i.test(lastPart)) {
      return lastPart
    }
  } catch {
    return null
  }
  return null
}
