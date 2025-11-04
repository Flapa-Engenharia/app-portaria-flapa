// 🔥 SCRIPT PARA CRIAR USUÁRIOS DOS COLABORADORES EM MASSA
// Cole este arquivo em: src/scripts/criarUsuariosColaboradores.js

import { createClient } from '@supabase/supabase-js'

// ⚙️ CONFIGURAÇÕES
const SUPABASE_URL = 'https://biiauahstqfmqixtttgk.supabase.co' // 👈 COLE AQUI
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJpaWF1YWhzdHFmbXFpeHR0dGdrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzMTU2MiwiZXhwIjoyMDU4NTA3NTYyfQ.96ByERHKFXYmxD41rtydIN4Q9QLhb8VhXaeeplmQylA' // 👈 COLE AQUI (Service Role, NÃO anon key!)
const SENHA_PADRAO = 'Fiapa@2025' // 👈 SENHA PADRÃO PARA TODOS

// Criar cliente com Service Role (tem poderes admin)
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function criarUsuariosEmMassa() {
  console.log('🚀 Iniciando criação de usuários...')
  
  try {
    // 1. Buscar todos os colaboradores que têm email
    const { data: colaboradores, error: erroColaboradores } = await supabaseAdmin
      .from('colaboradores')
      .select('id, nome, email')
      .not('email', 'is', null)
      .neq('email', '')

    if (erroColaboradores) throw erroColaboradores

    console.log(`📋 Encontrados ${colaboradores.length} colaboradores com email`)

    let criados = 0
    let erros = 0
    let jaCriados = 0

    // 2. Para cada colaborador, criar usuário
    for (const colaborador of colaboradores) {
      try {
        // Verificar se já existe perfil
        const { data: perfilExistente } = await supabaseAdmin
          .from('perfis')
          .select('id')
          .eq('colaborador_id', colaborador.id)
          .single()

        if (perfilExistente) {
          console.log(`⏭️  ${colaborador.email} já tem usuário`)
          jaCriados++
          continue
        }

        // Criar usuário no Auth
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: colaborador.email,
          password: SENHA_PADRAO,
          email_confirm: true, // Confirma email automaticamente
          user_metadata: {
            nome: colaborador.nome
          }
        })

        if (authError) {
          // Se usuário já existe no auth, buscar o ID
          if (authError.message.includes('already registered')) {
            console.log(`⚠️  ${colaborador.email} já existe no Auth, vinculando...`)
            
            // Buscar usuário existente
            const { data: userData } = await supabaseAdmin.auth.admin.listUsers()
            const usuarioExistente = userData.users.find(u => u.email === colaborador.email)
            
            if (usuarioExistente) {
              // Criar perfil vinculado
              const { error: perfilError } = await supabaseAdmin
                .from('perfis')
                .insert({
                  user_id: usuarioExistente.id,
                  colaborador_id: colaborador.id,
                  tipo: 'colaborador'
                })

              if (perfilError) throw perfilError
              
              console.log(`✅ Perfil vinculado: ${colaborador.email}`)
              criados++
            }
          } else {
            throw authError
          }
        } else {
          // Criar perfil vinculado
          const { error: perfilError } = await supabaseAdmin
            .from('perfis')
            .insert({
              user_id: authData.user.id,
              colaborador_id: colaborador.id,
              tipo: 'colaborador'
            })

          if (perfilError) throw perfilError

          console.log(`✅ Criado: ${colaborador.email}`)
          criados++
        }

        // Delay para não sobrecarregar a API
        await new Promise(resolve => setTimeout(resolve, 100))

      } catch (erro) {
        console.error(`❌ Erro ao criar ${colaborador.email}:`, erro.message)
        erros++
      }
    }

    console.log('\n📊 RESUMO:')
    console.log(`✅ Criados: ${criados}`)
    console.log(`⏭️  Já existiam: ${jaCriados}`)
    console.log(`❌ Erros: ${erros}`)
    console.log(`\n🔑 Senha padrão: ${SENHA_PADRAO}`)
    console.log('\n🎉 Processo finalizado!')

  } catch (erro) {
    console.error('❌ Erro geral:', erro)
  }
}

// Executar
criarUsuariosEmMassa()