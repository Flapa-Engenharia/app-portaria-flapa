import { ref, onMounted, onUnmounted } from 'vue'
import { supabase } from '@/config/supabase'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface UseRealtimeOptions {
  table: string
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*'
  onInsert?: (payload: any) => void
  onUpdate?: (payload: any) => void
  onDelete?: (payload: any) => void
  onChange?: (payload: any) => void
}

export function useRealtimeTable(options: UseRealtimeOptions) {
  const { table, event = '*', onInsert, onUpdate, onDelete, onChange } = options

  const isListening = ref(false)
  let channel: RealtimeChannel | null = null

  const startListening = () => {
    if (isListening.value) return

    // Compatível com @supabase/supabase-js v2.39+
    channel = supabase
      .channel(`${table}_realtime`)
      .on(
        'postgres_changes',
        {
          event,
          schema: 'public',
          table,
        },
        (payload) => {
          console.log(`🔄 [${table}] Mudança detectada:`, payload.eventType)

          if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new)
          else if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new)
          else if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old)

          if (onChange) onChange(payload)
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          isListening.value = true
          console.log(`✅ Escutando mudanças em tempo real na tabela: ${table}`)
        }
      })
  }

  const stopListening = () => {
    if (channel) {
      supabase.removeChannel(channel)
      channel = null
      isListening.value = false
      console.log(`🛑 Parou de escutar a tabela: ${table}`)
    }
  }

  onMounted(startListening)
  onUnmounted(stopListening)

  return { isListening, startListening, stopListening }
}
