// test-api-filtro.js
import fetch from 'node-fetch'

async function testarFiltros() {
  console.log('🔍 Testando filtros da API...\n')
  
  // Teste 1: Com parâmetro situacao
  try {
    const url1 = 'https://chamados.flapa.com.br:5481/apimv/cadfunc?situacao=ATIVO'
    console.log('Teste 1:', url1)
    const r1 = await fetch(url1)
    const d1 = await r1.json()
    console.log('✅ Funcionou! Total:', d1.cadfunc?.length)
  } catch (e) {
    console.log('❌ Não funcionou')
  }
  
  console.log('\n---\n')
  
  // Teste 2: Com parâmetro SITUAÇÃO (maiúsculo com til)
  try {
    const url2 = 'https://chamados.flapa.com.br:5481/apimv/cadfunc?SITUAÇÃO=ATIVO'
    console.log('Teste 2:', url2)
    const r2 = await fetch(url2)
    const d2 = await r2.json()
    console.log('✅ Funcionou! Total:', d2.cadfunc?.length)
  } catch (e) {
    console.log('❌ Não funcionou')
  }
  
  console.log('\n---\n')
  
  // Teste 3: POST com filtro no body
  try {
    const url3 = 'https://chamados.flapa.com.br:5481/apimv/cadfunc'
    console.log('Teste 3: POST com body')
    const r3 = await fetch(url3, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ situacao: 'ATIVO' })
    })
    const d3 = await r3.json()
    console.log('✅ Funcionou! Total:', d3.cadfunc?.length)
  } catch (e) {
    console.log('❌ Não funcionou')
  }
}

testarFiltros()