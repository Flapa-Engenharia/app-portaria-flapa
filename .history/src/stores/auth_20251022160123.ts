import { defineStore } from 'pinia'
import { supabase } from '@/config/supabase'
import type { User, Session } from '@supabase/supabase-js'

interface Perfil {
  id: string
  user_id: string
  tipo: 'admin' | 'porteiro' | 'colaborador'
  colaborador_id?: string
  colaborador?: any
}

interface AuthState {
  user: User | null
  perfil: Perfil | null
  loading: boolean
  initialized: boolean
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    perfil: null,
    loading: false,
    initialized: false
  }),

  getters: {
    isAuthenticated: (state): boolean => !!state.user,
    isAdmin: (state): boolean => state.perfil?.tipo === 'admin',
    isPorteiro: (state): boolean => state.perfil?.tipo === 'porteiro',
    userName: (state): string => state.user?.email?.split('@')[0] || 'Usuário',
    userRole: (state): string => state.perfil?.tipo || 'colaborador' // 👈 ADICIONADO!
  },

  actions: {
    async initialize() {
      this.loading = true
      
      try {
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session) {
          this.user = session.user
          await this.loadPerfil()
        }

        supabase.auth.onAuthStateChange(async (_event, session) => {
          if (session) {
            this.user = session.user
            await this.loadPerfil()
          } else {
            this.user = null
            this.perfil = null
          }
        })
      } catch (error) {
        console.error('Erro ao inicializar auth:', error)
      } finally {
        this.loading = false
        this.initialized = true
      }
    },

    async loadPerfil() {
      if (!this.user) return

      try {
        const { data, error } = await supabase
          .from('perfis')
          .select('*, colaborador:colaboradores(*)')
          .eq('user_id', this.user.id)
          .single()

        if (error) throw error
        this.perfil = data as Perfil
        
        // 👇 LOG PARA DEBUG - REMOVA DEPOIS
        console.log('🔐 Perfil carregado:', {
          email: this.user.email,
          tipo: data.tipo,
          colaborador_id: data.colaborador_id
        })
      } catch (error) {
        console.error('Erro ao carregar perfil:', error)
      }
    },

    async login(email: string, password: string) {
      this.loading = true
      
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        this.user = data.user
        await this.loadPerfil()
        
        return { success: true }
      } catch (error: any) {
        console.error('Erro no login:', error)
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    async signup(email: string, password: string, dados: { nome: string }) {
      this.loading = true
      
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              nome: dados.nome
            }
          }
        })

        if (error) throw error
        return { success: true, data }
      } catch (error: any) {
        console.error('Erro no cadastro:', error)
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    async logout() {
      this.loading = true
      
      try {
        const { error } = await supabase.auth.signOut()
        if (error) throw error

        this.user = null
        this.perfil = null
        
        return { success: true }
      } catch (error: any) {
        console.error('Erro no logout:', error)
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    async resetPassword(email: string) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`
        })

        if (error) throw error
        return { success: true }
      } catch (error: any) {
        console.error('Erro ao redefinir senha:', error)
        return { success: false, error: error.message }
      }
    }
  }
})