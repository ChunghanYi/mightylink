import { COUNTER_KEYS } from '../../src/config/documents.js'

/** 크롤러/봇 요청은 집계하지 않음 */
const BOT_UA = /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|httpclient|headless|monitor/i

export function isBot(request) {
  const ua = request.headers.get('User-Agent') || ''
  return ua === '' || BOT_UA.test(ua)
}

/** 원자적으로 +1 하고 새 값을 반환 (행이 없으면 1로 생성) */
export async function increment(db, key) {
  const row = await db
    .prepare(
      'INSERT INTO counts (key, n) VALUES (?1, 1) ' +
        'ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n'
    )
    .bind(key)
    .first()
  return row ? row.n : null
}

/** 전체 카운터 값 { key: n } */
export async function readAll(db) {
  const { results } = await db.prepare('SELECT key, n FROM counts').all()
  const out = Object.fromEntries(COUNTER_KEYS.map((k) => [k, 0]))
  for (const r of results) {
    if (r.key in out) out[r.key] = r.n
  }
  return out
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
