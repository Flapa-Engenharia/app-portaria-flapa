<template>
  <button 
    v-if="showInstallButton" 
    @click="installPWA" 
    class="install-button"
    title="Instalar aplicativo na tela inicial"
  >
    <span class="icon">📱</span>
    <span class="text">Instalar App</span>
  </button>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from 'vue-toastification'

const toast = useToast()
const showInstallButton = ref(false)
let deferredPrompt = null

onMounted(() => {
  // Detectar quando o app pode ser instalado
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e
    showInstallButton.value = true
    console.log('✅ PWA pode ser instalado!')
  })

  // Detectar quando o app foi instalado
  window.addEventListener('appinstalled', () => {
    showInstallButton.value = false
    toast.success('✅ App instalado com sucesso!')
    deferredPrompt = null
    console.log('✅ PWA instalado!')
  })
})

const installPWA = async () => {
  if (!deferredPrompt) {
    toast.warning('App já está instalado ou não pode ser instalado neste navegador')
    return
  }

  deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  
  if (outcome === 'accepted') {
    toast.success('✅ Instalação iniciada!')
    console.log('✅ Usuário aceitou instalar o PWA')
  } else {
    toast.info('Instalação cancelada')
    console.log('❌ Usuário recusou instalar o PWA')
  }
  
  deferredPrompt = null
  showInstallButton.value = false
}
</script>

<style scoped>
.install-button {
  position: fixed;
  bottom: 24px;
  right: 24px;
  padding: 14px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 50px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
  z-index: 9999;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 10px;
  animation: pulse 2s infinite;
}

.install-button:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 30px rgba(102, 126, 234, 0.6);
}

.install-button:active {
  transform: translateY(-1px);
}

.icon {
  font-size: 20px;
  line-height: 1;
}

.text {
  font-size: 15px;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
  }
  50% {
    box-shadow: 0 4px 30px rgba(102, 126, 234, 0.7);
  }
}

@media (max-width: 768px) {
  .install-button {
    bottom: 20px;
    right: 20px;
    padding: 12px 20px;
    font-size: 14px;
  }
  
  .icon {
    font-size: 18px;
  }
  
  .text {
    font-size: 14px;
  }
}
</style>