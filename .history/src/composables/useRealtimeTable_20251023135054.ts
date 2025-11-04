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
  
  let channel: RealtimeChannel | null = null
  const isListening = ref(false)

  const startListening = () => {
    if (isListening.value) return

    channel = supabase
      .channel(`${table}_realtime`)
      .onPostgresChanges(
        {
          event,
          schema: 'public',
          table
        },
        (payload) => {
          console.log(`🔄 [${table}] Mudança detectada:`, payload.eventType)

          if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new)
          else if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new)
