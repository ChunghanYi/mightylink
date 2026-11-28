<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import logoFull from '../assets/images/logo-full.png'
import { DOC_KEYS, getLocalCount, trackPageView } from '../services/counter.js'

const { t } = useI18n()
const year = new Date().getFullYear()

const pageViews = ref(getLocalCount(DOC_KEYS.PAGE_VIEW))

const formatCount = (val) => {
  if (typeof val !== 'number' || isNaN(val)) return '0'
  return val.toLocaleString()
}

onMounted(async () => {
  pageViews.value = await trackPageView()
})
</script>

<template>
  <footer class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 transition-colors duration-300">
    <div class="mx-auto max-w-6xl px-6 text-center text-xs leading-relaxed text-slate-400 dark:text-slate-500">
      <div class="flex flex-wrap items-center justify-center gap-3">
        <img :src="logoFull" alt="MightyLink" class="h-8 md:h-9 w-auto object-contain rounded-lg" />
        <span class="text-slate-600 dark:text-slate-400">&copy; {{ year }} MightyLink Lab. All rights reserved.</span>
        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          <span>{{ t('footer.totalVisits', { count: formatCount(pageViews) }) }}</span>
        </span>
      </div>
      <p class="mt-2 text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
        Faster Connectivity, Flawless Security
      </p>
    </div>
  </footer>
</template>
