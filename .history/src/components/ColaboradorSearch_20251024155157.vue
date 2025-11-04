<template>
  <div class="colaborador-search">
    <input
      type="text"
      v-model="search"
      @input="onInput"
      placeholder="Buscar colaborador..."
      class="input-search"
    />

    <ul v-if="showList && resultados.length" class="search-results">
      <li
        v-for="colab in resultados"
        :key="colab.id"
        @click="selecionar(colab)"
        class="result-item"
      >
        <div class="avatar">
          <img
            v-if="colab.foto_url"
            :src="colab.foto_url"
            class="avatar-img"
          />
          <span v-else class="avatar-placeholder">
            {{ getInitials(colab.nome) }}
          </span>
        </div>
        <div class="info">
          <strong>{{ colab.nome }}</strong>
          <small>{{ colab.departamento }}</small>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { supabase } from '@/config/supabase'

const props = defineProps({
  modelValue: String
})

const emit = defineEmits(['update:modelValue', 'select'])

const search = ref('')
const resultados = ref([])
const showList = ref(false)

watch(() => props.modelValue, (val) => {
  search.value = val || ''
})

const onInput = async () => {
  showList.value = true

  if (!search.value || search.value.length < 2) {
    resultados.value = []
    return
  }

  const { data, error } = await supabase
    .from('colaboradores')
    .select('*')
    .ilike('nome', `%${search.value}%`)
    .order('nome')

  if (!error) {
    resultados.value = data
  }
}

const selecionar = (colab) => {
  emit('update:modelValue', colab.id)
  emit('select', colab)
  search.value = colab.nome
  showList.value = false
}

const getInitials = (nome) => {
  if (!nome) return '?'
  const parts = nome.trim().split(' ')
  return parts.length > 1
    ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    : parts[0].charAt(0)
}
</script>

<style scoped>
.colaborador-search {
  position: relative;
}

.input-search {
  width: 100%;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ccc;
}

.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  background: white;
  border: 1px solid #ddd;
  z-index: 10;
  max-height: 250px;
  overflow-y: auto;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.result-item {
  display: flex;
  gap: 10px;
  padding: 8px;
  cursor: pointer;
  border-bottom: 1px solid #eee;
}

.result-item:hover {
  background: #f5f5f5;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #bbb;
  width: 100%;
  height: 100%;
  font-weight: bold;
  color: white;
}

.info {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
</style>
