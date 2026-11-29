-- MightyLink 다운로드/방문자 카운터 (Cloudflare D1)
-- 여러 번 실행해도 안전함: 테이블이 있으면 건너뛰고, 초기값은 기존 값보다 클 때만 반영.

CREATE TABLE IF NOT EXISTS counts (
  key TEXT PRIMARY KEY,
  n   INTEGER NOT NULL DEFAULT 0
);

-- 기존 Abacus 카운터 값 이관 (2026-11-29 기준). 이관 직전 값으로 갱신 후 실행하세요.
INSERT INTO counts (key, n) VALUES
  ('doc_xddos',   18),
  ('doc_adc',      7),
  ('doc_connect', 10),
  ('doc_ddi',      3),
  ('page_views',  13)
ON CONFLICT(key) DO UPDATE SET n = MAX(n, excluded.n);
