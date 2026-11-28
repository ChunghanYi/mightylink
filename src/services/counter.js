/**
 * Document Download Counter Service
 * Uses Abacus API (public counter) with LocalStorage fallback & caching
 */

const NAMESPACE = 'mightylink.com'
const PRIMARY_API = 'https://abacus.jasoncameron.dev'

const STORAGE_KEY_PREFIX = 'mightylink_doc_count_'

export const DOC_KEYS = {
  XDDOS: 'doc_xddos',
  ADC: 'doc_adc',
  CONNECT: 'doc_connect',
  DDI: 'doc_ddi',
  PAGE_VIEW: 'page_views'
}

const SESSION_VIEW_KEY = 'mightylink_page_viewed'

/**
 * Check if running on local development/test environment
 */
export function isLocalHost() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.local')
  )
}

/**
 * Get cached count from localStorage
 */
export function getLocalCount(docKey) {
  try {
    const val = localStorage.getItem(`${STORAGE_KEY_PREFIX}${docKey}`)
    return val !== null ? parseInt(val, 10) : 0
  } catch (e) {
    return 0
  }
}

/**
 * Save count to localStorage
 */
export function setLocalCount(docKey, count) {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${docKey}`, String(count))
  } catch (e) {
    // ignore quota/storage errors
  }
}

/**
 * Fetch the current download count for a given document key
 * @param {string} docKey - e.g. 'doc_xddos', 'doc_adc', 'doc_connect'
 * @returns {Promise<number>}
 */
export async function fetchDocCount(docKey) {
  const cached = getLocalCount(docKey)
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 4000)

    const res = await fetch(`${PRIMARY_API}/get/${NAMESPACE}/${docKey}`, {
      signal: controller.signal
    })
    clearTimeout(timeoutId)

    if (res.ok) {
      const data = await res.json()
      if (typeof data.value === 'number') {
        setLocalCount(docKey, data.value)
        return data.value
      }
    }
    return cached
  } catch (err) {
    console.warn(`[DocCounter] Failed to fetch count for ${docKey}, using cache:`, err)
    return cached
  }
}

/**
 * Increment the download count for a given document key
 * @param {string} docKey - e.g. 'doc_xddos', 'doc_adc', 'doc_connect'
 * @returns {Promise<number>} - New count
 */
export async function incrementDocCount(docKey) {
  const current = getLocalCount(docKey)

  // Prevent incrementing production count when testing on localhost
  if (isLocalHost()) {
    console.info(`[DocCounter] Localhost detected — skipping remote increment for ${docKey}`)
    return fetchDocCount(docKey)
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 4000)

    const res = await fetch(`${PRIMARY_API}/hit/${NAMESPACE}/${docKey}`, {
      signal: controller.signal
    })
    clearTimeout(timeoutId)

    if (res.ok) {
      const data = await res.json()
      if (typeof data.value === 'number') {
        setLocalCount(docKey, data.value)
        return data.value
      }
    }
  } catch (err) {
    console.warn(`[DocCounter] Failed to increment count for ${docKey} online, fallback to local:`, err)
  }

  // Fallback: Increment local count
  const newCount = current + 1
  setLocalCount(docKey, newCount)
  return newCount
}

/**
 * Record a page visit (once per browser session, skipped on localhost)
 * and return the latest total page view count.
 * @returns {Promise<number>}
 */
export async function trackPageView() {
  if (isLocalHost()) {
    return fetchDocCount(DOC_KEYS.PAGE_VIEW)
  }

  let alreadyViewed = false
  try {
    alreadyViewed = sessionStorage.getItem(SESSION_VIEW_KEY) === '1'
  } catch (e) {
    // ignore storage errors
  }

  if (alreadyViewed) {
    return fetchDocCount(DOC_KEYS.PAGE_VIEW)
  }

  try {
    sessionStorage.setItem(SESSION_VIEW_KEY, '1')
  } catch (e) {
    // ignore storage errors
  }

  return incrementDocCount(DOC_KEYS.PAGE_VIEW)
}
