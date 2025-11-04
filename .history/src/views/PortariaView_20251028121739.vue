<!-- ============================================ -->
<!-- PARTE 1: TEMPLATE                          -->
<!-- ============================================ -->

<template>
  <AppLayout>
    <div class="portaria-view">
      <!-- Header com botão de Exportar -->
      <div class="header">
        <h1>Controle de Portaria</h1>
        <div class="header-buttons">
          <button @click="showModalRelatorio = true" class="btn-export">
            📊 Exportar
          </button>
          <button @click="abrirModalRegistro" class="btn-primary">
            ↓ Registrar Entrada
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats">
        <div class="stat-card presentes">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>{{ pessoasPresentes }}</h3>
            <p>Pessoas Presentes</p>
          </div>
        </div>
        <div class="stat-card registros">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>{{ totalRegistrosHoje }}</h3>
            <p>Registros Hoje</p>
          </div>
        </div>
      </div>

      <!-- Filtros e Tabs -->
      <div class="controls">
        <div class="tabs">
          <button
            :class="['tab', { active: abaAtiva === 'presentes' }]"
            @click="abaAtiva = 'presentes'"
          >
            🟢 Presentes ({{ registrosAbertos.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'hoje' }]"
            @click="abaAtiva = 'hoje'"
          >
            📅 Hoje ({{ registros.length }})
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'todos' }]"
            @click="abaAtiva = 'todos'; carregarTodos()"
          >
            📋 Todos
          </button>
          <button
            :class="['tab', { active: abaAtiva === 'almoco' }]"
            @click="abaAtiva = 'almoco'"
          >
            🍽️ Almoço
          </button>
        </div>

        <div class="filters">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar colaborador..."
            class="search-input"
          />
          <select v-model="filterPortaria" class="filter-select">
            <option value="">Todas as portarias</option>
            <option value="Administrativo">Administrativo</option>
            <option value="Manutenção">Manutenção</option>
          </select>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Carregando registros...</div>

      <!-- Tabela de Registros -->
      <div v-else class="table-container">
        <table class="registros-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Colaborador</th>
              <th>Veículo</th>
              <th>Portaria</th>
              <th>Entrada</th>
              <th>Saída</th>
              <th>Tempo</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in registrosFiltrados" :key="registro.id">
              <td>
                <span :class="['status-badge', registro.saida ? 'saiu' : 'presente']">
                  {{ registro.saida ? '🔴 Saiu' : '🟢 Presente' }}
                </span>
              </td>
              <td>
                <div class="colaborador-cell">
                  <div class="avatar-large">
                    <template v-if="registro.colaborador?.foto_url">
                      <img
                        :src="registro.colaborador.foto_url"
                        alt="Foto do colaborador"
                        class="avatar-img"
                      />
                    </template>
                    <template v-else>
                      {{ getInitials(registro.colaborador?.nome) }}
                    </template>
                  </div>
                  
                  <div class="colaborador-info">
                    <strong>{{ registro.colaborador?.nome || 'N/A' }}</strong>
                    <small>{{ registro.colaborador?.departamento || '-' }}</small>
                  </div>
                </div>
              </td>
              <td>
                <div v-if="registro.veiculo" class="veiculo-cell">
                  {{ getVeiculoIcon(registro.veiculo?.tipo) }}
                  <span>{{ registro.veiculo?.placa || '-' }}</span>
                </div>
                <span v-else class="text-muted">-</span>
              </td>
              <td>
                <span :class="['badge-portaria', registro.portaria?.toLowerCase()]">
                  {{ registro.portaria || '-' }}
                </span>
              </td>
              <td>
                <div class="datetime-cell">
                  <strong>{{ formatDate(registro.entrada) }}</strong>
                  <small>{{ formatTime(registro.entrada) }}</small>
                </div>
              </td>
              <td>
                <template v-if="registro.saida">
                  <div class="datetime-cell">
                    <strong>{{ formatDate(registro.saida) }}</strong>
                    <small>{{ formatTime(registro.saida) }}</small>
                  </div>
                </template>

                <template v-else-if="registro.saida_almoco || registro.retorno_almoco">
                  <div class="datetime-cell">
                    <div v-if="registro.saida_almoco" class="almoco-saida">
                      ⬆️ Saída: {{ formatTime(registro.saida_almoco) }}
                    </div>
                    <div v-if="registro.retorno_almoco" class="almoco-retorno">
                      ⬇️ Retorno: {{ formatTime(registro.retorno_almoco) }}
                    </div>
                  </div>
                </template>

                <template v-else>
                  <span class="text-present">Presente</span>
                </template>
              </td>
              <td>
                <strong>{{ calcularTempo(registro.entrada, registro.saida) }}</strong>
              </td>
              <td>
                <div class="action-buttons">
                  <button
                    v-if="!registro.saida_almoco && !registro.saida"
                    @click="registrarSaidaAlmoco(registro.id)"
                    class="btn-action almoco"
                    title="Registrar saída para almoço"
                  >
                    🍽️ Almoço
                  </button>

                  <button
                    v-if="registro.saida_almoco && !registro.retorno_almoco && !registro.saida"
                    @click="registrarRetornoAlmoco(registro.id)"
                    class="btn-action retorno"
                    title="Registrar retorno do almoço"
                  >
                    ↩️ Retorno
                  </button>

                  <button
                    v-if="!registro.saida"
                    @click="registrarSaida(registro.id)"
                    class="btn-action saida"
                    title="Registrar saída final"
                  >
                    ↑ Saída Final
                  </button>

                  <button
                    @click="verDetalhes(registro)"
                    class="btn-action detalhes"
                    title="Ver detalhes"
                  >
                    👁️
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="registrosFiltrados.length === 0" class="empty-table">
          Nenhum registro encontrado
        </div>
      </div>

      <!-- Modal Registrar Entrada -->
      <div v-if="showModalRegistro" class="modal-overlay" @click="closeModalRegistro">
        <div class="modal-content modal-with-photo" @click.stop>
          <div class="modal-header">
            <h2>Registrar Entrada</h2>
            <button @click="closeModalRegistro" class="btn-close">×</button>
          </div>

          <form @submit.prevent="salvarRegistro" class="modal-form">
            
            <div v-if="colaboradorSelecionado" class="colaborador-preview">
              <div class="foto-container">
                <template v-if="colaboradorSelecionado.foto_url">
                  <img
                    :src="colaboradorSelecionado.foto_url"
                    alt="Foto do colaborador"
                    class="foto-colaborador"
                  />
                </template>
                <template v-else>
                  <div class="foto-placeholder">
                    {{ getInitials(colaboradorSelecionado.nome) }}
                  </div>
                </template>
              </div>
              <div class="colaborador-details">
                <h3>{{ colaboradorSelecionado.nome }}</h3>
                <div class="info-row">
                  <span class="info-label">📋 Departamento:</span>
                  <span class="info-text">{{ colaboradorSelecionado.departamento || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">🏢 Empresa:</span>
                  <span class="info-text">{{ colaboradorSelecionado.empresa || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">📍 Filial:</span>
                  <span class="info-text">{{ colaboradorSelecionado.filial || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">🔢 Matrícula:</span>
                  <span class="info-text">{{ colaboradorSelecionado.matricula || '-' }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">✅ Situação:</span>
                  <span :class="['status-badge-small', colaboradorSelecionado.situacao?.toLowerCase()]">
                    {{ colaboradorSelecionado.situacao || 'Ativo' }}
                  </span>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Colaborador *</label>
              <div class="search-field">
                <input
                  v-model="searchColaborador"
                  type="text"
                  placeholder="Digite para buscar..."
                  class="form-input"
                  @input="buscarColaboradores"
                  @focus="showColaboradoresList = true"
                  :disabled="!!formRegistro.colaborador_id"
                />
                
                <div v-if="showColaboradoresList && colaboradoresFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="colab in colaboradoresFiltrados"
                    :key="colab.id"
                    @click="selecionarColaborador(colab)"
                    class="dropdown-item"
                  >
                    <div class="dropdown-avatar">
                      <template v-if="colab.foto_url">
                        <img
                          :src="colab.foto_url"
                          alt="Foto do colaborador"
                        />
                      </template>
                      <template v-else>
                        <span>{{ getInitials(colab.nome) }}</span>
                      </template>
                    </div>
                    <div class="dropdown-info">
                      <strong>{{ colab.nome }}</strong>
                      <small>{{ colab.departamento || 'Sem departamento' }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.colaborador_id" class="selected-item">
                  <strong>{{ colaboradorSelecionado?.nome }}</strong>
                  <button
                    type="button"
                    @click="removerColaborador"
                    class="btn-remove"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Veículo (opcional)</label>
              <div class="search-field">
                <input
                  v-model="searchVeiculo"
                  type="text"
                  placeholder="Digite para buscar veículo..."
                  class="form-input"
                  @input="buscarVeiculos"
                  @focus="showVeiculosList = true"
                  :disabled="!formRegistro.colaborador_id || !!formRegistro.veiculo_id"
                />

                <div v-if="showVeiculosList && veiculosFiltrados.length > 0" class="dropdown-list">
                  <div
                    v-for="veiculo in veiculosFiltrados"
                    :key="veiculo.id"
                    @click="selecionarVeiculo(veiculo)"
                    class="dropdown-item"
                  >
                    <div class="dropdown-info">
                      <strong>{{ veiculo.tipo }} - {{ veiculo.placa }}</strong>
                      <small>{{ veiculo.modelo }} {{ veiculo.cor }}</small>
                    </div>
                  </div>
                </div>

                <div v-if="formRegistro.veiculo_id" class="selected-item">
                  <strong>{{ veiculoSelecionado?.tipo }} - {{ veiculoSelecionado?.placa }}</strong>
                  <button
                    type="button"
                    @click="removerVeiculo"
                    class="btn-remove"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label>Portaria *</label>
              <select v-model="formRegistro.portaria" required class="form-input">
                <option value="">Selecione</option>
                <option value="Administrativo">Administrativo</option>
                <option value="Manutenção">Manutenção</option>
              </select>
            </div>

            <div class="form-group">
              <label>
                Data e Hora de Entrada *
                <span class="field-hint">Deixe em branco para usar horário atual</span>
              </label>
              <div class="datetime-input">
                <input
                  v-model="formRegistro.entrada"
                  type="datetime-local"
                  class="form-input"
                />
              </div>
              <button
                type="button"
                @click="setHoraAtual"
                class="btn-hora-atual"
              >
                🕐 Usar Hora Atual
              </button>
            </div>

            <div class="form-group">
              <label>Observações</label>
              <textarea
                v-model="formRegistro.observacao"
                rows="3"
                placeholder="Observações sobre o registro..."
                class="form-input"
              ></textarea>
            </div>

            <div class="modal-actions">
              <button type="button" @click="closeModalRegistro" class="btn-cancel">
                Cancelar
              </button>
              <button type="submit" class="btn-save" :disabled="saving">
                {{ saving ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal Detalhes -->
      <div v-if="showModalDetalhes" class="modal-overlay" @click="showModalDetalhes = false">
        <div class="modal-content modal-detalhes" @click.stop>
          <div class="modal-header">
            <h2>Detalhes do Registro</h2>
            <button @click="showModalDetalhes = false" class="btn-close">×</button>
          </div>

          <div class="detalhes-content">
            <div class="detalhe-row">
              <span class="label">Colaborador:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.nome }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Departamento:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.departamento || '-' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Empresa:</span>
              <span class="value">{{ registroDetalhes?.colaborador?.empresa || '-' }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Portaria:</span>
              <span class="value">{{ registroDetalhes?.portaria }}</span>
            </div>
            <div class="detalhe-row">
              <span class="label">Entrada:</span>
              <span class="value">{{ formatDateTime(registroDetalhes?.entrada) }}</span>
            </div>
            <div v-if="registroDetalhes?.saida" class="detalhe-row">
              <span class="label">Saída:</span>
              <span class="value">{{ formatDateTime(registroDetalhes?.saida) }}</span>
            </div>
            <div v-if="registroDetalhes?.veiculo" class="detalhe-row">
              <span class="label">Veículo:</span>
              <span class="value">
                {{ registroDetalhes.veiculo.tipo }} - {{ registroDetalhes.veiculo.placa }}
              </span>
            </div>
            <div v-if="registroDetalhes?.observacao" class="detalhe-row">
              <span class="label">Observação:</span>
              <span class="value">{{ registroDetalhes.observacao }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Relatório -->
      <RelatorioModal
        v-if="showModalRelatorio"
        @close="showModalRelatorio = false"
      />
    </div>
  </AppLayout>
</template>

