<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { DOC_KEYS, fetchDocCount, incrementDocCount, getLocalCount } from '../services/counter.js'

const { t } = useI18n()
const canvasRef = ref(null)

// Download counts state (initialized with cached counts)
const counts = ref({
  [DOC_KEYS.XDDOS]: getLocalCount(DOC_KEYS.XDDOS),
  [DOC_KEYS.ADC]: getLocalCount(DOC_KEYS.ADC),
  [DOC_KEYS.CONNECT]: getLocalCount(DOC_KEYS.CONNECT),
  [DOC_KEYS.DDI]: getLocalCount(DOC_KEYS.DDI),
})

const isDownloading = ref({
  [DOC_KEYS.XDDOS]: false,
  [DOC_KEYS.ADC]: false,
  [DOC_KEYS.CONNECT]: false,
  [DOC_KEYS.DDI]: false,
})

const formatCount = (val) => {
  if (typeof val !== 'number' || isNaN(val)) return '0'
  return val.toLocaleString()
}

const handleDownload = async (docKey, filePath, fileName) => {
  if (isDownloading.value[docKey]) return
  isDownloading.value[docKey] = true

  // Trigger file download immediately
  const link = document.createElement('a')
  link.href = filePath
  link.download = fileName
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // Increment count on serverless Counter API
  try {
    const updatedCount = await incrementDocCount(docKey)
    counts.value[docKey] = updatedCount
  } catch (err) {
    console.error('Count update error:', err)
  } finally {
    setTimeout(() => {
      isDownloading.value[docKey] = false
    }, 600)
  }
}

let animId = null
let onResize = null

onMounted(async () => {
  // Fetch latest counts from serverless Counter API
  Promise.all([
    fetchDocCount(DOC_KEYS.XDDOS),
    fetchDocCount(DOC_KEYS.ADC),
    fetchDocCount(DOC_KEYS.CONNECT),
    fetchDocCount(DOC_KEYS.DDI),
  ]).then(([xddosCount, adcCount, connectCount, ddiCount]) => {
    counts.value[DOC_KEYS.XDDOS] = xddosCount
    counts.value[DOC_KEYS.ADC] = adcCount
    counts.value[DOC_KEYS.CONNECT] = connectCount
    counts.value[DOC_KEYS.DDI] = ddiCount
  })

  const canvas = canvasRef.value
  if (!canvas || !canvas.parentElement) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let w = (canvas.width = canvas.parentElement.offsetWidth)
  let h = (canvas.height = canvas.parentElement.offsetHeight)

  // Configure high-speed packet tracks (horizontal lines)
  const trackCount = 6
  const tracks = []
  const setupTracks = () => {
    tracks.length = 0
    for (let i = 0; i < trackCount; i++) {
      tracks.push(Math.round((h * (i + 1)) / (trackCount + 1)))
    }
  }
  setupTracks()

  // 7 calm, elegant packet ribbons drifting smoothly
  const packetCount = 7
  const packets = []

  const colorPalette = [
    { dark: '#00f0ff', light: '#0284c7', glow: 'rgba(6, 182, 212, 0.6)' },   // Cyan
    { dark: '#38bdf8', light: '#2563eb', glow: 'rgba(59, 130, 246, 0.6)' },   // Blue
    { dark: '#818cf8', light: '#4f46e5', glow: 'rgba(99, 102, 241, 0.6)' },   // Indigo
    { dark: '#c084fc', light: '#9333ea', glow: 'rgba(192, 132, 252, 0.6)' },  // Purple
  ]

  const initPacket = (p, randomInitialX = false) => {
    const trackY = tracks[Math.floor(Math.random() * tracks.length)]
    const dir = Math.random() > 0.4 ? 1 : -1
    const col = colorPalette[Math.floor(Math.random() * colorPalette.length)]
    const speed = 0.45 + Math.random() * 0.75 // Gentle, calm, relaxing drift
    const len = 180 + Math.random() * 220     // Long, elegant light ribbon

    p.y = trackY
    p.dir = dir
    p.speed = speed * dir
    p.len = len
    p.color = col
    p.width = 1.8 + Math.random() * 0.8
    p.x = randomInitialX
      ? Math.random() * w
      : dir === 1
      ? -len - Math.random() * 120
      : w + len + Math.random() * 120
  }

  for (let i = 0; i < packetCount; i++) {
    const p = {}
    initPacket(p, true)
    packets.push(p)
  }

  const render = () => {
    ctx.clearRect(0, 0, w, h)
    const isDark = document.documentElement.classList.contains('dark')

    // 1. Draw subtle packet track lines
    ctx.lineWidth = 1
    ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.05)' : 'rgba(148, 163, 184, 0.12)'
    for (const y of tracks) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // 2. Draw calm, glowing light ribbons
    for (const p of packets) {
      p.x += p.speed

      // Reset when exiting screen
      if (p.dir === 1 && p.x - p.len > w) {
        initPacket(p)
      } else if (p.dir === -1 && p.x + p.len < 0) {
        initPacket(p)
      }

      const activeColor = isDark ? p.color.dark : p.color.light
      const tailX = p.x - p.dir * p.len

      // Draw soft glowing gradient tail
      const gradient = ctx.createLinearGradient(tailX, p.y, p.x, p.y)
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
      gradient.addColorStop(0.7, activeColor + '44')
      gradient.addColorStop(1, activeColor)

      ctx.save()
      ctx.shadowBlur = isDark ? 10 : 6
      ctx.shadowColor = p.color.glow
      ctx.strokeStyle = gradient
      ctx.lineWidth = p.width
      ctx.lineCap = 'round'

      ctx.beginPath()
      ctx.moveTo(tailX, p.y)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()

      // Soft photon head
      ctx.fillStyle = isDark ? '#ffffff' : activeColor
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.width * 0.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    animId = requestAnimationFrame(render)
  }

  onResize = () => {
    if (!canvas || !canvas.parentElement) return
    w = canvas.width = canvas.parentElement.offsetWidth
    h = canvas.height = canvas.parentElement.offsetHeight
    setupTracks()
  }

  window.addEventListener('resize', onResize)
  animId = requestAnimationFrame(render)
})

onUnmounted(() => {
  if (animId) cancelAnimationFrame(animId)
  if (onResize) window.removeEventListener('resize', onResize)
})
</script>

<template>
  <section id="top" class="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors duration-300">
    <!-- Dynamic Cyber Grid, Ambient Aurora Glow & High-Speed Packet Streams -->
    <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <!-- 1. Ambient Aurora Glowing Orbs -->
      <div class="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[460px] bg-gradient-to-tr from-blue-500/20 via-cyan-400/25 to-indigo-500/20 dark:from-blue-600/30 dark:via-cyan-400/25 dark:to-indigo-500/25 rounded-full blur-[100px] animate-aurora-glow"></div>
      <div class="absolute top-1/4 -left-20 w-[420px] h-[340px] bg-gradient-to-br from-cyan-400/15 to-blue-500/10 dark:from-cyan-500/20 dark:to-blue-600/15 rounded-full blur-[90px] animate-aurora-float-1"></div>
      <div class="absolute top-1/3 -right-20 w-[480px] h-[360px] bg-gradient-to-bl from-indigo-500/15 to-cyan-400/10 dark:from-indigo-600/20 dark:to-cyan-500/15 rounded-full blur-[90px] animate-aurora-float-2"></div>

      <!-- 2. Cyber Matrix Grid with Soft Radial Falloff -->
      <div class="hero-cyber-grid"></div>

      <!-- 3. High-Speed Packet Stream Canvas (Calm & Elegant Line-Rate Beams) -->
      <canvas ref="canvasRef" class="absolute inset-0 h-full w-full opacity-70 dark:opacity-85"></canvas>
    </div>

    <div class="relative mx-auto max-w-6xl px-6 py-24 text-center sm:py-32">
      <span class="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/60 px-4 py-1.5 text-xs font-semibold text-blue-700 dark:text-cyan-300">
        {{ t('hero.badge') }}
      </span>

      <h1 class="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
        <span class="block text-slate-900 dark:text-white">{{ t('hero.title1') }}</span>
        <span class="block bg-gradient-to-r from-blue-600 to-cyan-500 dark:from-blue-400 dark:to-cyan-300 bg-clip-text text-transparent mt-1 sm:mt-2">{{ t('hero.title2') }}</span>
      </h1>

      <p class="mx-auto mt-6 max-w-2xl text-lg sm:text-xl font-medium text-slate-600 dark:text-slate-300 break-keep leading-relaxed">
        {{ t('hero.desc') }}
      </p>

      <!-- 4 Core Technological Pillars -->
      <div class="mx-auto mt-8 flex max-w-5xl flex-wrap items-center justify-center gap-3 sm:gap-3.5">
        <div class="inline-flex items-center gap-2.5 rounded-full border border-blue-200/90 dark:border-blue-900/60 bg-white/80 dark:bg-slate-900/80 px-4 py-2 text-xs sm:text-sm font-medium shadow-2xs backdrop-blur-xs transition hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-xs">
          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white shadow-2xs">1</span>
          <span class="font-bold text-blue-600 dark:text-cyan-400">{{ t('hero.pillar1Tech') }}</span>
          <span class="text-slate-600 dark:text-slate-300">{{ t('hero.pillar1Label') }}</span>
        </div>
        <div class="inline-flex items-center gap-2.5 rounded-full border border-rose-200/90 dark:border-rose-900/60 bg-white/80 dark:bg-slate-900/80 px-4 py-2 text-xs sm:text-sm font-medium shadow-2xs backdrop-blur-xs transition hover:border-rose-400 dark:hover:border-rose-500 hover:shadow-xs">
          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white shadow-2xs">2</span>
          <span class="font-bold text-rose-600 dark:text-rose-400">{{ t('hero.pillar2Tech') }}</span>
          <span class="text-slate-600 dark:text-slate-300">{{ t('hero.pillar2Label') }}</span>
        </div>
        <div class="inline-flex items-center gap-2.5 rounded-full border border-indigo-200/90 dark:border-indigo-900/60 bg-white/80 dark:bg-slate-900/80 px-4 py-2 text-xs sm:text-sm font-medium shadow-2xs backdrop-blur-xs transition hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xs">
          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white shadow-2xs">3</span>
          <span class="font-bold text-indigo-600 dark:text-indigo-400">{{ t('hero.pillar3Tech') }}</span>
          <span class="text-slate-600 dark:text-slate-300">{{ t('hero.pillar3Label') }}</span>
        </div>
        <div class="inline-flex items-center gap-2.5 rounded-full border border-cyan-200/90 dark:border-cyan-900/60 bg-white/80 dark:bg-slate-900/80 px-4 py-2 text-xs sm:text-sm font-medium shadow-2xs backdrop-blur-xs transition hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-xs">
          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white shadow-2xs">4</span>
          <span>
            <span class="font-bold text-cyan-600 dark:text-cyan-400">{{ t('hero.pillar4Tech') }}</span><span class="font-medium text-slate-600 dark:text-slate-300">{{ t('hero.pillar4Label') }}</span>
          </span>
        </div>
      </div>

      <div class="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2">
        <!-- Series 01: MightyXDDoS BR (DDoS Mitigator + L2 Bridge) - Rose/Amber theme -->
        <a
          href="#mightyxddos"
          class="group relative flex flex-col justify-between rounded-2xl border border-rose-200/90 dark:border-rose-900/60 bg-gradient-to-br from-rose-50/90 via-pink-50/40 to-amber-100/50 dark:from-rose-950/50 dark:via-slate-900/90 dark:to-amber-950/40 p-6 text-left shadow-xs transition-all duration-300 hover:border-rose-400 dark:hover:border-rose-500 hover:shadow-lg hover:shadow-rose-500/10 hover:-translate-y-1"
        >
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold tracking-widest text-rose-600 dark:text-rose-400">MightyXDDoS BR</span>
              <span class="rounded-full border border-rose-200/80 dark:border-rose-800/80 bg-rose-100/90 dark:bg-rose-950/90 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">Series 01</span>
            </div>
            <p class="mt-2 text-base font-bold text-rose-700 dark:text-rose-300">{{ t('hero.xddosTag') }}</p>
            <p class="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">{{ t('hero.xddosDesc') }}</p>
          </div>
          <div class="mt-5 flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <span>{{ t('hero.viewProduct') }}</span>
            <svg class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </a>

        <!-- Series 02: MightyADC (DDoS Mitigator + L4/L7 Load Balancer + AI Gateway) - Emerald/Indigo theme -->
        <a
          href="#mightyadc"
          class="group relative flex flex-col justify-between rounded-2xl border border-emerald-200/90 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-indigo-100/50 dark:from-emerald-950/50 dark:via-slate-900/90 dark:to-indigo-950/40 p-6 text-left shadow-xs transition-all duration-300 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-lg hover:shadow-emerald-500/10 hover:-translate-y-1"
        >
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold tracking-widest text-emerald-600 dark:text-emerald-400">MightyADC</span>
              <span class="rounded-full border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-100/90 dark:bg-emerald-950/90 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">Series 02</span>
            </div>
            <p class="mt-2 text-base font-bold text-emerald-700 dark:text-emerald-300">{{ t('hero.adcTag') }}</p>
            <p class="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">{{ t('hero.adcDesc') }}</p>
          </div>
          <div class="mt-5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span>{{ t('hero.viewProduct') }}</span>
            <svg class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </a>

        <!-- Series 03: MightyConnect (P2P Mesh Network) - Cyan/Teal theme -->
        <a
          href="#mightyconnect"
          class="group relative flex flex-col justify-between rounded-2xl border border-cyan-200/90 dark:border-cyan-900/60 bg-gradient-to-br from-cyan-50/90 via-teal-50/40 to-emerald-100/50 dark:from-cyan-950/50 dark:via-slate-900/90 dark:to-teal-950/40 p-6 text-left shadow-xs transition-all duration-300 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/10 hover:-translate-y-1"
        >
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold tracking-widest text-cyan-600 dark:text-cyan-400">MightyConnect</span>
              <span class="rounded-full border border-cyan-200/80 dark:border-cyan-800/80 bg-cyan-100/90 dark:bg-cyan-950/90 px-2 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">Series 03</span>
            </div>
            <p class="mt-2 text-base font-bold text-teal-700 dark:text-teal-300">{{ t('hero.connectTag') }}</p>
            <p class="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">{{ t('hero.connectDesc') }}</p>
          </div>
          <div class="mt-5 flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
            <span>{{ t('hero.viewProduct') }}</span>
            <svg class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </a>

        <!-- Series 04: MightyDDI (DHCP, DNS, IPAM Security Platform) - Indigo/Purple theme -->
        <a
          href="#mightyddi"
          class="group relative flex flex-col justify-between rounded-2xl border border-indigo-200/90 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/90 via-purple-50/40 to-sky-100/50 dark:from-indigo-950/50 dark:via-slate-900/90 dark:to-purple-950/40 p-6 text-left shadow-xs transition-all duration-300 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-500/10 hover:-translate-y-1"
        >
          <div>
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="text-xs font-extrabold tracking-widest text-indigo-600 dark:text-indigo-400">MightyDDI</span>
                <span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/90 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  {{ t('mightyddi.status') }}
                </span>
              </div>
              <span class="whitespace-nowrap rounded-full border border-indigo-200/80 dark:border-indigo-800/80 bg-indigo-100/90 dark:bg-indigo-950/90 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">Series 04</span>
            </div>
            <p class="mt-2 text-base font-bold text-indigo-700 dark:text-indigo-300">{{ t('hero.ddiTag') }}</p>
            <p class="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">{{ t('hero.ddiDesc') }}</p>
          </div>
          <div class="mt-5 flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <span>{{ t('hero.viewProduct') }}</span>
            <svg class="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </a>
      </div>

      <!-- Technical Whitepapers Resource Hub Card (Below 4 Product Summary Cards) -->
      <div
        v-reveal
        class="mx-auto mt-10 max-w-6xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 p-7 sm:p-9 text-left shadow-sm dark:shadow-black/40 backdrop-blur-xs transition-colors"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-start sm:items-center gap-4">
            <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-pink-600 dark:text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white break-keep">
                {{ t('contact.docsTitle') }}
              </h3>
              <p class="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
                {{ t('contact.docsDesc') }}
              </p>
            </div>
          </div>
          <span class="inline-flex self-start sm:self-center shrink-0 items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            Technical PDFs
          </span>
        </div>

        <!-- Whitepaper Cards Grid (2x2 on Desktop) -->
        <div class="mt-6 grid gap-4 md:grid-cols-2">
          <!-- Doc 1: MightyXDDoS BR -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 p-5 hover:border-rose-300 dark:hover:border-rose-500/50 transition">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 font-bold text-xs">
                PDF
              </div>
              <div>
                <h4 class="text-sm font-bold text-slate-900 dark:text-white">{{ t('contact.docXDDoS') }}</h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('contact.docXDDoSDesc') }}</p>
                <div class="mt-2.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold border border-rose-200/70 dark:border-rose-800/60 text-[11px]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {{ t('contact.docDownloads', { count: formatCount(counts[DOC_KEYS.XDDOS]) }) }}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              @click="handleDownload(DOC_KEYS.XDDOS, './docs/Mighty_DDoS_Mitigator_v1.02.pdf', 'Mighty_DDoS_Mitigator_v1.02.pdf')"
              :disabled="isDownloading[DOC_KEYS.XDDOS]"
              class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-rose-400 dark:hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 shadow-xs transition active:scale-95 disabled:opacity-70 cursor-pointer"
            >
              <svg v-if="!isDownloading[DOC_KEYS.XDDOS]" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <svg v-else class="animate-spin h-4 w-4 text-rose-600 dark:text-rose-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{{ isDownloading[DOC_KEYS.XDDOS] ? t('contact.downloading') : t('contact.downloadPdf') }}</span>
            </button>
          </div>

          <!-- Doc 2: MightyADC -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 p-5 hover:border-emerald-300 dark:hover:border-emerald-500/50 transition">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-bold text-xs">
                PDF
              </div>
              <div>
                <h4 class="text-sm font-bold text-slate-900 dark:text-white">{{ t('contact.docADC') }}</h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('contact.docADCDesc') }}</p>
                <div class="mt-2.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200/70 dark:border-emerald-800/60 text-[11px]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {{ t('contact.docDownloads', { count: formatCount(counts[DOC_KEYS.ADC]) }) }}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              @click="handleDownload(DOC_KEYS.ADC, './docs/Mighty_ADC_v0.96.pdf', 'Mighty_ADC_v0.96.pdf')"
              :disabled="isDownloading[DOC_KEYS.ADC]"
              class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-400 dark:hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 shadow-xs transition active:scale-95 disabled:opacity-70 cursor-pointer"
            >
              <svg v-if="!isDownloading[DOC_KEYS.ADC]" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <svg v-else class="animate-spin h-4 w-4 text-emerald-600 dark:text-emerald-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{{ isDownloading[DOC_KEYS.ADC] ? t('contact.downloading') : t('contact.downloadPdf') }}</span>
            </button>
          </div>

          <!-- Doc 3: MightyConnect -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 p-5 hover:border-cyan-300 dark:hover:border-cyan-500/50 transition">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800 font-bold text-xs">
                PDF
              </div>
              <div>
                <h4 class="text-sm font-bold text-slate-900 dark:text-white">{{ t('contact.docConnect') }}</h4>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('contact.docConnectDesc') }}</p>
                <div class="mt-2.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 font-semibold border border-cyan-200/70 dark:border-cyan-800/60 text-[11px]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {{ t('contact.docDownloads', { count: formatCount(counts[DOC_KEYS.CONNECT]) }) }}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              @click="handleDownload(DOC_KEYS.CONNECT, './docs/Mighty_Connect_Security_Platform_v1.02.pdf', 'Mighty_Connect_Security_Platform_v1.02.pdf')"
              :disabled="isDownloading[DOC_KEYS.CONNECT]"
              class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-cyan-400 dark:hover:border-cyan-400 hover:text-cyan-600 dark:hover:text-cyan-300 shadow-xs transition active:scale-95 disabled:opacity-70 cursor-pointer"
            >
              <svg v-if="!isDownloading[DOC_KEYS.CONNECT]" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <svg v-else class="animate-spin h-4 w-4 text-cyan-600 dark:text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{{ isDownloading[DOC_KEYS.CONNECT] ? t('contact.downloading') : t('contact.downloadPdf') }}</span>
            </button>
          </div>

          <!-- Doc 4: MightyDDI -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 p-5 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 font-bold text-xs">
                PDF
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h4 class="text-sm font-bold text-slate-900 dark:text-white">{{ t('contact.docDDI') }}</h4>
                  <span class="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/90 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80">
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                    {{ t('contact.docStatusWip') }}
                  </span>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{{ t('contact.docDDIDesc') }}</p>
                <div class="mt-2.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/70 dark:border-indigo-800/60 text-[11px]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    {{ t('contact.docDownloads', { count: formatCount(counts[DOC_KEYS.DDI]) }) }}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              @click="handleDownload(DOC_KEYS.DDI, './docs/Mighty_Protective_DNS_DHCP_IPAM_v0.7.pdf', 'Mighty_Protective_DNS_DHCP_IPAM_v0.7.pdf')"
              :disabled="isDownloading[DOC_KEYS.DDI]"
              class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 shadow-xs transition active:scale-95 disabled:opacity-70 cursor-pointer"
            >
              <svg v-if="!isDownloading[DOC_KEYS.DDI]" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <svg v-else class="animate-spin h-4 w-4 text-indigo-600 dark:text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{{ isDownloading[DOC_KEYS.DDI] ? t('contact.downloading') : t('contact.downloadPdf') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
