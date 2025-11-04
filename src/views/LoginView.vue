<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-header">
        <div class="logo">
          <span class="logo-icon">🏢</span>
          <h1>Sistema de Portaria</h1>
        </div>
        <p class="subtitle">Faça login para continuar</p>
      </div>

      <div class="login-tabs">
        <button
          :class="['tab', { active: mode === 'login' }]"
          @click="mode = 'login'"
        >
          Entrar
        </button>
        <button
          :class="['tab', { active: mode === 'cadastro' }]"
          @click="mode = 'cadastro'"
        >
          Cadastrar
        </button>
      </div>

      <!-- Formulário de Login -->
      <form v-if="mode === 'login'" @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label>Email</label>
          <input
            v-model="loginForm.email"
            type="email"
            required
            placeholder="seu@email.com"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label>Senha</label>
          <input
            v-model="loginForm.password"
            type="password"
            required
            placeholder="••••••••"
            class="form-input"
          />
        </div>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Entrando...' : 'Entrar' }}
        </button>

        <button
          type="button"
          @click="mode = 'recuperar'"
          class="btn-link"
        >
          Esqueceu a senha?
        </button>
      </form>

      <!-- Formulário de Cadastro -->
      <form v-else-if="mode === 'cadastro'" @submit.prevent="handleCadastro" class="login-form">
        <div class="form-group">
          <label>Nome Completo</label>
          <input
            v-model="cadastroForm.nome"
            type="text"
            required
            placeholder="Seu nome"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label>Email</label>
          <input
            v-model="cadastroForm.email"
            type="email"
            required
            placeholder="seu@email.com"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label>Senha</label>
          <input
            v-model="cadastroForm.password"
            type="password"
            required
            placeholder="Mínimo 6 caracteres"
            minlength="6"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label>Confirmar Senha</label>
          <input
            v-model="cadastroForm.confirmPassword"
            type="password"
            required
            placeholder="Digite a senha novamente"
            class="form-input"
          />
        </div>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Cadastrando...' : 'Cadastrar' }}
        </button>
      </form>

      <!-- Formulário de Recuperação -->
      <form v-else @submit.prevent="handleRecuperar" class="login-form">
        <div class="form-group">
          <label>Email</label>
          <input
            v-model="recuperarForm.email"
            type="email"
            required
            placeholder="seu@email.com"
            class="form-input"
          />
        </div>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Enviando...' : 'Enviar Link de Recuperação' }}
        </button>

        <button
          type="button"
          @click="mode = 'login'"
          class="btn-link"
        >
          Voltar para o login
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const mode = ref('login')
const loading = ref(false)

const loginForm = ref({
  email: '',
  password: ''
})

const cadastroForm = ref({
  nome: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const recuperarForm = ref({
  email: ''
})

const handleLogin = async () => {
  loading.value = true

  try {
    const result = await authStore.login(
      loginForm.value.email,
      loginForm.value.password
    )

    if (result.success) {
      router.push('/dashboard')
    } else {
      alert('Erro no login: ' + result.error)
    }
  } catch (error) {
    alert('Erro ao fazer login')
  } finally {
    loading.value = false
  }
}

const handleCadastro = async () => {
  if (cadastroForm.value.password !== cadastroForm.value.confirmPassword) {
    alert('As senhas não coincidem!')
    return
  }

  loading.value = true

  try {
    const result = await authStore.signup(
      cadastroForm.value.email,
      cadastroForm.value.password,
      { nome: cadastroForm.value.nome }
    )

    if (result.success) {
      alert('Cadastro realizado! Verifique seu email para confirmar.')
      mode.value = 'login'
    } else {
      alert('Erro no cadastro: ' + result.error)
    }
  } catch (error) {
    alert('Erro ao cadastrar')
  } finally {
    loading.value = false
  }
}

const handleRecuperar = async () => {
  loading.value = true

  try {
    const result = await authStore.resetPassword(recuperarForm.value.email)

    if (result.success) {
      alert('Link de recuperação enviado para seu email!')
      mode.value = 'login'
    } else {
      alert('Erro ao enviar email: ' + result.error)
    }
  } catch (error) {
    alert('Erro ao recuperar senha')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-container {
  width: 100%;
  max-width: 450px;
  background: white;
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.logo-icon {
  font-size: 64px;
}

.logo h1 {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.subtitle {
  color: #7f8c8d;
  font-size: 16px;
  margin: 0;
}

.login-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 32px;
  background: #f5f5f5;
  padding: 4px;
  border-radius: 10px;
}

.tab {
  flex: 1;
  padding: 12px;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  color: #7f8c8d;
  cursor: pointer;
  transition: all 0.2s;
}

.tab.active {
  background: white;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.form-input {
  padding: 14px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 10px;
  font-size: 15px;
  transition: all 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
}

.btn-primary {
  padding: 14px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover:not(:disabled) {
  background: #5568d3;
  transform: translateY(-2px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-link {
  background: none;
  border: none;
  color: #667eea;
  font-size: 14px;
  cursor: pointer;
  padding: 8px;
  text-decoration: underline;
}

.btn-link:hover {
  color: #5568d3;
}

@media (max-width: 500px) {
  .login-container {
    padding: 30px 20px;
  }

  .logo-icon {
    font-size: 48px;
  }

  .logo h1 {
    font-size: 24px;
  }
}
</style>