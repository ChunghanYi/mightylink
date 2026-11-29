/**
 * GET /docs/<file>.pdf
 * PDF 요청 자체를 가로채 다운로드 횟수를 +1 한 뒤, 원래의 정적 PDF 를 그대로 돌려준다.
 * 버튼 클릭뿐 아니라 직접 링크 / 검색엔진 유입 / "링크 저장" 도 모두 집계된다.
 */
import { keyForFile } from '../../src/config/documents.js'
import { increment, isBot } from '../_lib/counter.js'

export async function onRequestGet(context) {
  const { request, params, env, next, waitUntil } = context
  const key = keyForFile(params.file)

  // 첫 요청만 집계: PDF 뷰어는 같은 파일에 Range 요청을 여러 번 보낸다
  const range = request.headers.get('Range')
  const isFirstChunk = !range || /^bytes=0-/.test(range)

  if (key && env.DB && isFirstChunk && !isBot(request)) {
    // 카운터 오류가 PDF 전송을 막지 않도록 응답과 분리해서 처리
    waitUntil(
      increment(env.DB, key).catch((err) => console.error('[counter] increment failed', key, err))
    )
  }

  return next()
}
