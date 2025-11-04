// 🔥 SCRIPT PARA CRIAR USUÁRIOS DOS COLABORADORES EM MASSA
// Gera email automático para quem não tem!
// Cole este arquivo em: src/scripts/criarUsuariosColaboradores.js

import { createClient } from '@supabase/supabase-js'

// ⚙️ CONFIGURAÇÕES
const SUPABASE_URL = 'https://biiauahstqfmqixtttgk.supabase.co' // 👈 COLE AQUI
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJpaWF1YWhzdHFmbXFpeHR0dGdrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzMTU2MiwiZXhwIjoyMDU4NTA3NTYyfQ.96ByERHKFXYmxD41rtydIN4Q9QLhb8VhXaeeplmQylA' // 👈 COLE AQUI (Service Role, NÃO anon key!)
const SENHA_PADRAO = 'Fiapa@2025' // 👈 SENHA PADRÃO PARA TODOS
const DOMINIO_EMAIL = '@fiapa.com.br' // 👈 DOMÍNIO PADRÃO

// Criar cliente com Service Role (tem poderes admin)
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// 🔧 Função para gerar email a partir do nome
function gerarEmail(nome, matricula = null) {
  if (!nome) {
    // Se não tem nome, usa matrícula
    return matricula ? `colaborador.${matricula}${DOMINIO_EMAIL}` : null
  }

  // Remove acentos e caracteres especiais
  let email = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-z0-9\s]/g, '') // Remove caracteres especiais
    .trim()
    .split(' ')
    .filter(palavra => palavra.length > 0) // Remove espaços extras

  // Pega primeiro e último nome
  if (email.length >= 2) {
    email = `${email[0]}.${email[email.length - 1]}`
  } else {
    email = email[0]
  }

  return `${email}${DOMINIO_EMAIL}`
}

// 🔧 Verificar se email já existe
async function emailExiste(email) {
  const { data } = await supabaseAdmin
    .from('colaboradores')
    .select('id')
    .eq('email', email)
    .maybeSingle()
  
  return !!data
}

// 🔧 Gerar email único (adiciona número se já existir)
async function gerarEmailUnico(nome, matricula) {
  let email = gerarEmail(nome, matricula)
  
  if (!email) return null

  let contador = 1
  let emailOriginal = email.replace(DOMINIO_EMAIL, '')
  
  while (await emailExiste(email)) {
    email = `${emailOriginal}${contador}${DOMINIO_EMAIL}`
    contador++
  }
  
  return email
}

async function criarUsuariosEmMassa() {
  console.log('🚀 Iniciando criação de usuários...')
  console.log(`📧 Domínio: ${DOMINIO_EMAIL}`)
  console.log(`🔑 Senha padrão: ${SENHA_PADRAO}\n`)
  
  try {
    // 1. Buscar TODOS os colaboradores
    const { data: colaboradores, error: erroColaboradores } = await supabaseAdmin
      .from('colaboradores')
      .select('id, nome, email, matricula')
      .order('nome')

    if (erroColaboradores) throw erroColaboradores

    console.log(`📋 Encontrados ${colaboradores.length} colaboradores\n`)

    let criados = 0
    let erros = 0
    let jaCriados = 0
    let emailsGerados = 0
    let emailsAtualizados = []

    // 2. Para cada colaborador, criar usuário
    for (const colaborador of colaboradores) {
      try {
        // Verificar se já existe perfil
        const { data: perfilExistente } = await supabaseAdmin
          .from('perfis')
          .select('id')
          .eq('colaborador_id', colaborador.id)
          .maybeSingle()

        if (perfilExistente) {
          console.log(`⏭️  ${colaborador.nome} - já tem usuário`)
          jaCriados++
          continue
        }

        // 🔥 Gerar email se não tiver
        let emailColaborador = colaborador.email

        if (!emailColaborador || emailColaborador.trim() === '') {
          emailColaborador = await gerarEmailUnico(colaborador.nome, colaborador.matricula)
          
          if (!emailColaborador) {
            console.log(`⚠️  ${colaborador.nome} - sem nome e sem matrícula, pulando...`)
            erros++
            continue
          }

          // Atualizar email no banco
          const { error: updateError } = await supabaseAdmin
            .from('colaboradores')
            .update({ email: emailColaborador })
            .eq('id', colaborador.id)

          if (updateError) {
            console.log(`⚠️  Erro ao atualizar email de ${colaborador.nome}`)
            continue
          }

          emailsAtualizados.push({
            nome: colaborador.nome,
            email: emailColaborador
          })

          console.log(`📧 Gerado email: ${colaborador.nome} → ${emailColaborador}`)
          emailsGerados++
        }

        // Criar usuário no Auth
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: emailColaborador,
          password: SENHA_PADRAO,
          email_confirm: true, // Confirma email automaticamente
          user_metadata: {
            nome: colaborador.nome,
            matricula: colaborador.matricula
          }
        })

        if (authError) {
          // Se usuário já existe no auth, buscar o ID
          if (authError.message.includes('already registered')) {
            console.log(`⚠️  ${emailColaborador} já existe no Auth, vinculando...`)
            
            // Buscar usuário existente
            const { data: userData } = await supabaseAdmin.auth.admin.listUsers()
            const usuarioExistente = userData.users.find(u => u.email === emailColaborador)
            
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
              
              console.log(`✅ Perfil vinculado: ${colaborador.nome} (${emailColaborador})`)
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

          console.log(`✅ Criado: ${colaborador.nome} (${emailColaborador})`)
          criados++
        }

        // Delay para não sobrecarregar a API
        await new Promise(resolve => setTimeout(resolve, 150))

      } catch (erro) {
        console.error(`❌ Erro ao criar ${colaborador.nome}:`, erro.message)
        erros++
      }
    }

    // RESUMO FINAL
    console.log('\n' + '='.repeat(60))
    console.log('📊 RESUMO FINAL:')
    console.log('='.repeat(60))
    console.log(`✅ Usuários criados: ${criados}`)
    console.log(`📧 Emails gerados: ${emailsGerados}`)
    console.log(`⏭️  Já existiam: ${jaCriados}`)
    console.log(`❌ Erros: ${erros}`)
    console.log(`\n🔑 Senha padrão para todos: ${SENHA_PADRAO}`)

    // Lista de emails gerados
    if (emailsAtualizados.length > 0) {
      console.log('\n' + '='.repeat(60))
      console.log('📧 EMAILS GERADOS AUTOMATICAMENTE:')
      console.log('='.repeat(60))
      emailsAtualizados.forEach(({ nome, email }) => {
        console.log(`   ${nome.padEnd(40)} → ${email}`)
      })
      console.log('\n💡 IMPORTANTE: Informe esses emails aos colaboradores!')
    }

    console.log('\n' + '='.repeat(60))
    console.log('🎉 Processo finalizado com sucesso!')
    console.log('='.repeat(60))

  } catch (erro) {
    console.error('\n❌ ERRO GERAL:', erro)
  }
}

// Executar
criarUsuariosEmMassa()
  .then(() => process.exit(0))
  .catch((erro) => {
    console.error('❌ ERRO:', erro)
    process.exit(1)
  })