import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { initPreferences } from './composables/usePreferences'
import { initI18n } from './i18n'

initPreferences()
initI18n()

const app = createApp(App)

app.use(router)

app.mount('#app')
