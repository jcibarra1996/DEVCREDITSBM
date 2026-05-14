'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

const documentos = [
  { id: 'situacion_fiscal', label: 'Constancia de Situación Fiscal' },
  { id: 'opinion_cumplimiento', label: 'Opinión de Cumplimiento' },
  { id: 'comprobante_domicilio', label: 'Comprobante de domicilio' },
  { id: 'acta_constitutiva', label: 'Acta Constitutiva' },
  { id: 'poder_notarial', label: 'Poder Notarial' },
  { id: 'id_representante', label: 'ID Representante Legal' },
  { id: 'formato_facturacion', label: 'Formato Información Cliente Facturación' },
  { id: 'solicitud_credito', label: 'Solicitud de Crédito' },
  { id: 'carta_consignee', label: 'Carta Consignee' },
  { id: 'autorizacion_buro', label: 'Autorización Buró de Crédito' },
  { id: 'nda_firmado', label: 'NDA firmado (Acuerdo de Confidencialidad)' },
]

const LOGO = 'https://i.imgur.com/JJTbpFw.png'

const filtrosVacios = { busqueda: '', fechaInicio: '', fechaFin: '', montoMin: '', montoMax: '' }

function FiltrosPanel({ filtros, onChange, onLimpiar }: {
  filtros: any
  onChange: (key: string, value: string) => void
  onLimpiar: () => void
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-gray-700">Filtros</p>
        <button onClick={onLimpiar} className="text-xs text-gray-400 hover:text-gray-600 underline">Limpiar filtros</button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Razón social o RFC</label>
          <input value={filtros.busqueda} onChange={e => onChange('busqueda', e.target.value)} placeholder="Buscar..." className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Fecha inicio</label>
          <input type="date" value={filtros.fechaInicio} onChange={e => onChange('fechaInicio', e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Fecha fin</label>
          <input type="date" value={filtros.fechaFin} onChange={e => onChange('fechaFin', e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Monto mínimo (MXN)</label>
          <input type="number" value={filtros.montoMin} onChange={e => onChange('montoMin', e.target.value)} placeholder="0" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Monto máximo (MXN)</label>
          <input type="number" value={filtros.montoMax} onChange={e => onChange('montoMax', e.target.value)} placeholder="Sin límite" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none" />
        </div>
      </div>
    </div>
  )
}

function aplicarFiltros(lista: any[], filtros: any) {
  return lista.filter(c => {
    if (filtros.busqueda) {
      const q = filtros.busqueda.toLowerCase()
      if (!c.denominacion?.toLowerCase().includes(q) && !c.rfc?.toLowerCase().includes(q)) return false
    }
    if (filtros.fechaInicio) {
      if (!c.submitted_at || new Date(c.submitted_at) < new Date(filtros.fechaInicio)) return false
    }
    if (filtros.fechaFin) {
      if (!c.submitted_at || new Date(c.submitted_at) > new Date(filtros.fechaFin + 'T23:59:59')) return false
    }
    if (filtros.montoMin) {
      if (!c.credit_amount || Number(c.credit_amount) < Number(filtros.montoMin)) return false
    }
    if (filtros.montoMax) {
      if (!c.credit_amount || Number(c.credit_amount) > Number(filtros.montoMax)) return false
    }
    return true
  })
}

async function generarResumenPDF(cliente: any) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const gris = '#6B7280'
  const negro = '#111827'
  const azul = '#1E40AF'
  const lineaColor = '#E5E7EB'
  const W = 210
  const margen = 20
  const anchoUtil = W - margen * 2

  let y = 0

  // Header
  doc.setFillColor('#1E3A5F')
  doc.rect(0, 0, W, 28, 'F')
  doc.setFontSize(14)
  doc.setTextColor('#FFFFFF')
  doc.setFont('helvetica', 'bold')
  doc.text('Savino del Bene México', margen, 11)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('Portal de Crédito — Resumen de Expediente', margen, 18)
  doc.setFontSize(8)
  doc.text('Generado: ' + new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }), margen, 24)
  y = 38

  // Datos generales
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(azul)
  doc.text('DATOS GENERALES', margen, y)
  y += 2
  doc.setDrawColor(lineaColor)
  doc.setLineWidth(0.4)
  doc.line(margen, y, W - margen, y)
  y += 6

  const datosGenerales = [
    ['Razón Social', cliente.denominacion || '—'],
    ['RFC', cliente.rfc?.trim() || '—'],
    ['Email de Contacto', cliente.email_contacto || '—'],
    ['Folio Vendedor', cliente.vendor_folio || '—'],
    ['Monto Solicitado', '$' + Number(cliente.credit_amount || 0).toLocaleString('es-MX') + ' MXN'],
    ['Días de Crédito Solicitados', (cliente.credit_days || '—') + ' días'],
    ['Fecha de Solicitud', cliente.submitted_at ? new Date(cliente.submitted_at).toLocaleDateString('es-MX') : '—'],
  ]

  datosGenerales.forEach(([label, value]) => {
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(gris)
    doc.text(label, margen, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(negro)
    doc.text(String(value), margen + 60, y)
    y += 6
  })

  y += 4

  // Documentos del cliente
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(azul)
  doc.text('DOCUMENTOS DEL CLIENTE', margen, y)
  y += 2
  doc.line(margen, y, W - margen, y)
  y += 6

  documentos.forEach(doc_item => {
    const url = cliente.docs_urls?.[doc_item.id]
    const estado = url ? 'Recibido' : 'Pendiente'
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(negro)
    doc.text(doc_item.label, margen, y)
    if (url) {
      doc.setTextColor('#15803D')
    } else {
      doc.setTextColor('#DC2626')
    }
    doc.text(estado, W - margen - 20, y)
    doc.setTextColor(negro)
    y += 5.5
    if (y > 270) {
      doc.addPage()
      y = 20
    }
  })

  y += 4

  // Facturación
  if (cliente.facturacion) {
    if (y > 220) { doc.addPage(); y = 20 }
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(azul)
    doc.text('INFORMACIÓN DE FACTURACIÓN', margen, y)
    y += 2
    doc.line(margen, y, W - margen, y)
    y += 6

    const facturacionDatos = [
      ['Método de pago', cliente.facturacion.metodo_pago],
      ['Forma de pago', cliente.facturacion.forma_pago],
      ['Uso de CFDI', cliente.facturacion.uso_cfdi],
      ['Régimen Fiscal', cliente.facturacion.regimen_fiscal],
      ['Moneda', cliente.facturacion.moneda],
      ['Email facturas', cliente.facturacion.email_facturas],
      ['Contacto CxP', cliente.facturacion.contacto_cxp],
      ['Teléfono CxP', cliente.facturacion.telefono_cxp],
      ['Email CxP', cliente.facturacion.email_cxp],
      ['Razón social facturación', cliente.facturacion.razon_social_factura],
      ['Representante Legal', cliente.facturacion.representante_legal],
    ]

    facturacionDatos.forEach(([label, value]) => {
      doc.setFontSize(8)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(gris)
      doc.text(label, margen, y)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(negro)
      const texto = String(value || '—')
      const lineas = doc.splitTextToSize(texto, anchoUtil - 60)
      doc.text(lineas, margen + 60, y)
      y += lineas.length * 5.5
      if (y > 270) { doc.addPage(); y = 20 }
    })

    y += 4
  }

  // Info Vendedor
  if (cliente.vendor_info) {
    if (y > 200) { doc.addPage(); y = 20 }
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(azul)
    doc.text('INFORMACIÓN DEL VENDEDOR', margen, y)
    y += 2
    doc.line(margen, y, W - margen, y)
    y += 6

    const vendedorDatos = [
      ['Vendedor', cliente.vendor_info.nombre_vendedor],
      ['Giro del cliente', cliente.vendor_info.giro_cliente],
      ['Embarques por mes', cliente.vendor_info.embarques_mes],
      ['Tipo de operación', cliente.vendor_info.tipo_operacion?.join(', ')],
      ['Puertos principales', cliente.vendor_info.puertos_principales],
      ['País de origen', cliente.vendor_info.origen_pais],
      ['Puerto de destino', cliente.vendor_info.destino_puerto],
      ['Modalidad', cliente.vendor_info.modalidad?.join(', ')],
      ['Tipo de carga', cliente.vendor_info.tipo_carga?.join(', ')],
      ['Profit estimado', (cliente.vendor_info.profit_porcentaje || '') + '% · ' + (cliente.vendor_info.profit_moneda || '') + ' ' + Number(cliente.vendor_info.profit_monto || 0).toLocaleString()],
      ['Manejo de carga', cliente.vendor_info.manejo_carga],
      ['Comentarios', cliente.vendor_info.comentarios],
    ]

    vendedorDatos.forEach(([label, value]) => {
      if (!value) return
      doc.setFontSize(8)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(gris)
      doc.text(label, margen, y)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(negro)
      const texto = String(value)
      const lineas = doc.splitTextToSize(texto, anchoUtil - 60)
      doc.text(lineas, margen + 60, y)
      y += lineas.length * 5.5
      if (y > 270) { doc.addPage(); y = 20 }
    })
  }

  // Footer en todas las páginas
  const totalPaginas = doc.getNumberOfPages()
  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i)
    doc.setFillColor('#F3F4F6')
    doc.rect(0, 285, W, 12, 'F')
    doc.setFontSize(7)
    doc.setTextColor(gris)
    doc.setFont('helvetica', 'normal')
    doc.text('Savino del Bene México — Documento confidencial de uso interno', margen, 292)
    doc.text('Página ' + i + ' de ' + totalPaginas, W - margen - 20, 292)
  }

  doc.save('Resumen_' + (cliente.denominacion || 'expediente').replace(/\s+/g, '_') + '.pdf')
}

function ExpedienteDetalle({ cliente, onClose }: { cliente: any; onClose: () => void }) {
  const [seccion, setSeccion] = useState('documentos')
  const [pdfVisible, setPdfVisible] = useState<string | null>(null)

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mt-4">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium">Expediente: {cliente.denominacion}</h2>
          <p className="text-xs text-gray-500 mt-0.5">RFC: {cliente.rfc?.trim()} · Email: <strong>{cliente.email_contacto}</strong> · Folio: <span className="font-mono bg-gray-100 px-1 rounded">{cliente.vendor_folio || '—'}</span></p>
        </div>
        <button onClick={onClose} className="text-xs border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50">Cerrar</button>
      </div>

      <div className="flex gap-1 p-4 border-b border-gray-100 bg-gray-50 overflow-x-auto">
        {['documentos', 'facturacion', 'vendedor'].map(s => (
          <button key={s} onClick={() => setSeccion(s)} className={'px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ' + (seccion === s ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700')}>
            {s === 'documentos' ? 'Documentos' : s === 'facturacion' ? 'Facturación' : 'Info Vendedor'}
            {s === 'vendedor' && cliente.vendor_info && <span className="ml-1 text-green-500">●</span>}
            {s === 'vendedor' && !cliente.vendor_info && <span className="ml-1 text-yellow-500">●</span>}
          </button>
        ))}
      </div>

      <div className="p-6">
        {seccion === 'documentos' && (
          <div className="grid gap-2">
            {documentos.map(doc => {
              const url = cliente.docs_urls?.[doc.id]
              return (
                <div key={doc.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2 text-sm">
                  <span>{doc.label}</span>
                  <div className="flex items-center gap-2">
                    {url && <button onClick={() => setPdfVisible(url)} className="text-xs border border-gray-200 bg-white rounded-lg px-2 py-1 hover:bg-gray-100">Ver PDF</button>}
                    <span className={'text-xs px-2 py-1 rounded-full ' + (url ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600')}>{url ? 'Recibido' : 'Pendiente'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {seccion === 'facturacion' && (
          <div>
            {cliente.facturacion ? (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Método de pago', value: cliente.facturacion.metodo_pago },
                  { label: 'Forma de pago', value: cliente.facturacion.forma_pago },
                  { label: 'Uso de CFDI', value: cliente.facturacion.uso_cfdi },
                  { label: 'Régimen Fiscal', value: cliente.facturacion.regimen_fiscal },
                  { label: 'Moneda de facturación', value: cliente.facturacion.moneda },
                  { label: 'Email facturas', value: cliente.facturacion.email_facturas },
                  { label: 'Contacto CxP', value: cliente.facturacion.contacto_cxp },
                  { label: 'Teléfono CxP', value: cliente.facturacion.telefono_cxp },
                  { label: 'Email CxP', value: cliente.facturacion.email_cxp },
                  { label: 'Razón social facturación', value: cliente.facturacion.razon_social_factura },
                  { label: 'Representante Legal', value: cliente.facturacion.representante_legal },
                ].map(f => (
                  <div key={f.label} className={'bg-gray-50 rounded-lg p-3 ' + (f.label === 'Representante Legal' ? 'col-span-2' : '')}>
                    <p className="text-xs text-gray-500 mb-1">{f.label}</p>
                    <p className="text-sm font-medium">{f.value || '—'}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-sm text-gray-400">El cliente no ha llenado la información de facturación.</div>
            )}
          </div>
        )}

        {seccion === 'vendedor' && (
          <div>
            {cliente.vendor_info ? (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Vendedor', value: cliente.vendor_info.nombre_vendedor },
                  { label: 'Giro del cliente', value: cliente.vendor_info.giro_cliente },
                  { label: 'Embarques por mes', value: cliente.vendor_info.embarques_mes },
                  { label: 'Tipo de operación', value: cliente.vendor_info.tipo_operacion?.join(', ') },
                  { label: 'Puertos principales', value: cliente.vendor_info.puertos_principales },
                  { label: 'País de origen', value: cliente.vendor_info.origen_pais },
                  { label: 'Puerto de destino', value: cliente.vendor_info.destino_puerto },
                  { label: 'Modalidad', value: cliente.vendor_info.modalidad?.join(', ') },
                  { label: 'Tipo de carga', value: cliente.vendor_info.tipo_carga?.join(', ') },
                  { label: 'Profit estimado', value: (cliente.vendor_info.profit_porcentaje || '') + '% · ' + (cliente.vendor_info.profit_moneda || '') + ' ' + Number(cliente.vendor_info.profit_monto || 0).toLocaleString() },
                ].map(f => (
                  <div key={f.label} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">{f.label}</p>
                    <p className="text-sm font-medium">{f.value || '—'}</p>
                  </div>
                ))}
                {cliente.vendor_info.manejo_carga && (
                  <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                    <p className="text-xs text-gray-500 mb-1">Manejo de carga</p>
                    <p className="text-sm">{cliente.vendor_info.manejo_carga}</p>
                  </div>
                )}
                {cliente.vendor_info.comentarios && (
                  <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                    <p className="text-xs text-gray-500 mb-1">Comentarios</p>
                    <p className="text-sm">{cliente.vendor_info.comentarios}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500 mb-2">El vendedor aún no ha llenado el pronóstico.</p>
                <p className="text-xs text-gray-400">Folio: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{cliente.vendor_folio}</span></p>
              </div>
            )}
          </div>
        )}
      </div>

      {pdfVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-4/5 h-4/5 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-sm font-medium">Vista previa del documento</h3>
              <div className="flex items-center gap-2">
                <a href={pdfVisible} target="_blank" rel="noreferrer" className="text-xs border border-gray-200 rounded-lg px-3 py-1 hover:bg-gray-50">Abrir en nueva pestaña</a>
                <button onClick={() => setPdfVisible(null)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
            </div>
            <iframe src={pdfVisible} className="flex-1 w-full" title="Vista previa PDF" />
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminPage() {
  const [tab, setTab] = useState('pendientes')
  const [pendientes, setPendientes] = useState<any[]>([])
  const [historial, setHistorial] = useState<any[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [historialSelected, setHistorialSelected] = useState<string | null>(null)
  const [action, setAction] = useState<string | null>(null)
  const [monto, setMonto] = useState('')
  const [dias, setDias] = useState('')
  const [motivo, setMotivo] = useState('')
  const [docsRechazo, setDocsRechazo] = useState<string[]>([])
  const [toast, setToast] = useState('')
  const [pdfVisible, setPdfVisible] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingHistorial, setLoadingHistorial] = useState(false)
  const [descargando, setDescargando] = useState(false)
  const [generandoPDF, setGenerandoPDF] = useState(false)
  const [contrato, setContrato] = useState<string | null>(null)
  const [subiendoContrato, setSubiendoContrato] = useState(false)
  const [seccion, setSeccion] = useState('documentos')
  const [filtrosPendientes, setFiltrosPendientes] = useState(filtrosVacios)
  const [filtrosHistorial, setFiltrosHistorial] = useState(filtrosVacios)

  const cliente = pendientes.find(c => c.id === selected)
  const clienteHistorial = historial.find(c => c.id === historialSelected)
  const pendientesFiltrados = aplicarFiltros(pendientes, filtrosPendientes)
  const historialFiltrado = aplicarFiltros(historial, filtrosHistorial)

  useEffect(() => { cargarPendientes() }, [])
  useEffect(() => { if (tab === 'historial' && historial.length === 0) cargarHistorial() }, [tab])

  async function cargarPendientes() {
    try {
      const supabase = createClient()
      const { data } = await supabase.from('applications').select('*').eq('status', 'under_review').order('created_at', { ascending: false })
      if (data) setPendientes(data)
    } catch (err) { console.error(err) } finally { setLoading(false) }
  }

  async function cargarHistorial() {
    setLoadingHistorial(true)
    try {
      const supabase = createClient()
      const { data } = await supabase.from('applications').select('*').in('status', ['approved', 'rejected']).order('reviewed_at', { ascending: false })
      if (data) setHistorial(data)
    } catch (err) { console.error(err) } finally { setLoadingHistorial(false) }
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 4000) }
  function toggleDoc(doc: string) { setDocsRechazo(prev => prev.includes(doc) ? prev.filter(d => d !== doc) : [...prev, doc]) }

  function exportarExcel() {
    const params = new URLSearchParams()
    if (filtrosHistorial.busqueda) params.set('busqueda', filtrosHistorial.busqueda)
    if (filtrosHistorial.fechaInicio) params.set('fechaInicio', filtrosHistorial.fechaInicio)
    if (filtrosHistorial.fechaFin) params.set('fechaFin', filtrosHistorial.fechaFin)
    if (filtrosHistorial.montoMin) params.set('montoMin', filtrosHistorial.montoMin)
    if (filtrosHistorial.montoMax) params.set('montoMax', filtrosHistorial.montoMax)
    window.open('/api/export/excel?' + params.toString(), '_blank')
  }

  async function handleDescargarZip() {
    if (!cliente?.docs_urls || Object.keys(cliente.docs_urls).length === 0) { showToast('No hay documentos para descargar.'); return }
    setDescargando(true)
    showToast('Preparando ZIP...')
    try {
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()
      for (const [id, url] of Object.entries(cliente.docs_urls)) {
        const docInfo = documentos.find(d => d.id === id)
        const nombre = docInfo ? docInfo.label : id
        const response = await fetch(url as string)
        const blob = await response.blob()
        zip.file(nombre + '.pdf', blob)
      }
      const content = await zip.generateAsync({ type: 'blob' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(content)
      a.download = (cliente.denominacion || 'expediente') + '.zip'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(a.href)
      showToast('ZIP descargado.')
    } catch { showToast('Error al generar ZIP.') } finally { setDescargando(false) }
  }

  async function handleDescargarResumenPDF() {
    if (!cliente) return
    setGenerandoPDF(true)
    showToast('Generando resumen PDF...')
    try {
      await generarResumenPDF(cliente)
      showToast('Resumen PDF descargado.')
    } catch (err) {
      console.error(err)
      showToast('Error al generar PDF.')
    } finally {
      setGenerandoPDF(false)
    }
  }

  async function handleSubirContrato(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') { showToast('Solo se aceptan archivos PDF.'); return }
    setSubiendoContrato(true)
    try {
      const supabase = createClient()
      const fileName = 'contrato_' + cliente.id + '_' + Date.now() + '.pdf'
      const { error } = await supabase.storage.from('contratos').upload(fileName, file, { contentType: 'application/pdf' })
      if (error) throw error
      const { data: urlData } = supabase.storage.from('contratos').getPublicUrl(fileName)
      setContrato(urlData.publicUrl)
      showToast('Contrato cargado.')
    } catch { showToast('Error al subir contrato.') } finally { setSubiendoContrato(false) }
  }

  async function handleEnviar() {
    if (!cliente?.email_contacto) { showToast('Este cliente no tiene email registrado.'); return }
    const supabase = createClient()
    if (action === 'approve') {
      if (!contrato) { showToast('Debes adjuntar el contrato antes de aprobar.'); return }
      try {
        await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: cliente.email_contacto, type: 'aprobacion', data: { monto, dias } }) })
        await supabase.from('applications').update({
          status: 'approved',
          approved_credit_amount: Number(monto),
          approved_credit_days: Number(dias),
          contract_url: contrato,
          reviewed_at: new Date().toISOString()
        }).eq('id', cliente.id)
        setPendientes(prev => prev.filter(c => c.id !== cliente.id))
        setSelected(null); setAction(null); setContrato(null)
        showToast('Aprobación enviada a ' + cliente.email_contacto)
      } catch { showToast('Error al enviar.') }
    } else {
      if (docsRechazo.length === 0) { showToast('Selecciona al menos un documento.'); return }
      try {
        await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: cliente.email_contacto, type: 'rechazo', data: { docs: docsRechazo, motivo } }) })
        await supabase.from('applications').update({ status: 'rejected', rejection_reason: motivo, reviewed_at: new Date().toISOString() }).eq('id', cliente.id)
        setPendientes(prev => prev.filter(c => c.id !== cliente.id))
        setSelected(null); setAction(null)
        showToast('Rechazo notificado a ' + cliente.email_contacto)
      } catch { showToast('Error al enviar.') }
    }
    setDocsRechazo([]); setMotivo('')
  }

  const statusLabel: Record<string, string> = { under_review: 'En revisión', approved: 'Aprobado', rejected: 'Rechazado', draft: 'Borrador' }
  const statusColor: Record<string, string> = { under_review: 'bg-yellow-100 text-yellow-700', approved: 'bg-green-100 text-green-700', rejected: 'bg-red-100 text-red-700', draft: 'bg-gray-100 text-gray-600' }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-8 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={LOGO} alt="Savino del Bene" className="h-10 object-contain" />
            <div>
              <p className="text-sm font-medium text-gray-900">Portal de Crédito</p>
              <p className="text-xs text-gray-500">Panel del Gerente de Crédito</p>
            </div>
          </div>
          <span className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1.5 rounded-full">{pendientes.length} pendiente{pendientes.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-6">
        <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit">
          <button onClick={() => { setTab('pendientes'); setSelected(null) }} className={'px-4 py-2 rounded-lg text-sm font-medium transition-all ' + (tab === 'pendientes' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
            Solicitudes pendientes
            {pendientes.length > 0 && <span className="ml-2 bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full">{pendientes.length}</span>}
          </button>
          <button onClick={() => { setTab('historial'); setSelected(null); setHistorialSelected(null) }} className={'px-4 py-2 rounded-lg text-sm font-medium transition-all ' + (tab === 'historial' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
            Historial
          </button>
        </div>

        {tab === 'pendientes' && (
          <>
            <FiltrosPanel filtros={filtrosPendientes} onChange={(key, value) => setFiltrosPendientes(prev => ({ ...prev, [key]: value }))} onLimpiar={() => setFiltrosPendientes(filtrosVacios)} />

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-4">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-medium">Solicitudes pendientes de revisión</h2>
                <p className="text-xs text-gray-400">{pendientesFiltrados.length} de {pendientes.length} solicitudes</p>
              </div>
              {loading ? (
                <div className="px-6 py-8 text-center text-sm text-gray-400">Cargando...</div>
              ) : pendientesFiltrados.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-gray-400">No hay solicitudes que coincidan con los filtros.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Cliente</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">RFC</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Folio vendedor</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Crédito solicitado</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Vendedor</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Fecha</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendientesFiltrados.map(c => (
                      <tr key={c.id} className={'border-t border-gray-100 ' + (selected === c.id ? 'bg-blue-50' : 'hover:bg-gray-50')}>
                        <td className="px-6 py-3 font-medium">{c.denominacion || 'Sin nombre'}</td>
                        <td className="px-6 py-3 text-gray-500">{c.rfc?.trim() || '—'}</td>
                        <td className="px-6 py-3"><span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{c.vendor_folio || '—'}</span></td>
                        <td className="px-6 py-3 text-gray-500">${Number(c.credit_amount || 0).toLocaleString()} · {c.credit_days} días</td>
                        <td className="px-6 py-3">
                          {c.vendor_info ? <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">{c.vendor_info.nombre_vendedor}</span> : <span className="text-xs text-gray-400">Pendiente</span>}
                        </td>
                        <td className="px-6 py-3 text-gray-500">{c.submitted_at ? new Date(c.submitted_at).toLocaleDateString('es-MX') : '—'}</td>
                        <td className="px-6 py-3">
                          <button onClick={() => { setSelected(c.id); setAction(null); setDocsRechazo([]); setContrato(null); setSeccion('documentos') }} className={'text-xs rounded-lg px-3 py-1.5 font-medium ' + (selected === c.id ? 'bg-gray-900 text-white' : 'border border-gray-200 hover:bg-gray-50')}>
                            {selected === c.id ? 'Revisando' : 'Revisar'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {cliente && (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-medium">Expediente: {cliente.denominacion}</h2>
                    <p className="text-xs text-gray-500 mt-0.5">RFC: {cliente.rfc?.trim()} · Email: <strong>{cliente.email_contacto}</strong> · Folio: <span className="font-mono bg-gray-100 px-1 rounded">{cliente.vendor_folio}</span></p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleDescargarResumenPDF} disabled={generandoPDF} className="text-xs bg-blue-600 text-white rounded-lg px-3 py-2 hover:bg-blue-700 disabled:opacity-50">
                      {generandoPDF ? 'Generando...' : 'Resumen PDF'}
                    </button>
                    <button onClick={handleDescargarZip} disabled={descargando} className="text-xs bg-gray-900 text-white rounded-lg px-3 py-2 hover:bg-gray-700 disabled:opacity-50">{descargando ? 'Generando...' : 'Descargar ZIP'}</button>
                    <button onClick={() => setSelected(null)} className="text-xs border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50">Cerrar</button>
                  </div>
                </div>

                <div className="flex gap-1 p-4 border-b border-gray-100 bg-gray-50 overflow-x-auto">
                  {['documentos', 'facturacion', 'vendedor', 'decision'].map(s => (
                    <button key={s} onClick={() => setSeccion(s)} className={'px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ' + (seccion === s ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700')}>
                      {s === 'documentos' ? 'Documentos' : s === 'facturacion' ? 'Facturación' : s === 'vendedor' ? 'Info Vendedor' : 'Decisión'}
                      {s === 'vendedor' && !cliente.vendor_info && <span className="ml-1 text-yellow-500">●</span>}
                      {s === 'vendedor' && cliente.vendor_info && <span className="ml-1 text-green-500">●</span>}
                    </button>
                  ))}
                </div>

                <div className="p-6">
                  {seccion === 'documentos' && (
                    <div className="grid gap-2">
                      {documentos.map(doc => {
                        const url = cliente.docs_urls?.[doc.id]
                        return (
                          <div key={doc.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2 text-sm">
                            <span>{doc.label}</span>
                            <div className="flex items-center gap-2">
                              {url && <button onClick={() => setPdfVisible(url)} className="text-xs border border-gray-200 bg-white rounded-lg px-2 py-1 hover:bg-gray-100">Ver PDF</button>}
                              <span className={'text-xs px-2 py-1 rounded-full ' + (url ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600')}>{url ? 'Recibido' : 'Pendiente'}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {seccion === 'facturacion' && (
                    <div>
                      {cliente.facturacion ? (
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { label: 'Método de pago', value: cliente.facturacion.metodo_pago },
                            { label: 'Forma de pago', value: cliente.facturacion.forma_pago },
                            { label: 'Uso de CFDI', value: cliente.facturacion.uso_cfdi },
                            { label: 'Régimen Fiscal', value: cliente.facturacion.regimen_fiscal },
                            { label: 'Moneda de facturación', value: cliente.facturacion.moneda },
                            { label: 'Email facturas', value: cliente.facturacion.email_facturas },
                            { label: 'Contacto CxP', value: cliente.facturacion.contacto_cxp },
                            { label: 'Teléfono CxP', value: cliente.facturacion.telefono_cxp },
                            { label: 'Email CxP', value: cliente.facturacion.email_cxp },
                            { label: 'Razón social facturación', value: cliente.facturacion.razon_social_factura },
                            { label: 'Representante Legal', value: cliente.facturacion.representante_legal },
                          ].map(f => (
                            <div key={f.label} className={'bg-gray-50 rounded-lg p-3 ' + (f.label === 'Representante Legal' ? 'col-span-2' : '')}>
                              <p className="text-xs text-gray-500 mb-1">{f.label}</p>
                              <p className="text-sm font-medium">{f.value || '—'}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-sm text-gray-400">El cliente no ha llenado la información de facturación.</div>
                      )}
                    </div>
                  )}

                  {seccion === 'vendedor' && (
                    <div>
                      {cliente.vendor_info ? (
                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { label: 'Vendedor', value: cliente.vendor_info.nombre_vendedor },
                            { label: 'Giro del cliente', value: cliente.vendor_info.giro_cliente },
                            { label: 'Embarques por mes', value: cliente.vendor_info.embarques_mes },
                            { label: 'Tipo de operación', value: cliente.vendor_info.tipo_operacion?.join(', ') },
                            { label: 'Puertos principales', value: cliente.vendor_info.puertos_principales },
                            { label: 'País de origen', value: cliente.vendor_info.origen_pais },
                            { label: 'Puerto de destino', value: cliente.vendor_info.destino_puerto },
                            { label: 'Modalidad', value: cliente.vendor_info.modalidad?.join(', ') },
                            { label: 'Tipo de carga', value: cliente.vendor_info.tipo_carga?.join(', ') },
                            { label: 'Profit estimado', value: (cliente.vendor_info.profit_porcentaje || '') + '% · ' + (cliente.vendor_info.profit_moneda || '') + ' ' + Number(cliente.vendor_info.profit_monto || 0).toLocaleString() },
                          ].map(f => (
                            <div key={f.label} className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">{f.label}</p>
                              <p className="text-sm font-medium">{f.value || '—'}</p>
                            </div>
                          ))}
                          {cliente.vendor_info.manejo_carga && (
                            <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                              <p className="text-xs text-gray-500 mb-1">Manejo de carga</p>
                              <p className="text-sm">{cliente.vendor_info.manejo_carga}</p>
                            </div>
                          )}
                          {cliente.vendor_info.comentarios && (
                            <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                              <p className="text-xs text-gray-500 mb-1">Comentarios</p>
                              <p className="text-sm">{cliente.vendor_info.comentarios}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-sm text-gray-500 mb-2">El vendedor aún no ha llenado el pronóstico.</p>
                          <p className="text-xs text-gray-400">Folio: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{cliente.vendor_folio}</span></p>
                        </div>
                      )}
                    </div>
                  )}

                  {seccion === 'decision' && (
                    <div>
                      {!cliente.vendor_info && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4">
                          <p className="text-sm font-medium text-yellow-700">Falta información del vendedor</p>
                          <p className="text-xs text-yellow-600 mt-1">Folio: <span className="font-mono">{cliente.vendor_folio}</span></p>
                        </div>
                      )}
                      <div className="flex gap-3 mb-4">
                        <button onClick={() => { setAction('approve'); setContrato(null) }} className={'text-sm font-medium rounded-lg px-4 py-2 border ' + (action === 'approve' ? 'bg-green-600 text-white border-green-600' : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100')}>Aprobar solicitud</button>
                        <button onClick={() => setAction('reject')} className={'text-sm font-medium rounded-lg px-4 py-2 border ' + (action === 'reject' ? 'bg-red-600 text-white border-red-600' : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100')}>Rechazar solicitud</button>
                      </div>

                      {action === 'approve' && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                          <p className="text-sm font-medium text-green-700 mb-3">Condiciones de crédito aprobadas</p>
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Monto aprobado (MXN)</label>
                              <input type="number" value={monto} onChange={e => setMonto(e.target.value)} placeholder="500000" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Días de crédito</label>
                              <input type="number" value={dias} onChange={e => setDias(e.target.value)} placeholder="30" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                            </div>
                          </div>
                          <div className="mb-4">
                            <label className="text-xs text-gray-500 block mb-1">Contrato de crédito (PDF) <span className="text-red-500">*</span></label>
                            <input type="file" accept=".pdf" onChange={handleSubirContrato} disabled={subiendoContrato} className="text-sm" />
                            {subiendoContrato && <p className="text-xs text-gray-400 mt-1">Subiendo...</p>}
                            {contrato && <p className="text-xs text-green-600 mt-1">Contrato cargado.</p>}
                          </div>
                          <p className="text-xs text-gray-500 mb-3">Notificación a: <strong>{cliente.email_contacto}</strong></p>
                          <button onClick={handleEnviar} disabled={!contrato} className="bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50">Enviar aprobación al cliente</button>
                        </div>
                      )}

                      {action === 'reject' && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                          <p className="text-sm font-medium text-red-700 mb-3">Documentos con inconsistencia</p>
                          <div className="grid gap-2 mb-4">
                            {documentos.map(doc => (
                              <label key={doc.id} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm cursor-pointer hover:bg-gray-50">
                                <input type="checkbox" checked={docsRechazo.includes(doc.label)} onChange={() => toggleDoc(doc.label)} className="rounded" />
                                {doc.label}
                              </label>
                            ))}
                          </div>
                          <div className="mb-4">
                            <label className="text-xs text-gray-500 block mb-1">Motivo del rechazo</label>
                            <textarea value={motivo} onChange={e => setMotivo(e.target.value)} rows={3} placeholder="Describe la inconsistencia..." className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none" />
                          </div>
                          {docsRechazo.length > 0 && <p className="text-xs text-red-600 mb-3">Seleccionados: {docsRechazo.join(', ')}</p>}
                          <p className="text-xs text-gray-500 mb-3">Notificación a: <strong>{cliente.email_contacto}</strong></p>
                          <button onClick={handleEnviar} className="bg-red-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-red-700">Notificar rechazo al cliente</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'historial' && (
          <>
            <FiltrosPanel filtros={filtrosHistorial} onChange={(key, value) => setFiltrosHistorial(prev => ({ ...prev, [key]: value }))} onLimpiar={() => setFiltrosHistorial(filtrosVacios)} />

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-4">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium">Historial de solicitudes</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Solicitudes aprobadas y rechazadas</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs text-gray-400">{historialFiltrado.length} de {historial.length} solicitudes</p>
                  <button onClick={exportarExcel} className="text-xs bg-green-600 text-white rounded-lg px-3 py-1.5 hover:bg-green-700">
                    Exportar Excel
                  </button>
                </div>
              </div>
              {loadingHistorial ? (
                <div className="px-6 py-8 text-center text-sm text-gray-400">Cargando historial...</div>
              ) : historialFiltrado.length === 0 ? (
                <div className="px-6 py-8 text-center text-sm text-gray-400">{historial.length === 0 ? 'No hay solicitudes en el historial.' : 'No hay solicitudes que coincidan con los filtros.'}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Cliente</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">RFC</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Folio</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Crédito aprobado</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Estado</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Fecha resolución</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Contrato firmado</th>
                      <th className="text-left px-6 py-3 text-xs text-gray-500 font-medium">Expediente</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historialFiltrado.map(c => (
                      <tr key={c.id} className={'border-t border-gray-100 ' + (historialSelected === c.id ? 'bg-blue-50' : 'hover:bg-gray-50')}>
                        <td className="px-6 py-3 font-medium">{c.denominacion || 'Sin nombre'}</td>
                        <td className="px-6 py-3 text-gray-500">{c.rfc?.trim() || '—'}</td>
                        <td className="px-6 py-3"><span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{c.vendor_folio || '—'}</span></td>
                        <td className="px-6 py-3 text-gray-500">${Number(c.approved_credit_amount || 0).toLocaleString()} · {c.approved_credit_days || 0} días</td>
                        <td className="px-6 py-3"><span className={'text-xs px-2 py-1 rounded-full ' + (statusColor[c.status] || 'bg-gray-100 text-gray-600')}>{statusLabel[c.status] || c.status}</span></td>
                        <td className="px-6 py-3 text-gray-500">{c.reviewed_at ? new Date(c.reviewed_at).toLocaleDateString('es-MX') : '—'}</td>
                        <td className="px-6 py-3">
                          {c.signed_contract_url ? <a href={c.signed_contract_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline hover:text-blue-800">Ver contrato</a> : <span className="text-xs text-gray-400">Pendiente</span>}
                        </td>
                        <td className="px-6 py-3">
                          <button onClick={() => setHistorialSelected(historialSelected === c.id ? null : c.id)} className={'text-xs rounded-lg px-3 py-1.5 font-medium ' + (historialSelected === c.id ? 'bg-gray-900 text-white' : 'border border-gray-200 hover:bg-gray-50')}>
                            {historialSelected === c.id ? 'Cerrar' : 'Ver expediente'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {clienteHistorial && (
              <ExpedienteDetalle cliente={clienteHistorial} onClose={() => setHistorialSelected(null)} />
            )}
          </>
        )}
      </div>

      {pdfVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-4/5 h-4/5 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-sm font-medium">Vista previa del documento</h3>
              <div className="flex items-center gap-2">
                <a href={pdfVisible} target="_blank" rel="noreferrer" className="text-xs border border-gray-200 rounded-lg px-3 py-1 hover:bg-gray-50">Abrir en nueva pestaña</a>
                <button onClick={() => setPdfVisible(null)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
            </div>
            <iframe src={pdfVisible} className="flex-1 w-full" title="Vista previa PDF" />
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 right-6 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg">{toast}</div>}
    </div>
  )
}
