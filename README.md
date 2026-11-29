# MightyLink Lab. Official Website (SPA)

MightyLink Lab.(마이티링크 랩) 공식 웹사이트 소스코드 저장소입니다.  
Vue 3, Vite, Tailwind CSS, Vue I18n을 기반으로 구축된 단일 페이지 애플리케이션(SPA)으로, **Cloudflare Pages** 배포 및 **로컬 Apache2** 웹서버 환경에 100% 최적화되어 있습니다.

---

## 🚀 주요 특징 (Key Features)

1. **다국어 (i18n) 지원**:
   - 한국어 (KO) 및 영어 (EN) 실시간 원클릭 언어 전환 지원.
   - `src/locales/ko.js`, `src/locales/en.js`
2. **사이버보안 & AI 테크놀로지 다크 테마**:
   - 밝은 톤(Light Theme): 화이트/라이트 그레이 바탕(slate-50/white), 포인트 컬러는 블루~시안 계열(신뢰감/보안 이미지) 1~2가지로 절제
   - 글래스모피즘·네온 등 과한 이펙트 배제, 여백과 타이포그래피 중심의 담백한 엔터프라이즈 스타일
   - 모바일/태블릿/데스크톱 반응형
3. **핵심 제품 라인업 상세 소개**:
   - **MightyXDDoS BR (DDoS Mitigator + L2 Bridge)**: FD.io VPP & eBPF XDP 기반 투명한 Bump-in-the-Wire 인라인 DDoS 방어 브릿지.
   - **MightyADC (DDoS Mitigator + L4/L7 LB + AI Gateway)**: 커널 eBPF XDP 선제 DDoS 방어, 6-Mode L4 Maglev & HAProxy L7 로드밸런서, 멀티 LLM·MCP·A2A 통합 AI 게이트웨이.
   - **MightyConnect (P2P Security Platform)**: WireGuard + PQC(ML-KEM) + 2FA, Mesh P2P Direct Connect (NAT Hole Punching), WERP E2E 암호화 릴레이, FD.io VPP & DPDK 고속 패킷 중계, 통합 Access Rule & VPN Group.
4. **문의 및 기술 지원 (Contact)**:
   - 회사명: MightyLink Lab.(마이티링크 랩)
   - 대표 이메일: `----@gmail.com`
   - 공식 웹사이트: `www.mightyconn.com`

---

## 🛠️ 개발 및 로컬 테스트 (Local Development & Testing)

### 1. 개발 서버 실행
```bash
npm install
npm run dev
# 브라우저에서 http://localhost:5173 접속
```

### 2. 프로덕션 정적 빌드
```bash
npm run build
# dist/ 폴더에 완전한 정적 HTML/CSS/JS 생성
```

### 3. 로컬 Apache2 웹서버 배포 및 검증
현재 PC의 Apache2 웹서버(`/var/www/html`)로 원클릭 배포하여 실제 브라우저 서빙 상태를 점검합니다.
```bash
./deploy-local.sh
# 또는 sudo ./deploy-local.sh
```
배포 완료 후 브라우저에서 `http://localhost/mightylink/` 로 접속하여 확인합니다.

---

## ☁️ Cloudflare Pages 배포 가이드 (Cloudflare Pages Deployment)

1. **Git 저장소 연결**: GitHub / GitLab에 본 저장소 푸시.
2. **Cloudflare Pages 프로젝트 생성**:
   - **Framework Preset**: `Vite` (또는 `Vue.js`)
   - **Build Command**: `npm run build`
   - **Build Output Directory**: `dist`
   - **Root Directory**: `/` (기본값)
   - **Node.js 버전**: 20 이상
3. **도메인 연결**:
   - `www.mightyconn.com` 또는 원하는 도메인을 CNAME으로 연결.

---

## 📊 다운로드 / 방문자 카운터 (Cloudflare Pages Functions + D1)

PDF 다운로드 횟수와 방문자 수는 Cloudflare D1(SQLite)에 저장됩니다.

- `functions/docs/[file].js` — `/docs/*.pdf` 요청 자체를 가로채 +1 후 원본 PDF 전송 (버튼 클릭, 직접 링크, 검색엔진 유입 모두 집계. 봇 UA와 PDF 뷰어의 후속 Range 요청은 제외)
- `functions/api/counts.js` — `GET /api/counts` 전체 카운트 조회
- `functions/api/visit.js` — `POST /api/visit` 방문자 수 +1 (브라우저 세션당 1회)
- `db/schema.sql` — 테이블 생성 + 초기값 (여러 번 실행해도 안전)

### 최초 1회 설정
1. Cloudflare 대시보드 → **Storage & Databases → D1** → `mightylink-counter` 데이터베이스 생성
2. 생성한 DB의 **Console** 탭에 `db/schema.sql` 내용을 붙여넣고 실행
   (또는 `npx wrangler d1 execute mightylink-counter --remote --file=db/schema.sql`)
3. **Workers & Pages → (이 Pages 프로젝트) → Settings → Bindings → Add → D1 database**
   - Variable name: `DB` / D1 database: `mightylink-counter` (Production, 필요 시 Preview 도)
4. 재배포 (Deployments → Retry deployment 또는 git push)
5. 확인: `https://<도메인>/api/counts` 가 JSON 을 반환하면 정상

로컬 `npm run dev` / 로컬 Apache 에서는 Functions 가 없으므로 카운트가 올라가지 않고 마지막 캐시 값만 표시됩니다.

## 📄 PDF 버전 교체 방법

예: `Mighty_ADC_v0.96.pdf` → `Mighty_ADC_v0.97.pdf`

1. `public/docs/` 에 새 PDF 추가, 이전 버전 PDF 삭제
2. `src/config/documents.js` 에서 해당 항목의 `file` 값만 새 파일명으로 수정
   ```js
   doc_adc: { file: 'Mighty_ADC_v0.97.pdf' },
   ```
3. 커밋 & 푸시 → Cloudflare Pages 자동 배포

`doc_adc` 같은 **key 는 바꾸지 마세요.** key 가 유지되면 다운로드 횟수가 그대로 이어서 누적됩니다.
(HeroSection.vue, Functions, D1 은 수정할 필요 없습니다.)

---

## 📂 디렉토리 구조
```text
mightylink/
├── public/
│   ├── docs/                            # 배포되는 PDF (버전 교체 시 여기 + src/config/documents.js)
│   │   ├── Mighty_DDoS_Mitigator_v1.02.pdf
│   │   ├── Mighty_ADC_v0.96.pdf
│   │   ├── Mighty_Connect_Security_Platform_v1.02.pdf
│   │   └── Mighty_Protective_DNS_DHCP_IPAM_v0.9.pdf
│   └── favicon.png
├── src/
│   ├── assets/main.css
│   ├── components/
│   │   ├── Navbar.vue
│   │   ├── HeroSection.vue
│   │   ├── CompanySection.vue
│   │   ├── MightyXDDoSSection.vue
│   │   ├── MightyADCSection.vue
│   │   ├── MightyConnectSection.vue
│   │   ├── DevicesSection.vue
│   │   ├── BlogSection.vue
│   │   ├── ContactSection.vue
│   │   └── Footer.vue
│   ├── locales/{ko,en}.js
│   ├── config/documents.js              # PDF 목록 (key ↔ 파일명) 단일 설정 지점
│   ├── services/counter.js              # /api/counts, /api/visit 호출
│   ├── i18n.js
│   ├── theme.js
│   ├── App.vue
│   └── main.js
├── functions/                           # Cloudflare Pages Functions (카운터)
│   ├── _lib/counter.js
│   ├── api/counts.js
│   ├── api/visit.js
│   └── docs/[file].js
├── db/schema.sql                        # D1 스키마 + 초기값
├── deploy-local.sh                      # 로컬 Apache2 배포 스크립트
├── index.html
├── package.json
└── vite.config.js
```
