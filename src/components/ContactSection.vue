<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const email = 'contact@mightyconn.com'
</script>

<template>
  <section id="contact" class="bg-gradient-to-b from-slate-50 via-white to-slate-100/70 dark:from-slate-950 dark:via-slate-900/60 dark:to-slate-950 py-24 border-t border-slate-200 dark:border-slate-800 transition-colors duration-300">
    <div class="mx-auto max-w-6xl px-6">
      <!-- Section Header -->
      <div class="mx-auto max-w-3xl text-center">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-cyan-300 border border-blue-200/80 dark:border-blue-800 mb-3">
          {{ t('contact.tag') }}
        </span>
        <h2 class="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {{ t('contact.title') }}
        </h2>
        <p class="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed break-keep">
          {{ t('contact.desc') }}
        </p>
      </div>

      <!-- Enterprise Consultation & Direct Contact Card -->
      <div class="mx-auto mt-12 max-w-2xl">
        <div
          v-reveal
          class="flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-8 md:p-10 text-white shadow-xl"
        >
          <div>
            <div class="flex items-center justify-start">
              <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-cyan-300 ring-1 ring-white/10">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>

            <h3 class="mt-6 text-2xl font-bold tracking-tight text-white break-keep">
              {{ t('contact.inquiryTitle') }}
            </h3>
            <p class="mt-3 text-sm text-slate-300 leading-relaxed break-keep">
              {{ t('contact.inquiryDesc') }}
            </p>

            <!-- Company Info Box -->
            <div class="mt-8 space-y-3 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-xs">
              <div class="flex items-center justify-between text-xs md:text-sm">
                <span class="text-slate-400">{{ t('contact.company') }}</span>
                <span class="font-bold text-white">{{ t('brand.name') }}</span>
              </div>
              <div class="flex items-center justify-between text-xs md:text-sm border-t border-white/10 pt-3">
                <span class="text-slate-400">{{ t('contact.email') }}</span>
                <a :href="`mailto:${email}`" class="font-bold text-cyan-300 hover:text-cyan-200 hover:underline">
                  {{ email }}
                </a>
              </div>
            </div>
          </div>

          <div class="mt-8">
            <a
              :href="`mailto:${email}?subject=MightyLink%20Solution%20Inquiry`"
              class="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:opacity-95 active:scale-98"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              {{ t('contact.sendEmail') }}
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
