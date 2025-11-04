// utils/pdfHelper.js
import jsPDF from 'jspdf'

export const gerarPDFRelatorio = async (relatorio, empresaAtual) => {
  const doc = new jsPDF()

  // Configurar logo baseado na empresa
  let logoUrl = null
  let corPrimaria = [44, 62, 80] // Cor padrão

  if (empresaAtual === 'FLAPA') {
    logoUrl = 'https://flapa.com.br/wp-content/uploads/2022/07/logo-flapa-positiva@2x.png'
    corPrimaria = [26, 35, 126] // Azul FLAPA
  } else if (empresaAtual === 'CONCRELINE') {
    logoUrl = 'https://concreline.com.br/wp-content/uploads/2023/02/Concreline-Padrao-PNG.png'
    corPrimaria = [27, 94, 32] // Verde CONCRELINE
  }

  // Adicionar logo se existir
  if (logoUrl) {
    try {
      // Carregar logo como imagem
      const img = await loadImage(logoUrl)
      doc.addImage(img, 'PNG', 20, 10, 50, 20)
    } catch (error) {
      console.error('Erro ao carregar logo:', error)
    }
  }

  // Cabeçalho
  doc.setFillColor(...corPrimaria)
  doc.rect(0, 0, 210, 35, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('RELATÓRIO OPERACIONAL', 105, 45, { align: 'center' })

  // Linha decorativa
  doc.setDrawColor(...corPrimaria)
  doc.setLineWidth(1)
  doc.line(20, 50, 190, 50)

  // Resetar cor do texto
  doc.setTextColor(44, 62, 80)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')

  let y = 60

  // Informações do Plantão
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('INFORMAÇÕES DO PLANTÃO', 20, y)
  y += 10

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)

  doc.text(`Empresa: ${empresaAtual}`, 20, y)
  y += 7

  doc.text(`Instalação: ${relatorio.instalacao}`, 20, y)
  y += 7

  doc.text(`Início do Plantão: ${formatDateTime(relatorio.inicio_plantao)}`, 20, y)
  y += 7

  if (relatorio.fim_plantao) {
    doc.text(`Fim do Plantão: ${formatDateTime(relatorio.fim_plantao)}`, 20, y)
    y += 7
  }

  doc.text(`Status: ${relatorio.status === 'finalizado' ? 'Finalizado' : 'Em Andamento'}`, 20, y)
  y += 10

  // Porteiros
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('PORTEIROS', 20, y)
  y += 10

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)

  doc.text(`Porteiro Atual: ${relatorio.porteiro_nome || '-'}`, 20, y)
  y += 7

  if (relatorio.porteiro_anterior_nome) {
    doc.text(`Recebeu de: ${relatorio.porteiro_anterior_nome}`, 20, y)
    y += 7
  }

  y += 5

  // Ocorrências
  if (relatorio.ocorrencias) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('OCORRÊNCIAS', 20, y)
    y += 10

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    const ocorrenciasLines = doc.splitTextToSize(relatorio.ocorrencias, 170)
    doc.text(ocorrenciasLines, 20, y)
    y += ocorrenciasLines.length * 7 + 10
  }

  // Passagem de Plantão
  if (relatorio.passagem_plantao) {
    if (y > 240) {
      doc.addPage()
      y = 20
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('PASSAGEM DE PLANTÃO', 20, y)
    y += 10

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    const passagemLines = doc.splitTextToSize(relatorio.passagem_plantao, 170)
    doc.text(passagemLines, 20, y)
    y += passagemLines.length * 7 + 10
  }

  // Assinatura
  if (relatorio.assinatura_base64) {
    if (y > 240) {
      doc.addPage()
      y = 20
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('ASSINATURA', 20, y)
    y += 5

    try {
      doc.addImage(relatorio.assinatura_base64, 'PNG', 20, y, 80, 25)
      y += 30
    } catch (error) {
      console.error('Erro ao adicionar assinatura:', error)
    }
  }

  // Rodapé
  doc.setFontSize(9)
  doc.setFont('helvetica', 'italic')
  doc.setTextColor(127, 140, 141)
  doc.text(`Documento gerado em: ${formatDateTime(new Date())}`, 105, 285, { align: 'center' })
  doc.text(`Empresa: ${empresaAtual}`, 105, 290, { align: 'center' })

  // Salvar
  const nomeArquivo = `relatorio-${empresaAtual}-${relatorio.id || Date.now()}.pdf`
  doc.save(nomeArquivo)
}

// Helper para carregar imagem
const loadImage = (url) => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'Anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

// Helper para formatar data/hora
const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}