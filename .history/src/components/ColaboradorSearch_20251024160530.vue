<template>
  <div class="search-wrapper">
    <input
      type="text"
      v-model="search"
      @input="buscar"
      @focus="mostrarLista = true"
      @blur="ocultarListaComDelay"
      placeholder="Buscar colaborador..."
      class="input-search"
    />
    
    <ul v-if="mostrarLista && resultados.length > 0" class="lista-resultados">
      <li
        v-for="colaborador in resultados"
        :key="colaborador.id"
        @mousedown.prevent="selecionar(colaborador)"
        class="item-colaborador"
      >
        <img
          v-if="colaborador.foto_url"
          :src="colaborador.foto_url"
          class="foto-colaborador"
          alt="Foto"
        />
        <div>
          <strong>{{ colaborador.nome }}</strong>
          <small>{{ colaborador.departamento || 'Sem depto.' }}</small>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  colaboradores: Array,
  modelValue: Object
})

const emit = defineEmits(['update:modelValue'])

const search = ref('')
const resultados = ref([])
const mostrarLista = ref(false)

const buscar = () => {
  const termo = search.value.toLowerCase()
  resultados.value = props.colaboradores.filter(c =>
    c.nome?.toLowerCase().includes(termo)
  )
}

const selecionar = (colaborador) => {
  emit('update:modelValue', colaborador)
  search.value = colaborador.nome
  mostrarLista.value = false
}

const ocultarListaComDelay = () => {
  setTimeout(() => {
    mostrarLista.value = false
  }, 200)
}

watch(() => props.modelValue, (novoValor) => {
  if (novoValor) {
    search.value = novoValor.nome
  }
}, { immediate: true })
</script>

<style scoped>
.search-wrapper {
  position: relative;
}
.input-search {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 6px;
}
.lista-resultados {
  position: absolute;
  background: #fff;
  border: 1px solid #ccc;
  border-radius: 6px;
  z-index: 20;
  width: 100%;
  max-height: 200px;
  overflow-y: auto;
  margin-top: 4px;
  padding: 0;
  list-style: none;
}
.item-colaborador {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  cursor: pointer;
}
.item-colaborador:hover {
  background: #f0f0f0;
}
.foto-colaborador {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}
</style>
