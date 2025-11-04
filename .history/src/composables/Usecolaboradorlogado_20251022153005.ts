import { ref, computed } from 'vue'
import { supabase } from '@/config/supabase'
import { useAuthStore } from '@/stores/auth'

export function useColaboradorLogado() {
  const authStore = useAuthStore()
  
  const colaborador = ref(null)
  const loading = ref(false)

  // ID do colaborador logado
  const colaboradorId = computed(() => {
    return authStore.perfil?.colaborador_id
  })

  // Buscar dados completos do colaborador
  const carregarColaborador = async () => {
    if (!colaboradorId.value) {
      console.error('Colaborador ID não encontrado')
      return null
    }

    loading.value = true
    try {
      const { data, error } = await supabase
        .from('colaboradores')
        .select('*')
        .eq('id', colaboradorId.value)
        .single()

      if (error) throw error
      colaborador.value = data
      return data
    } catch (error) {
      console.error('Erro ao carregar colaborador:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  // Buscar entregas do colaborador
  const carregarMinhasEntregas = async () => {
    if (!colaboradorId.value) return []

    try {
      const { data, error } = await supabase
        .from('entregas')
        .select('*')
        .eq('destinatario_id', colaboradorId.value)
        .order('data_recebimento', { ascending: false })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar entregas:', error)
      return []
    }
  }

  // Buscar visitantes do colaborador
  const carregarMeusVisitantes = async () => {
    if (!colaboradorId.value) return []

    try {
      const { data, error } = await supabase
        .from('visitantes')
        .select('*')
        .eq('responsavel_id', colaboradorId.value)
        .order('criado_em', { ascending: false })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar visitantes:', error)
      return []
    }
  }

  // Buscar veículos do colaborador
  const carregarMeusVeiculos = async () => {
    if (!colaboradorId.value) return []

    try {
      const { data, error } = await supabase
        .from('veiculos_colaboradores')
        .select('*')
        .eq('colaborador_id', colaboradorId.value)
        .order('criado_em', { ascending: false })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Erro ao carregar veículos:', error)
      return []
    }
  }

  // Buscar registros de portaria do colaborador
  const carregarMeusRegistros = async (limit = 10) => {
    if (!colaboradorId.value) return []

    try {
      const { data, error } = await supabase
        .from('registros_portaria')
        .select(`
          *,
          veiculo:veiculos_colaboradores(placa, modelo, tipo)
        `)
        .eq('colaborador_id', colaboradorId.value)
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
    colaboradorId,
    colaborador,
    loading,
    carregarColaborador,
    carregarMinhasEntregas,
    carregarMeusVisitantes,
    carregarMeusVeiculos,
    carregarMeusRegistros
  }
}