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
