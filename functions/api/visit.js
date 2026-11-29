/**
 * POST /api/visit → 방문자 수 +1 후 { value: n }
 * (브라우저 세션당 1회 호출은 프론트엔드에서 sessionStorage 로 제어)
 */
import { PAGE_VIEW_KEY } from '../../src/config/documents.js'
import { increment, isBot, json } from '../_lib/counter.js'

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 500)
  try {
    if (isBot(request)) {
      const row = await env.DB.prepare('SELECT n FROM counts WHERE key = ?1').bind(PAGE_VIEW_KEY).first()
      return json({ value: row ? row.n : 0 })
    }
    return json({ value: await increment(env.DB, PAGE_VIEW_KEY) })
  } catch (err) {
    console.error('[counter] visit failed', err)
    return json({ error: 'visit failed' }, 500)
  }
}
