/**
 * 제품 소개서 / 기술 백서 PDF 목록 (단일 설정 지점)
 *
 * PDF 버전이 바뀌면:
 *   1. public/docs/ 에 새 PDF 를 넣고 이전 버전 PDF 는 삭제
 *   2. 아래 file 값만 새 파일명으로 수정
 * key(doc_xxx)는 절대 바꾸지 마세요. key 가 같으면 다운로드 횟수가 계속 누적됩니다.
 *
 * 이 파일은 프론트엔드(HeroSection.vue)와 Cloudflare Pages Functions
 * (functions/docs/[file].js, functions/api/counts.js) 양쪽에서 함께 사용합니다.
 */
export const DOCUMENTS = {
  doc_xddos: { file: 'Mighty_DDoS_Mitigator_v1.04.pdf' },
  doc_adc: { file: 'Mighty_ADC_v1.00.pdf' },
  doc_connect: { file: 'Mighty_Connect_Security_Platform_v1.02.pdf' },
  doc_ddi: { file: 'Mighty_Protective_DNS_DHCP_IPAM_v0.91.pdf' },
}

export const PAGE_VIEW_KEY = 'page_views'

/** 카운터 key 전체 (문서 + 방문자 수) */
export const COUNTER_KEYS = [...Object.keys(DOCUMENTS), PAGE_VIEW_KEY]

/** 파일명 → key 역매핑 */
export function keyForFile(fileName) {
  for (const [key, doc] of Object.entries(DOCUMENTS)) {
    if (doc.file === fileName) return key
  }
  return null
}

/** 사이트 기준 PDF 경로 */
export function docPath(key) {
  return `./docs/${DOCUMENTS[key].file}`
}
