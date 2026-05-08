import { getRequestConfig } from 'next-intl/server'
import { locales, defaultLocale } from './config'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const safeLocale =
    requested && locales.includes(requested as any)
      ? requested
      : defaultLocale

  try {
    const messages = (await import(`../messages/${safeLocale}.json`)).default
    return { locale: safeLocale, messages }
  } catch (err) {
    const fallback = (await import(`../messages/${defaultLocale}.json`)).default
    return { locale: defaultLocale, messages: fallback }
  }
})
