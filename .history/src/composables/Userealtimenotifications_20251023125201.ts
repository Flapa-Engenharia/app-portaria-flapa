import { ref, onMounted, onUnmounted } from 'vue'
import { supabase } from '@/config/supabase'
import type { RealtimeChannel } from '@supabase/supabase-js'

export function useRealtimeNotifications() {
  const notifications = ref<any[]>([])
  const hasNewNotification = ref(false)
  let channel: RealtimeChannel | null = null

  // 🔔 Inicia escuta em tempo real
  const startListening = (tables: string[]) => {
    tables.forEach(tableName => {
      channel = supabase
        .channel(`${tableName}_changes`)
        .on(
          'postgres_changes',
          {
            event: '*', // INSERT, UPDATE, DELETE
            schema: 'public',
            table: tableName
          },
          (payload) => {
            console.log('🔔 Nova notificação:', payload)
            
            // Adiciona notificação
            notifications.value.unshift({
              id: Date.now(),
              type: payload.eventType,
              table: tableName,
              data: payload.new || payload.old,
              timestamp: new Date()
            })

            // Marca como tendo nova notificação
            hasNewNotification.value = true

            // Toca um som (opcional)
            playNotificationSound()

            // Remove após 5 segundos
            setTimeout(() => {
              hasNewNotification.value = false
            }, 5000)
          }
        )
        .subscribe()
    })
  }

  // 🔊 Toca som de notificação
  const playNotificationSound = () => {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZRQ0PVqzn77BdGAg+ltryxHYpBSuAze/glUQMF2i56+aXSw0NTKXh8bllHAY2jdXzxHkpBSh+zPDejEELElux6OyrWBgIOZPY88p5KwUogM3v45dHDBhou+vmnUsPDU+o5fCuYRsFN47W88h7KwUmfczx4JFDDBZatejqrF0aB0CS2fPJei0FJ4DN7+OYSQwXaLvr6KVRD0tLpuLytmEcBjiP1vPIei0FJn7M8eGURQ0WXLjp66teFghAkdny';
    audio.play().catch(e => console.log('Erro ao tocar som:', e))
  }

  // 🛑 Para de escutar
  const stopListening = () => {
    if (channel) {
      supabase.removeChannel(channel)
      channel = null
    }
  }

  // 🗑️ Limpa notificações
  const clearNotifications = () => {
    notifications.value = []
    hasNewNotification.value = false
  }

  onUnmounted(() => {
    stopListening()
  })

  return {
    notifications,
    hasNewNotification,
    startListening,
    stopListening,
    clearNotifications
  }
}