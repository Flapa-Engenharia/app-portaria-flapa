cp /mnt/user-data/outputs/colaboradores-store.js /mnt/user-data/outputs/stores-auth.js 2>/dev/null; cat > /mnt/user-data/outputs/stores-auth.js << 'ENDFILE'
import { defineStore } from 'pinia'
import { supabase } from '@/config/supabase'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    perfil: null,
    loading: false,
    initialized: false
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    isAdmin: (state) => state.perfil?.tipo === 'admin',
    isPorteiro: (state) => state.perfil?.tipo === 'porteiro',
    userName: (state) => state.user?.email?.split('@')[0] || 'Usuário'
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

        supabase.auth.onAuthStateChange(async (event, session) => {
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
        this.perfil = data
      } catch (error) {
        console.error('Erro ao carregar perfil:', error)
      }
    },

    async login(email, password) {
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
      } catch (error) {
        console.error('Erro no login:', error)
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    async signup(email, password, dados) {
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
      } catch (error) {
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
      } catch (error) {
        console.error('Erro no logout:', error)
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    async resetPassword(email) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`
        })

        if (error) throw error
        return { success: true }
      } catch (error) {
        console.error('Erro ao redefinir senha:', error)
        return { success: false, error: error.message }
      }
    }
  }
})
ENDFILE
echo "auth.js criado!"