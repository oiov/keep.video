import { cleanContext, EXAMPLE_URL, platformCategory, sourceCategory, sources, type Source } from '../../shared/web-analytics'
import { webErrorCodes } from '../../shared/web-errors'
import { TOOL_SLUGS } from '../../shared/web-routes'

export const FIRST_TOUCH_KEY = 'keep:first-touch'

interface FirstTouchState {
  utm: Source
  referrer: Source
}

interface AttributionInput {
  search: string
  referrer: string
  hostname: string
}

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const isExternalSource = (value: unknown): value is Source =>
  typeof value === 'string' && (sources as readonly string[]).includes(value) && value !== 'direct_or_unknown' && value !== 'internal'

const cleanGtagErrorCode = (code: unknown): string => {
  if (typeof code !== 'string') return 'unknown'
  if (code === 'disconnected' || (webErrorCodes as readonly string[]).includes(code)) return code
  return 'unknown'
}

export function resolveAttribution(input: AttributionInput, storage?: StorageLike | null): FirstTouchState {
  const params = new URLSearchParams(input.search)
  const currentUtm = sourceCategory(params.get('utm_source') || '')
  const currentReferrer = sourceCategory(input.referrer, input.hostname)
  let savedUtm: Source = 'direct_or_unknown'
  let savedReferrer: Source = 'direct_or_unknown'
  if (storage) {
    try {
      const raw = storage.getItem(FIRST_TOUCH_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isExternalSource(parsed?.utm)) savedUtm = parsed.utm
        if (isExternalSource(parsed?.referrer)) savedReferrer = parsed.referrer
      }
    } catch { /* 忽略损坏或不可用的存储记录。 */ }
  }
  // 会话首次触点优先保留；只有尚无已记录站外来源时，才写入当前页的站外来源。
  const utm = isExternalSource(savedUtm) ? savedUtm : currentUtm
  const referrer = isExternalSource(savedReferrer) ? savedReferrer : currentReferrer
  if (storage && (isExternalSource(utm) || isExternalSource(referrer))) {
    try {
      const next: FirstTouchState = {
        utm: isExternalSource(utm) ? utm : 'direct_or_unknown',
        referrer: isExternalSource(referrer) ? referrer : 'direct_or_unknown',
      }
      storage.setItem(FIRST_TOUCH_KEY, JSON.stringify(next))
    } catch { /* 存储受限时忽略写入失败。 */ }
  }
  return { utm, referrer }
}

export function toolRouteSlug(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean)
  const last = parts[parts.length - 1] || ''
  return TOOL_SLUGS.includes(last) ? last : 'other'
}

export function emitGtagEvent(name: string, params: Record<string, string>) {
  try {
    if (typeof window === 'undefined') return
    if (new URLSearchParams(location.search).get('analytics_test') === '1') return
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
    if (typeof gtag !== 'function') return
    gtag('event', name, params)
  } catch { /* GA4 上报异常不得影响交互。 */ }
}

export function trackGtagToolView() {
  emitGtagEvent('keep_tool_view', {
    route_slug: toolRouteSlug(location.pathname),
    language: cleanContext({ language: document.documentElement.lang }).language,
  })
}

export function trackGtagParseResult(url: string, result: 'success' | 'error', errorCode?: string) {
  emitGtagEvent('keep_parse_result', {
    route_slug: toolRouteSlug(location.pathname),
    language: cleanContext({ language: document.documentElement.lang }).language,
    platform: platformCategory(url),
    result,
    error_code: result === 'success' ? 'none' : cleanGtagErrorCode(errorCode),
    input_type: url === EXAMPLE_URL ? 'example' : 'user_input',
  })
}

export function trackGtagDownloadResult(url: string, result: 'completed' | 'error' | 'paused', errorCode?: string) {
  emitGtagEvent('keep_download_result', {
    route_slug: toolRouteSlug(location.pathname),
    language: cleanContext({ language: document.documentElement.lang }).language,
    platform: platformCategory(url),
    result,
    error_code: result === 'error' ? cleanGtagErrorCode(errorCode) : 'none',
  })
}

export function trackGtagFileSave() {
  emitGtagEvent('keep_file_save', {
    route_slug: toolRouteSlug(location.pathname),
    language: cleanContext({ language: document.documentElement.lang }).language,
  })
}

export function browserContext(url?: string) {
  const params = new URLSearchParams(location.search)
  let storage: StorageLike | null = null
  try { storage = typeof sessionStorage !== 'undefined' ? sessionStorage : null } catch { storage = null }
  const attribution = resolveAttribution({ search: location.search, referrer: document.referrer, hostname: location.hostname }, storage)
  return cleanContext({
    utm: attribution.utm,
    referrer: attribution.referrer,
    language: document.documentElement.lang,
    input: url ? url === EXAMPLE_URL ? 'example' : 'user_input' : 'unknown',
    test: params.get('analytics_test') === '1',
  })
}
