/**
 * Download / Visit Counter Service
 * Backend: Cloudflare Pages Functions + D1 (functions/api/*, functions/docs/[file].js)
 *
 * - PDF 다운로드 집계는 서버에서 PDF 요청 자체를 가로채 처리하므로
 *   프론트엔드는 값을 조회/표시만 한다.
 * - API 실패 시(로컬 vite 개발 서버, 로컬 Apache 등) localStorage 의 마지막 값을 표시하며,
 *   로컬에서 임의로 값을 증가시키지 않는다.
 */
import { DOCUMENTS, PAGE_VIEW_KEY } from '../config/documents.js'

export const DOC_KEYS = {
  XDDOS: 'doc_xddos',
  ADC: 'doc_adc',
  CONNECT: 'doc_connect',
  DDI: 'doc_ddi',
  PAGE_VIEW: PAGE_VIEW_KEY,
}

const STORAGE_KEY_PREFIX = 'mightylink_doc_count_'
const SESSION_VIEW_KEY = 'mightylink_page_viewed'
const TIMEOUT_MS = 4000

export function isLocalHost() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.local')
}

export function getLocalCount(key) {
  if (typeof window === 'undefined') return 0
  try {
    const val = localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`)
    return val !== null ? parseInt(val, 10) || 0 : 0
  } catch (e) {
    return 0
  }
}

function setLocalCount(key, count) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, String(count))
  } catch (e) {
    // ignore quota/storage errors
  }
}

async function apiFetch(path, options = {}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(path, { ...options, cache: 'no-store', signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timeoutId)
  }
}

/** API 경로: 사이트 base('./')를 따르도록 상대 경로 사용 */
const apiUrl = (p) => new URL(`./api/${p}`, document.baseURI).toString()

/**
 * 전체 카운터 값을 조회한다. 실패 시 캐시 값을 반환.
 * @returns {Promise<Record<string, number>>}
 */
export async function fetchAllCounts() {
  const keys = [...Object.keys(DOCUMENTS), PAGE_VIEW_KEY]
  try {
    const data = await apiFetch(apiUrl('counts'))
    const out = {}
    for (const k of keys) {
      const v = typeof data[k] === 'number' ? data[k] : getLocalCount(k)
      setLocalCount(k, v)
      out[k] = v
    }
    return out
  } catch (err) {
    console.warn('[Counter] Failed to fetch counts, using cache:', err)
    return Object.fromEntries(keys.map((k) => [k, getLocalCount(k)]))
  }
}

/**
 * 방문 기록 (브라우저 세션당 1회, localhost 제외) 후 최신 방문자 수 반환.
 * @returns {Promise<number>}
 */
export async function trackPageView() {
  let alreadyViewed = false
  try {
    alreadyViewed = sessionStorage.getItem(SESSION_VIEW_KEY) === '1'
  } catch (e) {
    // ignore storage errors
  }

  if (alreadyViewed || isLocalHost()) {
    return (await fetchAllCounts())[PAGE_VIEW_KEY]
  }

  try {
    const data = await apiFetch(apiUrl('visit'), { method: 'POST' })
    if (typeof data.value === 'number') {
      try {
        sessionStorage.setItem(SESSION_VIEW_KEY, '1')
      } catch (e) {
        // ignore storage errors
      }
      setLocalCount(PAGE_VIEW_KEY, data.value)
      return data.value
    }
  } catch (err) {
    console.warn('[Counter] Failed to record visit, using cache:', err)
  }
  return getLocalCount(PAGE_VIEW_KEY)
}
