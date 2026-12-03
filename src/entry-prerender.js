import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { i18n } from './i18n.js'

const ssrReveal = {
  getSSRProps() {
    return {}
  },
}

export async function render() {
  i18n.global.locale.value = 'ko'
  const app = createSSRApp(App)
  app.use(i18n)
  app.directive('reveal', ssrReveal)
  return await renderToString(app)
}
