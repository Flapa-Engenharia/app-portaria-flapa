<template>
  <div class="login-view">
    <div class="login-container">
      <!-- Seletor de Empresa -->
      <div v-if="!empresaSelecionada" class="empresa-selector">
        <h1>🏢 Bem-vindo ao Sistema de Portaria</h1>
        <p class="subtitle">Selecione sua empresa para continuar</p>

        <div class="empresas-grid">
          <!-- FLAPA -->
          <div class="empresa-card" @click="selecionarEmpresa('FLAPA')">
            <div class="empresa-logo">
              <img
                src="https://flapa.com.br/wp-content/uploads/2022/07/logo-flapa-positiva@2x.png"
                alt="FLAPA"
              />
            </div>
            <h3>FLAPA</h3>
            <p>Clique para acessar</p>
          </div>

          <!-- CONCRELINE -->
          <div class="empresa-card" @click="selecionarEmpresa('CONCRELINE')">
            <div class="empresa-logo">
              <img
                src="https://concreline.com.br/wp-content/uploads/2023/02/Concreline-Padrao-PNG.png"
                alt="CONCRELINE"
              />
            </div>
            <h3>CONCRELINE</h3>
            <p>Clique para acessar</p>
          </div>
        </div>

        <button @click="empresaSelecionada = 'FLAPA'" class="btn-voltar">
          ← Voltar para seleção
        </button>
      </div>

      <!-- Login Form -->
      <div v-else class="login-card">
        <!-- Logo da Empresa Selecionada -->
        <div class="login-header">
          <img
            v-if="empresaSelecionada === 'FLAPA'"
            src="https://flapa.com.br/wp-content/uploads/2022/07/logo-flapa-positiva@2x.png"
            alt="FLAPA"
            class="empresa-logo-login"
          />
          <img
            v-else
            src="https://concreline.com.br/wp-content/uploads/2023/02/Concreline-Padrao-PNG.png"
            alt="CONCRELINE"
            class="empresa-logo-login"
          />
          <h1>Portal de Portaria</h1>
          <p>{{ empresaSelecionada }}</p>
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label>📧 E-mail</label>
            <input
              v-model="email"
              type="email"
              placeholder="seu@email.com"
              required
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label>🔒 Senha</label>
            <input
              v-model="password"
              type="password"
              placeholder="••••••••"
              required
              class="form-input"
            />
          </div>

          <button type="submit" class="btn-login" :disabled="loading">
            {{ loading ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>

        <button @click="voltarSelecao" class="btn-trocar-empresa">
          ← Trocar Empresa
        </button>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const empresaSelecionada = ref(null)
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const selecionarEmpresa = (empresa) => {
  empresaSelecionada.value = empresa
  // Salvar empresa no localStorage
  localStorage.setItem('empresa_selecionada', empresa)
}

const voltarSelecao = () => {
  empresaSelecionada.value = null
  email.value = ''
  password.value = ''
  error.value = ''
}

const handleLogin = async () => {
  loading.value = true
  error.value = ''

  try {
    await authStore.login(email.value, password.value)
    
    // Salvar empresa no store
    authStore.setEmpresa(empresaSelecionada.value)
    
    // Redirecionar baseado no tipo de usuário
    const role = authStore.userRole
    
    if (role === 'admin' || role === 'porteiro') {
      router.push('/dashboard')
    } else {
      router.push('/meu-dashboard')
    }
  } catch (err) {
    error.value = err.message || 'Erro ao fazer login'
  } finally {
    loading.value = false
  }
}

// Verificar se já tem empresa salva
const empresaSalva = localStorage.getItem('empresa_selecionada')
if (empresaSalva) {
  empresaSelecionada.value = empresaSalva
}
</script>

<style scoped>
.login-view {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-container {
  width: 100%;
  max-width: 900px;
}

/* Seletor de Empresa */
.empresa-selector {
  background: white;
  border-radius: 20px;
  padding: 48px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.empresa-selector h1 {
  font-size: 32px;
  color: #2c3e50;
  margin: 0 0 12px 0;
}

.subtitle {
  font-size: 18px;
  color: #7f8c8d;
  margin: 0 0 48px 0;
}

.empresas-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 32px;
  margin-bottom: 32px;
}

.empresa-card {
  background: white;
  border: 3px solid #ecf0f1;
  border-radius: 16px;
  padding: 32px;
  cursor: pointer;
  transition: all 0.3s;
}

.empresa-card:hover {
  border-color: #667eea;
  transform: translateY(-8px);
  box-shadow: 0 12px 40px rgba(102, 126, 234, 0.3);
}

.empresa-logo {
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
}

.empresa-logo img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.empresa-card h3 {
  font-size: 24px;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.empresa-card p {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

/* Login Card */
.login-card {
  background: white;
  border-radius: 20px;
  padding: 48px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.empresa-logo-login {
  max-width: 200px;
  max-height: 80px;
  margin-bottom: 24px;
  object-fit: contain;
}

.login-header h1 {
  font-size: 32px;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.login-header p {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0;
  font-weight: 600;
}

.login-form {
  margin-bottom: 24px;
}

.form-group {
  margin-bottom: 24px;
}

.form-group label {
  display: block;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 8px;
  font-size: 15px;
}

.form-input {
  width: 100%;
  padding: 16px;
  border: 2px solid #ecf0f1;
  border-radius: 12px;
  font-size: 16px;
  transition: all 0.3s;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.btn-login {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-login:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
}

.btn-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-trocar-empresa {
  width: 100%;
  padding: 12px;
  background: transparent;
  color: #667eea;
  border: 2px solid #667eea;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-trocar-empresa:hover {
  background: #667eea;
  color: white;
}

.error-message {
  margin-top: 20px;
  padding: 16px;
  background: #fee;
  color: #c62828;
  border-radius: 12px;
  text-align: center;
  font-weight: 500;
}

@media (max-width: 768px) {
  .empresa-selector,
  .login-card {
    padding: 32px 24px;
  }

  .empresas-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .empresa-logo {
    height: 80px;
  }

  .empresa-selector h1 {
    font-size: 24px;
  }

  .login-header h1 {
    font-size: 24px;
  }
}
</style>