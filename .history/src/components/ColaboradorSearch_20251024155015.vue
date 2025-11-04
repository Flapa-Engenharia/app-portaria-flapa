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
