// composables/useColaboradorLogado.js
import { ref } from 'vue'
import { supabase } from '@/config/supabase'

export function useColaboradorLogado() {
  const colaborador = ref(null)
  const loading = ref(false)

  // ✅ Carregar dados do colaborador logado
  const carregarColaborador = async () => {
    loading.value = true
    try {
      // Pegar usuário logado
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError) throw userError
      if (!user) throw new Error('Usuário não autenticado')

      // Buscar perfil do usuário
      const { data: perfil, error: perfilError } = await supabase
        .from('perfis')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (perfilError) throw perfilError

      // Se for colaborador, buscar dados completos
      if (perfil.tipo === 'colaborador') {
        const { data: colaboradorData, error: colabError } = await supabase
          .from('colaboradores')
          .select('*')
          .eq('user_id', user.id)
          .single()

        if (colabError) {
          console.error('Erro ao buscar colaborador:', colabError)
          // Se não encontrar colaborador, usar dados do perfil
          colaborador.value = {
            id: perfil.id,
            nome: user.email,
            email: user.email,
            foto_url: null
          }
        } else {
          colaborador.value = colaboradorData
        }
      } else {
        // Admin ou Porteiro
        colaborador.value = {
          id: perfil.id,
          nome: user.email,
          email: user.email,
          foto_url: null
        }
      }

      return colaborador.value
    } catch (error) {
      console.error('Erro ao carregar colaborador:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // ✅ Carregar minhas entregas
  const carregarMinhasEntregas = async () => {
    try {
      if (!colaborador.value) {
        await carregarColaborador()
      }

      const { data, error } = await supabase
        .from('entregas')
        .select('*')
        .eq('colaborador_id', colaborador.value.id)
        .order('criado_em', { ascending: false })
        .limit(10)

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar entregas:', error)
      return []
    }
  }

  // ✅ Carregar meus visitantes
  const carregarMeusVisitantes = async () => {
    try {
      if (!colaborador.value) {
        await carregarColaborador()
      }

      const { data, error } = await supabase
        .from('visitantes')
        .select('*')
        .eq('colaborador_responsavel_id', colaborador.value.id)
        .order('criado_em', { ascending: false })
        .limit(10)

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar visitantes:', error)
      return []
    }
  }

  // ✅ Carregar meus veículos
  const carregarMeusVeiculos = async () => {
    try {
      if (!colaborador.value) {
        await carregarColaborador()
      }

      const { data, error } = await supabase
        .from('veiculos')
        .select('*')
        .eq('colaborador_id', colaborador.value.id)
        .order('criado_em', { ascending: false })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar veículos:', error)
      return []
    }
  }

  // ✅ Carregar meus registros de acesso
  const carregarMeusRegistros = async (limit = 5) => {
    try {
      if (!colaborador.value) {
        await carregarColaborador()
      }

      const { data, error } = await supabase
        .from('registros_acesso')
        .select(`
          *,
          veiculo:veiculos(placa, tipo, modelo)
        `)
        .eq('colaborador_id', colaborador.value.id)
        .order('entrada', { ascending: false })
        .limit(limit)

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar registros:', error)
      return []
    }
  }

  return {
    colaborador,
    loading,
    carregarColaborador,
    carregarMinhasEntregas,
    carregarMeusVisitantes,
    carregarMeusVeiculos,
    carregarMeusRegistros
  }
}