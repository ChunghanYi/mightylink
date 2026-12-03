import { createI18n } from 'vue-i18n'
import ko from './locales/ko.js'
import en from './locales/en.js'

const STORAGE_KEY = 'mightylink-lang'
const isBrowser = typeof window !== 'undefined'

function detectInitialLang() {
  if (!isBrowser) return 'ko'
  try {
    const savedLang = localStorage.getItem(STORAGE_KEY)
    if (savedLang === 'ko' || savedLang === 'en') return savedLang
  } catch (e) {
    // ignore storage errors
  }
  return navigator.language?.toLowerCase().startsWith('ko') ? 'ko' : 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLang(),
  fallbackLocale: 'en',
  messages: { ko, en },
})

export function setLocale(lang) {
  i18n.global.locale.value = lang
  if (!isBrowser) return
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch (e) {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang
  }
}
