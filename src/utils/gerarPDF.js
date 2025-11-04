import jsPDF from 'jspdf'
import 'jspdf-autotable'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export async function gerarRelatorioPDF(dados, filtros, opcoes) {
  const doc = new jsPDF('landscape')
  
  // Configurações
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  let yPos = 20

  // ========== CABEÇALHO ==========
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('Relatório de Portaria', pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 10
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  const periodoTexto = `Período: ${format(new Date(filtros.dataInicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(filtros.dataFim), 'dd/MM/yyyy', { locale: ptBR })}`
  doc.text(periodoTexto, pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 6
  const portariaTexto = `Portaria: ${filtros.portaria || 'Todas'}`
  doc.text(portariaTexto, pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 6
  const geracaoTexto = `Gerado em: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`
  doc.text(geracaoTexto, pageWidth / 2, yPos, { align: 'center' })

  yPos += 10

  // ========== RESUMO ESTATÍSTICO ==========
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

    doc.setFillColor(240, 248, 255)
    doc.rect(10, yPos, pageWidth - 20, 25, 'F')
    
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('📊 Resumo do Período', 15, yPos + 7)
    
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    
    const col1X = 15
    const col2X = pageWidth / 3
    const col3X = (pageWidth / 3) * 2
    const textY = yPos + 15

    doc.text(`Total de Registros: ${totalRegistros}`, col1X, textY)
    doc.text(`Presentes: ${totalPresentes}`, col2X, textY)
    doc.text(`Saídas: ${totalComSaida}`, col3X, textY)
    
    doc.text(`Tempo Médio: ${horasMedias}h ${minutosMedias}min`, col1X, textY + 6)

    yPos += 30
  }

  // ========== TABELA DE DADOS ==========
  const colunas = []
  const linhas = []

  // Definir colunas baseado nas opções
  colunas.push({ header: '#', dataKey: 'numero' })
  
  if (opcoes.incluirDadosColaborador) {
    colunas.push({ header: 'Colaborador', dataKey: 'colaborador' })
    colunas.push({ header: 'Departamento', dataKey: 'departamento' })
    colunas.push({ header: 'Empresa', dataKey: 'empresa' })
  }
  
  if (opcoes.incluirDadosVeiculo) {
    colunas.push({ header: 'Veículo', dataKey: 'veiculo' })
    colunas.push({ header: 'Placa', dataKey: 'placa' })
  }
  
  colunas.push({ header: 'Portaria', dataKey: 'portaria' })
  colunas.push({ header: 'Entrada', dataKey: 'entrada' })
  colunas.push({ header: 'Saída', dataKey: 'saida' })
  
  if (opcoes.incluirTempo) {
    colunas.push({ header: 'Tempo', dataKey: 'tempo' })
  }

  if (opcoes.incluirObservacoes) {
    colunas.push({ header: 'Observações', dataKey: 'observacao' })
  }

  // Preparar linhas
  dados.forEach((registro, index) => {
    const linha = {
      numero: index + 1
    }

    if (opcoes.incluirDadosColaborador) {
      linha.colaborador = registro.colaborador?.nome || 'N/A'
      linha.departamento = registro.colaborador?.departamento || '-'
      linha.empresa = registro.colaborador?.empresa || '-'
    }

    if (opcoes.incluirDadosVeiculo) {
      linha.veiculo = registro.veiculo?.tipo || '-'
      linha.placa = registro.veiculo?.placa || '-'
    }

    linha.portaria = registro.portaria || '-'
    linha.entrada = registro.entrada 
      ? format(new Date(registro.entrada), 'dd/MM/yyyy HH:mm', { locale: ptBR })
      : '-'
    linha.saida = registro.saida 
      ? format(new Date(registro.saida), 'dd/MM/yyyy HH:mm', { locale: ptBR })
      : 'Presente'

    if (opcoes.incluirTempo) {
      if (registro.saida && registro.entrada) {
        const entrada = new Date(registro.entrada)
        const saida = new Date(registro.saida)
        const diffMs = saida - entrada
        const horas = Math.floor(diffMs / 1000 / 60 / 60)
        const minutos = Math.floor((diffMs / 1000 / 60) % 60)
        linha.tempo = `${horas}h ${minutos}min`
      } else {
        linha.tempo = '-'
      }
    }

    if (opcoes.incluirObservacoes) {
      linha.observacao = registro.observacao || '-'
    }

    linhas.push(linha)
  })

  // Gerar tabela
  doc.autoTable({
    startY: yPos,
    head: [colunas.map(c => c.header)],
    body: linhas.map(linha => colunas.map(col => linha[col.dataKey] || '-')),
    theme: 'striped',
    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: 'linebreak',
      halign: 'left'
    },
    headStyles: {
      fillColor: [102, 126, 234],
      textColor: 255,
      fontStyle: 'bold',
      halign: 'center'
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250]
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' }, // Número
      entrada: { cellWidth: 30 },
      saida: { cellWidth: 30 }
    },
    margin: { top: 10, right: 10, bottom: 20, left: 10 },
    didDrawPage: (data) => {
      // Rodapé
      const pageCount = doc.internal.getNumberOfPages()
      const pageNumber = doc.internal.getCurrentPageInfo().pageNumber
      
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(
        `Página ${pageNumber} de ${pageCount}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: 'center' }
      )
    }
  })

  // ========== SALVAR PDF ==========
  const nomeArquivo = `Relatorio_Portaria_${format(new Date(), 'yyyyMMdd_HHmmss')}.pdf`
  doc.save(nomeArquivo)
}

export async function gerarPDFVisitantes(dados, filtros) {
  const doc = new jsPDF('landscape')
  
  const pageWidth = doc.internal.pageSize.getWidth()
  let yPos = 20

  // CABEÇALHO
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('Relatório de Visitantes', pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 10
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  const periodoTexto = `Período: ${format(new Date(filtros.dataInicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(filtros.dataFim), 'dd/MM/yyyy', { locale: ptBR })}`
  doc.text(periodoTexto, pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 6
  const tipoTexto = `Tipo: ${filtros.tipo || 'Todos'}`
  doc.text(tipoTexto, pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 6
  const statusTexto = `Status: ${filtros.status || 'Todos'}`
  doc.text(statusTexto, pageWidth / 2, yPos, { align: 'center' })
  
  yPos += 6
  const geracaoTexto = `Gerado em: ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`
  doc.text(geracaoTexto, pageWidth / 2, yPos, { align: 'center' })

  yPos += 10

  // RESUMO
  const totalVisitantes = dados.length
  const totalPresentes = dados.filter(v => v.entrada && !v.saida).length
  const totalFinalizados = dados.filter(v => v.saida).length
  const totalAgendados = dados.filter(v => v.agendamento && !v.entrada).length

  doc.setFillColor(243, 156, 18)
  doc.rect(15, yPos, pageWidth - 30, 25, 'F')
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(255, 255, 255)
  doc.text('RESUMO:', 20, yPos + 8)
  
  doc.setFont('helvetica', 'normal')
  doc.text(`Total: ${totalVisitantes}`, 20, yPos + 16)
  doc.text(`Agendados: ${totalAgendados}`, 80, yPos + 16)
  doc.text(`Presentes: ${totalPresentes}`, 150, yPos + 16)
  doc.text(`Finalizados: ${totalFinalizados}`, 220, yPos + 16)

  yPos += 35
  doc.setTextColor(0, 0, 0)

  // TABELA
  const colunas = ['Tipo', 'Nome', 'Empresa', 'Responsável', 'Entrada', 'Saída', 'Status']
  
  if (filtros.incluirVeiculos) {
    colunas.push('Veículo')
  }

  const linhas = dados.map(visitante => {
    const linha = [
      visitante.tipo || '-',
      visitante.nome || '-',
      visitante.empresa || '-',
      visitante.responsavel?.nome || '-',
      visitante.entrada ? format(new Date(visitante.entrada), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-',
      visitante.saida ? format(new Date(visitante.saida), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-',
      visitante.saida ? 'Finalizado' : (visitante.entrada ? 'Presente' : 'Agendado')
    ]
    
    if (filtros.incluirVeiculos) {
      const veiculo = visitante.tipo_veiculo 
        ? `${visitante.tipo_veiculo} ${visitante.placa_veiculo || ''}`.trim()
        : '-'
      linha.push(veiculo)
    }
    
    return linha
  })

  doc.autoTable({
    head: [colunas],
    body: linhas,
    startY: yPos,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [243, 156, 18],
      textColor: 255,
      fontStyle: 'bold',
    },
    margin: { top: 10, left: 15, right: 15 },
  })

  // RODAPÉ
  const totalPages = doc.internal.pages.length - 1
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFontSize(9)
    doc.text(
      `Página ${i} de ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    )
  }

  const nomeArquivo = `relatorio-visitantes-${format(new Date(), 'yyyy-MM-dd-HHmm')}.pdf`
  doc.save(nomeArquivo)
}