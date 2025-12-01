// sync-filtrado-final.js
import fetch from 'node-fetch'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://biiauahstqfmqixtttgk.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJpaWF1YWhzdHFmbXFpeHR0dGdrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzMTU2MiwiZXhwIjoyMDU4NTA3NTYyfQ.96ByERHKFXYmxD41rtydIN4Q9QLhb8VhXaeeplmQylA'
)

// 👇 APENAS O QUE VOCÊ QUER SINCRONIZAR
const CONFIG = {
  situacoes: ['ATIVO', 'AFASTADO'],
  empresas: ['FLAPA', 'CONCRELINE'],
  filiais: ['MATRIZ']
}

async function syncFiltrado() {
  console.log('🔄 Sincronizando apenas o que você quer...\n')
  
  try {
    // Buscar da API
    const response = await fetch('https://chamados.flapa.com.br:5481/apimv/cadfunc')
    const data = await response.json()

    console.log(`📊 Total na API: ${data.cadfunc.length}`)

    // FILTRAR
    const filtrados = data.cadfunc.filter(c => {
      const situacaoOk = CONFIG.situacoes.includes(c.SITUAÇÃO)
      const empresaOk = CONFIG.empresas.includes(c.EMPRESA)
      const filialOk = CONFIG.filiais.includes(c.FILIAL)
      return situacaoOk && empresaOk && filialOk
    })

    console.log(`✅ Filtrados: ${filtrados.length}`)
    console.log(`   Situações: ${CONFIG.situacoes.join(', ')}`)
    console.log(`   Empresas: ${CONFIG.empresas.join(', ')}`)
    console.log(`   Filial: ${CONFIG.filiais.join(', ')}\n`)

    // Contar situações
    const porSituacao = {}
    filtrados.forEach(c => {
      porSituacao[c.SITUAÇÃO] = (porSituacao[c.SITUAÇÃO] || 0) + 1
    })
    console.log('📊 Breakdown:', porSituacao, '\n')

    // Buscar apenas os que VOCÊ QUER do banco
    const { data: todosBanco } = await supabase
      .from('colaboradores')
      .select('id, nome, empresa, filial, situacao')
      .in('empresa', CONFIG.empresas)
      .in('filial', CONFIG.filiais)

    console.log(`💾 No banco (filtrado): ${todosBanco.length}\n`)

    const mapaBanco = new Map()
    todosBanco.forEach(c => {
      const chave = `${c.nome}|${c.empresa}|${c.filial}`
      mapaBanco.set(chave, c)
    })

    let novos = 0
    let atualizados = 0
    let ignorados = 0

    for (const colab of filtrados) {
      const chave = `${colab.NOME}|${colab.EMPRESA}|${colab.FILIAL}`
      const existente = mapaBanco.get(chave)

      const dadosColaborador = {
        tipo_vinculo: 'CLT',
        nome: colab.NOME,
        empresa: colab.EMPRESA,
        situacao: colab.SITUAÇÃO,
        departamento: colab.DEPARTAMENTO,
        funcao: colab.FUNÇÃO,
        filial: colab.FILIAL,
        atualizado_em: new Date().toISOString()
      }

      try {
        if (existente) {
          if (existente.situacao !== colab.SITUAÇÃO) {
            await supabase
              .from('colaboradores')
              .update(dadosColaborador)
              .eq('id', existente.id)
            
            atualizados++
            console.log(`✏️  ${colab.NOME} (${existente.situacao} → ${colab.SITUAÇÃO})`)
          } else {
            ignorados++
          }
        } else {
          await supabase
            .from('colaboradores')
            .insert({
              ...dadosColaborador,
              criado_em: new Date().toISOString()
            })
          
          novos++
          console.log(`✅ Novo: ${colab.NOME} (${colab.SITUAÇÃO})`)
        }
      } catch (err) {
        console.error(`❌ ${colab.NOME}:`, err.message)
      }
    }

    console.log('\n🎉 Concluído!')
    console.log(`✨ Novos: ${novos}`)
    console.log(`✏️  Atualizados: ${atualizados}`)
    console.log(`⏭️  Sem mudanças: ${ignorados}`)
    console.log(`\n📝 Nota: Os outros ${10339 - todosBanco.length} registros continuam no banco (não foram afetados)`)

  } catch (error) {
    console.error('❌ Erro:', error.message)
  }
}

syncFiltrado()