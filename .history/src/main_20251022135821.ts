import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './style.css'

// ✅ Importações do PrimeVue
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'

// ✅ Importar os estilos do PrimeVue (essencial para funcionar corretamente)
import 'primevue/resources/themes/lara-light-indigo/theme.css'
import 'primevue/resources/primevue.min.css'
import 'primeicons/primeicons.css'

// Criação da instância
const app = createApp(App)
const pinia = createPinia()

// Registrar bibliotecas globais
app.use(pinia)
app.use(router)
app.use(PrimeVue)
app.use(ToastService)

// Montar app
app.mount('#app')
