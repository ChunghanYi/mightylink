/**
 * Build-time SEO Post-processor
 * 1. Vue 앱을 정적 HTML 로 프리렌더링해 dist/index.html 의 <div id="app"> 안에 삽입
 *    → Google, Naver(Yeti), Bing, SNS/AI 크롤러가 JS 실행 없이 전체 콘텐츠를 수집 가능
 * 2. src/config/documents.js 의 최신 PDF 목록을 반영해 dist/sitemap.xml 자동 생성
 */
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'
import { DOCUMENTS } from '../src/config/documents.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const distDir = resolve(rootDir, 'dist')
const ssrTmpDir = resolve(rootDir, '.ssr-tmp')

const SITE_URL = 'https://mightyconn.com'

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function generateSitemap() {
  const today = new Date().toISOString().slice(0, 10)
  const urls = [
    {
      loc: `${SITE_URL}/`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '1.0',
    },
    ...Object.values(DOCUMENTS).map((doc) => ({
      loc: `${SITE_URL}/docs/${encodeURIComponent(doc.file)}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ]

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`
}

async function main() {
  try {
    // 1. SSR 번들 임시 빌드
    await build({
      root: rootDir,
      logLevel: 'warn',
      define: {
        __VUE_PROD_DEVTOOLS__: false,
      },
      ssr: {
        noExternal: ['vue-i18n'],
      },
      build: {
        ssr: resolve(rootDir, 'src/entry-prerender.js'),
        outDir: ssrTmpDir,
        emptyOutDir: true,
        rollupOptions: {
          output: {
            entryFileNames: 'entry-prerender.mjs',
          },
        },
      },
    })

    // 2. Vue 앱 정적 HTML 렌더링
    const entryUrl = pathToFileURL(resolve(ssrTmpDir, 'entry-prerender.mjs')).href
    const { render } = await import(entryUrl)
    const appHtml = await render()

    // 3. dist/index.html 에 주입
    const indexPath = resolve(distDir, 'index.html')
    const template = readFileSync(indexPath, 'utf-8')
    const target = '<div id="app"></div>'
    if (!template.includes(target)) {
      throw new Error(`Could not find "${target}" in ${indexPath}`)
    }
    const finalHtml = template.replace(target, `<div id="app">${appHtml}</div>`)
    writeFileSync(indexPath, finalHtml, 'utf-8')

    // 4. dist/sitemap.xml 생성
    const sitemapPath = resolve(distDir, 'sitemap.xml')
    writeFileSync(sitemapPath, generateSitemap(), 'utf-8')

    // 5. 프리렌더 결과 내 정적 자산 경로 검증
    const missingAssets = []
    for (const match of appHtml.matchAll(/src="\.\/(assets\/[^"]+)"/g)) {
      const assetPath = resolve(distDir, match[1])
      if (!existsSync(assetPath)) missingAssets.push(match[1])
    }
    if (missingAssets.length > 0) {
      console.warn('[prerender] Missing assets referenced in prerendered HTML:', missingAssets)
    }

    console.log(
      `[prerender] Injected ${appHtml.length.toLocaleString()} bytes into dist/index.html and generated dist/sitemap.xml (${Object.keys(DOCUMENTS).length + 1} URLs).`,
    )
  } finally {
    rmSync(ssrTmpDir, { recursive: true, force: true })
  }
}

main().catch((err) => {
  console.error('[prerender] Failed:', err)
  process.exit(1)
})
