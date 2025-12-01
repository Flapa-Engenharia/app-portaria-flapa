<template>
  <AppLayout>
    <div class="colaboradores-view">
      <div class="header">
        <h1>Gerenciar Colaboradores</h1>
        <button @click="showModalNovo = true" class="btn-primary">
          <span>➕</span>
          Novo Colaborador
        </button>
      </div>

      <!-- Filtros -->
      <div class="filters">
        <input
          v-model="searchTerm"
          type="text"
          placeholder="Buscar por nome, matrícula ou departamento..."
          class="search-input"
        />
        <select v-model="filtroSituacao" class="filter-select">
          <option value="">Todas as Situações</option>
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      <!-- Lista de Colaboradores -->
      <div v-if="loading" class="loading">Carregando...</div>

      <div v-else-if="colaboradoresFiltrados.length === 0" class="empty">
        Nenhum colaborador encontrado
      </div>

      <div v-else class="colaboradores-grid">
        <div
          v-for="colab in colaboradoresFiltrados"
          :key="colab.id"
          class="colaborador-card"
        >
          <div class="card-header">
            <div class="foto-container">
              <img
                v-if="colab.foto_url"
                :src="colab.foto_url"
                :alt="colab.nome"
                class="foto"
              />
              <div v-else class="foto-placeholder">
                {{ getInitials(colab.nome) }}
              </div>
            </div>
            <span :class="['badge', colab.situacao?.toLowerCase()]">
              {{ colab.situacao || 'Ativo' }}
            </span>
          </div>

          <div class="card-body">
            <h3>{{ colab.nome }}</h3>
            <div class="info-row">
              <span class="label">Matrícula:</span>
              <span>{{ colab.matricula || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Departamento:</span>
              <span>{{ colab.departamento || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Função:</span>
              <span>{{ colab.funcao || '-' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Vínculo:</span>
              <span>{{ colab.tipo_vinculo || 'CLT' }}</span>
            </div>
          </div>

          <div class="card-actions">
            <button @click="editarColaborador(colab)" class="btn-edit">
              ✏️ Editar
            </button>
            <button @click="atualizarFoto(colab)" class="btn-photo">
              📷 Foto
            </button>
          </div>
        </div>
      </div>

      <!-- Modal Novo/Editar Colaborador -->
      <div v-if="showModalNovo || showModalEditar" class="modal-overlay" @click.self="fecharModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2>{{ showModalEditar ? 'Editar' : 'Novo' }} Colaborador</h2>
            <button @click="fecharModal" class="close-btn">&times;</button>
          </div>

          <form @submit.prevent="salvarColaborador" class="modal-form">
            <div class="form-row">
              <div class="form-group">
                <label>Nome Completo *</label>
                <input
                  v-model="formData.nome"
                  type="text"
                  required
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Matrícula *</label>
                <input
                  v-model="formData.matricula"
                  type="text"
                  required
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Departamento</label>
                <input
                  v-model="formData.departamento"
                  type="text"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Função</label>
                <input
                  v-model="formData.funcao"
                  type="text"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Tipo de Vínculo</label>
                <select v-model="formData.tipo_vinculo" class="form-input">
                  <option value="CLT">CLT</option>
                  <option value="PJ">PJ</option>
                </select>
              </div>

              <div class="form-group">
                <label>Situação</label>
                <select v-model="formData.situacao" class="form-input">
                  <option value="Ativo">Ativo</option>
                  <option value="Inativo">Inativo</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Empresa</label>
                <input
                  v-model="formData.empresa"
                  type="text"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Filial</label>
                <input
                  v-model="formData.filial"
                  type="text"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Ramal</label>
                <input
                  v-model="formData.ramal"
                  type="text"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>Escritório</label>
                <input
                  v-model="formData.escritorio"
                  type="text"
                  class="form-input"
                />
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" @click="fecharModal" class="btn-secondary">
                Cancelar
              </button>
              <button type="submit" class="btn-primary" :disabled="salvando">
                {{ salvando ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Atualizar Foto -->
      <div v-if="showModalFoto" class="modal-overlay" @click.self="showModalFoto = false">
        <div class="modal-content modal-small">
          <div class="modal-header">
            <h2>Atualizar Foto</h2>
            <button @click="showModalFoto = false" class="close-btn">&times;</button>
          </div>

          <div class="foto-upload">
            <div class="foto-preview">
              <img
                v-if="previewFoto"
                :src="previewFoto"
                alt="Preview"
                class="preview-img"
              />
              <div v-else class="preview-placeholder">
                {{ getInitials(colaboradorSelecionado?.nome || '') }}
              </div>
            </div>

            <div class="upload-actions">
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                @change="handleFileSelect"
                style="display: none"
              />
              <button @click="$refs.fileInput.click()" class="btn-primary">
                Escolher Foto
              </button>
              <button
                v-if="previewFoto"
                @click="uploadFoto"
                class="btn-success"
                :disabled="uploading"
              >
                {{ uploading ? 'Enviando...' : 'Salvar Foto' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '@/config/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'

const colaboradores = ref([])
const loading = ref(true)
const salvando = ref(false)
const uploading = ref(false)

const searchTerm = ref('')
const filtroSituacao = ref('')

const showModalNovo = ref(false)
const showModalEditar = ref(false)
const showModalFoto = ref(false)

const colaboradorSelecionado = ref(null)
const previewFoto = ref(null)
const arquivoFoto = ref(null)
const fileInput = ref(null)

const formData = ref({
  nome: '',
  matricula: '',
  departamento: '',
  funcao: '',
  tipo_vinculo: 'CLT',
  situacao: 'Ativo',
  empresa: '',
  filial: '',
  ramal: '',
  escritorio: ''
})

const colaboradoresFiltrados = computed(() => {
  let result = [...colaboradores.value]

  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    result = result.filter(c =>
      c.nome?.toLowerCase().includes(term) ||
      c.matricula?.toLowerCase().includes(term) ||
      c.departamento?.toLowerCase().includes(term)
    )
  }

  if (filtroSituacao.value) {
    result = result.filter(c => c.situacao === filtroSituacao.value)
  }

  return result
})

const loadColaboradores = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .eq('filial', 'MATRIZ')
      .order('nome')

    if (error) throw error
    colaboradores.value = data || []
  } catch (error) {
    console.error('Erro ao carregar colaboradores:', error)
    alert('Erro ao carregar colaboradores')
  } finally {
    loading.value = false
  }
}

const salvarColaborador = async () => {
  salvando.value = true

  try {
    if (showModalEditar.value && colaboradorSelecionado.value) {
      // Atualizar
      const { error } = await supabase
        .from('colaboradores')
        .update(formData.value)
        .eq('id', colaboradorSelecionado.value.id)

      if (error) throw error
      alert('Colaborador atualizado com sucesso!')
    } else {
      // Inserir
      const { error } = await supabase
        .from('colaboradores')
        .insert([formData.value])

      if (error) throw error
      alert('Colaborador criado com sucesso!')
    }

    fecharModal()
    loadColaboradores()
  } catch (error) {
    console.error('Erro ao salvar:', error)
    alert('Erro ao salvar colaborador: ' + error.message)
  } finally {
    salvando.value = false
  }
}

const editarColaborador = (colab) => {
  colaboradorSelecionado.value = colab
  formData.value = { ...colab }
  showModalEditar.value = true
}

const atualizarFoto = (colab) => {
  colaboradorSelecionado.value = colab
  previewFoto.value = colab.foto_url
  showModalFoto.value = true
}

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    arquivoFoto.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      previewFoto.value = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const uploadFoto = async () => {
  if (!arquivoFoto.value || !colaboradorSelecionado.value) return

  uploading.value = true

  try {
    const fileExt = arquivoFoto.value.name.split('.').pop()
    const fileName = `${colaboradorSelecionado.value.id}.${fileExt}`

    // Upload para o Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('fotos_colaboradores')
      .upload(fileName, arquivoFoto.value, { upsert: true })

    if (uploadError) throw uploadError

    // 🔐 Gerar URL temporária válida por 1 ano
    const { data, error: signedUrlError } = await supabase.storage
      .from('fotos_colaboradores')
      .createSignedUrl(fileName, 60 * 60 * 24 * 365)

    if (signedUrlError) throw signedUrlError

    const publicUrl = data.signedUrl

    // Atualizar no banco de dados
    const { error: updateError } = await supabase
      .from('colaboradores')
      .update({ foto_url: publicUrl })
      .eq('id', colaboradorSelecionado.value.id)

    if (updateError) throw updateError

    alert('✅ Foto atualizada com sucesso!')
    showModalFoto.value = false
    loadColaboradores()
  } catch (error) {
    console.error('Erro ao fazer upload:', error)
    alert('Erro ao enviar foto: ' + error.message)
  } finally {
    uploading.value = false
  }
}


const fecharModal = () => {
  showModalNovo.value = false
  showModalEditar.value = false
  colaboradorSelecionado.value = null
  formData.value = {
    nome: '',
    matricula: '',
    departamento: '',
    funcao: '',
    tipo_vinculo: 'CLT',
    situacao: 'Ativo',
    empresa: '',
    filial: '',
    ramal: '',
    escritorio: ''
  }
}

const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

onMounted(() => {
  loadColaboradores()
})
</script>

<style scoped>
.colaboradores-view {
  max-width: 1400px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.header h1 {
  font-size: 28px;
  color: #2c3e50;
  margin: 0;
}

.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.search-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
}

.filter-select {
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  min-width: 200px;
}

.colaboradores-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
}

.colaborador-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.colaborador-card:hover {
  transform: translateY(-4px);
}

.card-header {
  background: linear-gradient(135deg, #002aff 0%, #01061cb7 100%);
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.foto-container {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid white;
}

.foto {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.foto-placeholder {
  width: 100%;
  height: 100%;
  background: white;
  color: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 600;
}

.badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.badge.ativo {
  background: #2ecc71;
  color: white;
}

.badge.inativo {
  background: #e74c3c;
  color: white;
}

.card-body {
  padding: 20px;
}

.card-body h3 {
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 16px 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #ecf0f1;
  font-size: 14px;
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  color: #7f8c8d;
  font-weight: 500;
}

.card-actions {
  padding: 16px;
  display: flex;
  gap: 8px;
  border-top: 1px solid #ecf0f1;
}

.btn-edit,
.btn-photo {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit {
  background: #3498db;
  color: white;
}

.btn-edit:hover {
  background: #2980b9;
}

.btn-photo {
  background: #9b59b6;
  color: white;
}

.btn-photo:hover {
  background: #8e44ad;
}

.btn-primary {
  padding: 12px 24px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-primary:hover:not(:disabled) {
  background: #5568d3;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  padding: 12px 24px;
  background: #ecf0f1;
  color: #2c3e50;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-success {
  padding: 12px 24px;
  background: #2ecc71;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.loading,
.empty {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  color: #7f8c8d;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 32px;
  width: 100%;
  max-width: 700px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-small {
  max-width: 500px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.modal-header h2 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 32px;
  cursor: pointer;
  color: #7f8c8d;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.form-input {
  padding: 12px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.foto-upload {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
}

.foto-preview {
  width: 200px;
  height: 200px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #ecf0f1;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-placeholder {
  width: 100%;
  height: 100%;
  background: #ecf0f1;
  color: #7f8c8d;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 72px;
  font-weight: 600;
}

.upload-actions {
  display: flex;
  gap: 12px;
}

@media (max-width: 768px) {
  .filters {
    flex-direction: column;
  }

  .colaboradores-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>