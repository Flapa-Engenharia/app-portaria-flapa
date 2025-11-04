// stores/auth.js
import { defineStore } from 'pinia'
import { supabase } from '@/config/supabase'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    userName: '',
    userRole: '',
    empresa: '', // 🆕 Empresa selecionada
    loading: false
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    isAdmin: (state) => state.userRole === 'admin',
    isPorteiro: (state) => state.userRole === 'porteiro',
    isColaborador: (state) => state.userRole === 'colaborador',
    
    // 🆕 Getters de empresa
    empresaAtual: (state) => state.empresa,
    logoEmpresa: (state) => {
      if (state.empresa === 'FLAPA') {
        return 'https://flapa.com.br/wp-content/uploads/2022/07/logo-flapa-positiva@2x.png'
      }
      if (state.empresa === 'CONCRELINE') {
        return 'https://concreline.com.br/wp-content/uploads/2023/02/Concreline-Padrao-PNG.png'
      }
      return null
    },
    corEmpresa: (state) => {
      if (state.empresa === 'FLAPA') return '#1a237e'
      if (state.empresa === 'CONCRELINE') return '#1b5e20'
      return '#2c3e50'
    }
  },

  actions: {
    async login(email, password) {
      this.loading = true
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        this.user = data.user
        await this.loadUserProfile()

        // Carregar empresa do localStorage se existir
        const empresaSalva = localStorage.getItem('empresa_selecionada')
        if (empresaSalva) {
          this.empresa = empresaSalva
        }
      } catch (error) {
        console.error('Erro no login:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    async loadUserProfile() {
      if (!this.user) return

      try {
        const { data, error } = await supabase
          .from('perfis')
          .select(`
            *,
            colaborador:colaboradores(nome)
          `)
          .eq('user_id', this.user.id)
          .single()

        if (error) throw error

        if (data) {
          this.userRole = data.tipo
          this.userName = data.colaborador?.nome || this.user.email
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error)
      }
    },

    async checkAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session?.user) {
          this.user = session.user
          await this.loadUserProfile()

          // Carregar empresa do localStorage
          const empresaSalva = localStorage.getItem('empresa_selecionada')
          if (empresaSalva) {
            this.empresa = empresaSalva
          }
        } else {
          this.user = null
          this.userName = ''
          this.userRole = ''
          this.empresa = ''
        }
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error)
      }
    },

    async logout() {
      try {
        await supabase.auth.signOut()
        this.user = null
        this.userName = ''
        this.userRole = ''
        this.empresa = ''
        localStorage.removeItem('empresa_selecionada')
      } catch (error) {
        console.error('Erro ao fazer logout:', error)
        throw error
      }
    },

    // 🆕 Método para definir empresa
    setEmpresa(empresa) {
      this.empresa = empresa
      localStorage.setItem('empresa_selecionada', empresa)
    }
  }
})