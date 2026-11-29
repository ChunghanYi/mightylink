/**
 * GET /api/counts → { doc_xddos: n, doc_adc: n, doc_connect: n, doc_ddi: n, page_views: n }
 */
import { readAll, json } from '../_lib/counter.js'

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is not configured' }, 500)
  try {
    return json(await readAll(env.DB))
  } catch (err) {
    console.error('[counter] read failed', err)
    return json({ error: 'read failed' }, 500)
  }
}
