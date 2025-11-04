import * as XLSX from 'xlsx'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export async function gerarRelatorioExcel(dados, filtros, opcoes) {
  // Criar workbook
  const wb = XLSX.utils.book_new()

  // ========== ABA 1: DADOS ==========
  const dadosFormatados = []

  // Cabeçalhos
  const headers = ['#']
  
  if (opcoes.incluirDadosColaborador) {
    headers.push('Colaborador', 'Departamento', 'Empresa')
  }
  
  if (opcoes.incluirDadosVeiculo) {
    headers.push('Tipo Veículo', 'Modelo', 'Placa')
  }
  
  headers.push('Portaria', 'Data Entrada', 'Hora Entrada', 'Data Saída', 'Hora Saída')
  
  if (opcoes.incluirTempo) {
    headers.push('Tempo (horas)', 'Tempo (minutos)')
  }

  if (opcoes.incluirObservacoes) {
    headers.push('Observações')
  }

  dadosFormatados.push(headers)

  // Dados
  dados.forEach((registro, index) => {
    const linha = [index + 1]

    if (opcoes.incluirDadosColaborador) {
      linha.push(
        registro.colaborador?.nome || 'N/A',
        registro.colaborador?.departamento || '-',
        registro.colaborador?.empresa || '-'
      )
    }

    if (opcoes.incluirDadosVeiculo) {
      linha.push(
        registro.veiculo?.tipo || '-',
        registro.veiculo?.modelo || '-',
        registro.veiculo?.placa || '-'
      )
    }

    linha.push(registro.portaria || '-')

    // Entrada
    if (registro.entrada) {
      const dataEntrada = new Date(registro.entrada)
      linha.push(
        format(dataEntrada, 'dd/MM/yyyy', { locale: ptBR }),
        format(dataEntrada, 'HH:mm', { locale: ptBR })
      )
    } else {
      linha.push('-', '-')
    }

    // Saída
    if (registro.saida) {
      const dataSaida = new Date(registro.saida)
      linha.push(
        format(dataSaida, 'dd/MM/yyyy', { locale: ptBR }),
        format(dataSaida, 'HH:mm', { locale: ptBR })
      )
    } else {
      linha.push('Presente', '')
    }

    // Tempo
    if (opcoes.incluirTempo) {
      if (registro.saida && registro.entrada) {
        const entrada = new Date(registro.entrada)
        const saida = new Date(registro.saida)
        const diffMs = saida - entrada
        const horas = Math.floor(diffMs / 1000 / 60 / 60)
        const minutos = Math.floor((diffMs / 1000 / 60) % 60)
        linha.push(horas, minutos)
      } else {
        linha.push(0, 0)
      }
    }

    if (opcoes.incluirObservacoes) {
      linha.push(registro.observacao || '-')
    }

    dadosFormatados.push(linha)
  })

  // Criar planilha de dados
  const wsDados = XLSX.utils.aoa_to_sheet(dadosFormatados)

  // Estilizar cabeçalhos (largura das colunas)
  const colWidths = [
    { wch: 5 },  // #
  ]

  if (opcoes.incluirDadosColaborador) {
    colWidths.push({ wch: 25 }, { wch: 20 }, { wch: 25 }) // Nome, Depto, Empresa
  }

  if (opcoes.incluirDadosVeiculo) {
    colWidths.push({ wch: 12 }, { wch: 15 }, { wch: 10 }) // Tipo, Modelo, Placa
  }

  colWidths.push({ wch: 15 }) // Portaria
  colWidths.push({ wch: 12 }, { wch: 10 }) // Data Entrada, Hora Entrada
  colWidths.push({ wch: 12 }, { wch: 10 }) // Data Saída, Hora Saída

  if (opcoes.incluirTempo) {
    colWidths.push({ wch: 12 }, { wch: 12 }) // Horas, Minutos
  }

  if (opcoes.incluirObservacoes) {
    colWidths.push({ wch: 30 }) // Observações
  }

  wsDados['!cols'] = colWidths

  // Adicionar aba ao workbook
  XLSX.utils.book_append_sheet(wb, wsDados, 'Registros')

  // ========== ABA 2: RESUMO (se habilitado) ==========
  if (opcoes.incluirResumo && dados.length > 0) {
    const totalRegistros = dados.length
    const totalPresentes = dados.filter(r => !r.saida).length
    const totalComSaida = dados.filter(r => r.saida).length

    // Calcular tempo médio
    const registrosComTempo = dados.filter(r => r.saida && r.entrada)
    const tempoMedioMinutos = registrosComTempo.length > 0
      ? registrosComTempo.reduce((acc, r) => {
          const entrada = new Date(r.entrada)
          const saida = new Date(r.saida)
          return acc + (saida - entrada)
        }, 0) / registrosComTempo.length / 1000 / 60
      : 0

    const horasMedias = Math.floor(tempoMedioMinutos / 60)
    const minutosMedias = Math.round(tempoMedioMinutos % 60)

    // Agrupar por portaria
    const porPortaria = {}
    dados.forEach(r => {
      const portaria = r.portaria || 'Não especificada'
      if (!porPortaria[portaria]) {
        porPortaria[portaria] = 0
      }
      porPortaria[portaria]++
    })

    const resumoData = [
      ['RESUMO DO RELATÓRIO'],
      [''],
      ['Período', `${format(new Date(filtros.dataInicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(filtros.dataFim), 'dd/MM/yyyy', { locale: ptBR })}`],
      ['Gerado em', format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })],
      [''],
      ['ESTATÍSTICAS GERAIS'],
      ['Total de Registros', totalRegistros],
      ['Presentes', totalPresentes],
      ['Com Saída', totalComSaida],
      ['Tempo Médio de Permanência', `${horasMedias}h ${minutosMedias}min`],
      [''],
      ['REGISTROS POR PORTARIA']
    ]

    Object.entries(porPortaria).forEach(([portaria, quantidade]) => {
      resumoData.push([portaria, quantidade])
    })

    const wsResumo = XLSX.utils.aoa_to_sheet(resumoData)
    wsResumo['!cols'] = [{ wch: 30 }, { wch: 20 }]

    XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo')
  }

  // ========== SALVAR ARQUIVO ==========
  const nomeArquivo = `Relatorio_Portaria_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`
  XLSX.writeFile(wb, nomeArquivo)
}

export function gerarExcelVisitantes(dados, filtros) {
  const wb = XLSX.utils.book_new()

  // ========== ABA 1: DADOS ==========
  const dadosFormatados = dados.map(visitante => {
    const row = {
      'Tipo': visitante.tipo || '-',
      'Nome': visitante.nome || '-',
      'CPF': visitante.cpf || '-',
      'Empresa': visitante.empresa || '-',
      'Responsável': visitante.responsavel?.nome || '-',
      'Entrada': visitante.entrada 
        ? format(new Date(visitante.entrada), 'dd/MM/yyyy HH:mm', { locale: ptBR })
        : '-',
      'Saída': visitante.saida
        ? format(new Date(visitante.saida), 'dd/MM/yyyy HH:mm', { locale: ptBR })
        : '-',
      'Status': visitante.saida ? 'Finalizado' : (visitante.entrada ? 'Presente' : 'Agendado')
    }

    // Tempo de permanência
    if (visitante.entrada) {
      const inicio = new Date(visitante.entrada)
      const fim = visitante.saida ? new Date(visitante.saida) : new Date()
      const diffMs = fim - inicio
      const diffMins = Math.floor(diffMs / 60000)
      const horas = Math.floor(diffMins / 60)
      const minutos = diffMins % 60
      row['Tempo (minutos)'] = diffMins
      row['Tempo Formatado'] = horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`
    } else {
      row['Tempo (minutos)'] = 0
      row['Tempo Formatado'] = '-'
    }

    // Veículos (se incluído)
    if (filtros.incluirVeiculos) {
      row['Tipo Veículo'] = visitante.tipo_veiculo || '-'
      row['Placa'] = visitante.placa_veiculo || '-'
      row['Modelo'] = visitante.modelo_veiculo || '-'
    }

    // Agendamento
    if (visitante.agendamento) {
      row['Agendamento'] = format(new Date(visitante.agendamento), 'dd/MM/yyyy HH:mm', { locale: ptBR })
    }

    // Desembarque
    row['Necessita Desembarque'] = visitante.necessidade_desembarque ? 'Sim' : 'Não'

    // Observação
    if (visitante.observacao) {
      row['Observação'] = visitante.observacao
    }

    return row
  })

  const ws = XLSX.utils.json_to_sheet(dadosFormatados)

  // Ajustar largura das colunas
  const colWidths = Object.keys(dadosFormatados[0] || {}).map(key => {
    const maxLength = Math.max(
      key.length,
      ...dadosFormatados.map(row => String(row[key] || '').length)
    )
    return { wch: Math.min(maxLength + 2, 50) }
  })
  ws['!cols'] = colWidths

  XLSX.utils.book_append_sheet(wb, ws, 'Visitantes')

  // ========== ABA 2: RESUMO ==========
  const totalVisitantes = dados.length
  const totalAgendados = dados.filter(v => v.agendamento && !v.entrada).length
  const totalPresentes = dados.filter(v => v.entrada && !v.saida).length
  const totalFinalizados = dados.filter(v => v.saida).length

  // Contagem por tipo
  const visitantesTipo = dados.filter(v => v.tipo === 'Visitante').length
  const fornecedoresTipo = dados.filter(v => v.tipo === 'Fornecedor').length
  const terceirosTipo = dados.filter(v => v.tipo === 'Terceiro').length

  // Tempo médio
  const visitantesComTempo = dados.filter(v => v.saida && v.entrada)
  const tempoMedioMinutos = visitantesComTempo.length > 0
    ? visitantesComTempo.reduce((acc, v) => {
        const entrada = new Date(v.entrada)
        const saida = new Date(v.saida)
        return acc + (saida - entrada)
      }, 0) / visitantesComTempo.length / 1000 / 60
    : 0

  const horas = Math.floor(tempoMedioMinutos / 60)
  const minutos = Math.round(tempoMedioMinutos % 60)
  const tempoMedioTexto = horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`

  const resumo = [
    { Métrica: 'Total de Visitantes', Valor: totalVisitantes },
    { Métrica: 'Agendados', Valor: totalAgendados },
    { Métrica: 'Presentes', Valor: totalPresentes },
    { Métrica: 'Finalizados', Valor: totalFinalizados },
    { Métrica: '', Valor: '' },
    { Métrica: 'Por Tipo:', Valor: '' },
    { Métrica: '  - Visitantes', Valor: visitantesTipo },
    { Métrica: '  - Fornecedores', Valor: fornecedoresTipo },
    { Métrica: '  - Terceiros', Valor: terceirosTipo },
    { Métrica: '', Valor: '' },
    { Métrica: 'Tempo Médio de Permanência', Valor: tempoMedioTexto },
    { Métrica: 'Período', Valor: `${format(new Date(filtros.dataInicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(filtros.dataFim), 'dd/MM/yyyy', { locale: ptBR })}` },
    { Métrica: 'Tipo Filtrado', Valor: filtros.tipo || 'Todos' },
    { Métrica: 'Status Filtrado', Valor: filtros.status || 'Todos' },
    { Métrica: 'Gerado em', Valor: format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) },
  ]

  const wsResumo = XLSX.utils.json_to_sheet(resumo)
  wsResumo['!cols'] = [{ wch: 35 }, { wch: 40 }]
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo')

  // ========== SALVAR ==========
  const nomeArquivo = `relatorio-visitantes-${format(new Date(), 'yyyy-MM-dd-HHmm')}.xlsx`
  XLSX.writeFile(wb, nomeArquivo)
}