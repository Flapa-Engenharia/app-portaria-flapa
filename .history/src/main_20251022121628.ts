import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './style.css'

// 🟦 Importações PrimeVue
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Toast from 'primevue/toast'

// 🧩 Estilos do PrimeVue e ícones
import 'primevue/resources/themes/lara-light-blue/theme.css'
import 'primevue/resources/primevue.min.css'
import 'primeicons/primeicons.css'

const app = createApp(App)
const pinia = createPinia()

// Ativa os módulos principais
app.use(pinia)
app.use(router)

// Ativa PrimeVue e ToastService
app.use(PrimeVue)
app.use(ToastService)

// Registra componente Toast global
app.component('Toast', Toast)

// Monta app
app.mount('#app')
