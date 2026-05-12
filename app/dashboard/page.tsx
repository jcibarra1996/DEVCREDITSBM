'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

const LOGO = 'https://i.imgur.com/JJTbpFw.png'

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

const formatos = [
  { id: 'nda', label: 'Formato NDA (Acuerdo de Confidencialidad)' },
  { id: 'buro', label: 'Formato Autorización Buró de Crédito' },
  { id: 'consignee', label: 'Carta Consignee' },
]

const statusConfig: Record<string, { label: string; color: string }> = {
  draft: { label: 'Borrador', color: 'bg-gray-100 text-gray-600' },
  under_review: { label: 'En revisión', color: 'bg-yellow-100 text-yellow-700' },
  approved: { label: 'Aprobado', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rechazado — Pendiente de corrección', color: 'bg-red-100 text-red-700' },
}

export default function DashboardPage() {
  const [vista, setVista] = useState('identificacion')
  const [paso, setPaso] = useState(1)
  const [archivos, setArchivos] = useState<Record<string, { nombre: string; url: string }>>({})
  const [toast, setToast] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [status, setStatus] = useState('draft')
  const [subiendo, setSubiendo] = useState<string | null>(null)
  const [applicationId, setApplicationId] = useState<string | null>(null)
  const [contractUrl, setContractUrl] = useState<string | null>(null)
  const [signedContract, setSignedContract] = useState<{ nombre: string; url: string } | null>(null)
  const [subiendoFirma, setSubiendoFirma] = useState(false)
  const [firmaEnviada, setFirmaEnviada] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [credenciales, setCredenciales] = useState({ rfc: '', email: '' })
  const [credError, setCredError] = useState('')
  const [form, setForm] = useState({
    denominacion: '',
    representante: '',
    rfc: '',
    email: '',
    monto: '',
    dias: '',
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (applicationId) {
      const interval = setInterval(async () => {
        const supabase = createClient()
        const { data } = await supabase
          .from('applications')
          .select('status, contract_url')
          .eq('id', applicationId)
          .single()
        if (data) {
          setStatus(data.status)
          if (data.contract_url && !contractUrl) {
            setContractUrl(data.contract_url)
            setPaso(3)
          }
          if (data.status === 'rejected') {
            setEnviado(false)
            setPaso(2)
          }
        }
      }, 5000)
      return () => clearInterval(interval)
    }
  }, [applicationId, contractUrl])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  async function handleBuscarSolicitud() {
    if (!credenciales.rfc.trim() || !credenciales.email.trim()) {
      setCredError('Ingresa tu RFC y correo electrónico.')
      return
    }
    setBuscando(true)
    setCredError('')
    try {
      const supabase = createClient()
      const { data: todos } = await supabase
        .from('applications')
        .select('*')
        .order('created_at', { ascending: false })

      const data = todos?.find((r: any) =>
        r.rfc?.trim().toUpperCase() === credenciales.rfc.trim().toUpperCase() &&
        r.email_contacto?.toLowerCase() === credenciales.email.trim().toLowerCase()
      ) || null

      if (!data) {
        setCredError('No encontramos una solicitud con esos datos. Verifica tu RFC y correo.')
        return
      }

      setApplicationId(data.id)
      setStatus(data.status)
      setForm({
        denominacion: data.denominacion || '',
        representante: data.representante || '',
        rfc: data.rfc?.trim() || '',
        email: data.email_contacto || '',
        monto: String(data.credit_amount || ''),
        dias: String(data.credit_days || ''),
      })

      if (data.contract_url) setContractUrl(data.contract_url)
      if (data.signed_contract_url) setFirmaEnviada(true)

      if (data.signed_contract_url) {
        setPaso(4)
        setFirmaEnviada(true)
      } else if (data.contract_url) {
        setPaso(3)
      } else if (data.status === 'under_review') {
        setPaso(2)
        setEnviado(true)
      } else if (data.status === 'rejected') {
        setPaso(2)
        setEnviado(false)
      } else {
        setPaso(2)
      }

      setVista('solicitud')
    } catch (err) {
      setCredError('Error al buscar. Intenta de nuevo.')
    } finally {
      setBuscando(false)
    }
  }

  function handleFormChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setFormErrors(prev => ({ ...prev, [e.target.name]: '' }))
  }

  function validarPaso1() {
    const errors: Record<string, string> = {}
    if (!form.denominacion.trim()) errors.denominacion = 'Campo requerido'
    if (!form.representante.trim()) errors.representante = 'Campo requerido'
    if (!form.rfc.trim()) errors.rfc = 'Campo requerido'
    else if (form.rfc.trim().length < 12) errors.rfc = 'RFC inválido'
    if (!form.email.trim()) errors.email = 'Campo requerido'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Email inválido'
    if (!form.monto.trim()) errors.monto = 'Campo requerido'
    if (!form.dias.trim()) errors.dias = 'Campo requerido'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleArchivo(id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') { showToast('Solo se aceptan archivos PDF.'); return }
    if (file.size > 5 * 1024 * 1024) { showToast('El archivo no debe superar 5MB.'); return }
    setSubiendo(id)
    try {
      const supabase = createClient()
      const fileName = id + '_' + Date.now() + '.pdf'
      const { error: uploadError } = await supabase.storage
        .from('expedientes')
        .upload(fileName, file, { contentType: 'application/pdf' })
      if (uploadError) throw uploadError
      const { data: urlData } = supabase.storage.from('expedientes').getPublicUrl(fileName)
      setArchivos(prev => ({ ...prev, [id]: { nombre: file.name, url: urlData.publicUrl } }))
      showToast('Archivo cargado: ' + file.name)
    } catch (err) {
      showToast('Error al subir archivo. Intenta de nuevo.')
    } finally {
      setSubiendo(null)
    }
  }

  async function handleEnviar() {
    const subidos = Object.keys(archivos).length
    if (subidos < documentos.length) {
      showToast('Debes subir los ' + documentos.length + ' documentos antes de enviar.')
      return
    }
    try {
      const supabase = createClient()
      const docsUrls: Record<string, string> = {}
      documentos.forEach(doc => {
        if (archivos[doc.id]?.url) docsUrls[doc.id] = archivos[doc.id].url
      })
      if (applicationId) {
        await supabase.from('applications').update({
          status: 'under_review',
          docs_urls: docsUrls,
          submitted_at: new Date().toISOString(),
        }).eq('id', applicationId)
      } else {
        const { data, error } = await supabase
          .from('applications')
          .insert({
            status: 'under_review',
            credit_amount: Number(form.monto),
            credit_days: Number(form.dias),
            email_contacto: form.email,
            denominacion: form.denominacion,
            representante: form.representante,
            rfc: form.rfc.trim(),
            docs_urls: docsUrls,
            submitted_at: new Date().toISOString(),
          })
          .select()
          .single()
        if (error) throw error
        setApplicationId(data.id)
      }
      setEnviado(true)
      setStatus('under_review')
      showToast('Expediente enviado. Recibirás actualizaciones en ' + form.email)
    } catch (err) {
      showToast('Error al enviar. Intenta de nuevo.')
    }
  }

  async function handleSubirFirma(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') { showToast('Solo se aceptan archivos PDF.'); return }
    if (file.size > 5 * 1024 * 1024) { showToast('El archivo no debe superar 5MB.'); return }
    setSubiendoFirma(true)
    try {
      const supabase = createClient()
      const fileName = 'firmado_' + applicationId + '_' + Date.now() + '.pdf'
      const { error: uploadError } = await supabase.storage
        .from('expedientes')
        .upload(fileName, file, { contentType: 'application/pdf' })
      if (uploadError) throw uploadError
      const { data: urlData } = supabase.storage.from('expedientes').getPublicUrl(fileName)
      setSignedContract({ nombre: file.name, url: urlData.publicUrl })
      showToast('Contrato firmado cargado.')
    } catch (err) {
      showToast('Error al subir el contrato firmado.')
    } finally {
      setSubiendoFirma(false)
    }
  }

  async function handleEnviarFirma() {
    if (!signedContract) { showToast('Debes subir el contrato firmado primero.'); return }
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('applications')
        .update({ signed_contract_url: signedContract.url })
        .eq('id', applicationId)
      if (error) throw error
      setFirmaEnviada(true)
      setPaso(4)
      showToast('Contrato firmado enviado correctamente.')
    } catch (err) {
      showToast('Error al enviar contrato firmado.')
    }
  }

  const subidos = Object.keys(archivos).length

  const PasoIndicador = () => (
    <div className="flex items-center gap-2 mb-8 overflow-x-auto">
      {[{ n: 1, label: 'Datos' }, { n: 2, label: 'Expediente' }, { n: 3, label: 'Contrato' }, { n: 4, label: 'Firma' }].map((s, i, arr) => (
        <div key={s.n} className="flex items-center gap-2 flex-shrink-0">
          <div className={'flex items-center gap-2 text-sm font-medium ' + (paso === s.n ? 'text-gray-900' : 'text-gray-400')}>
            <span className={'w-6 h-6 rounded-full flex items-center justify-center text-xs ' + (paso >= s.n ? 'bg-gray-900 text-white' : 'bg-gray-200 text-gray-500')}>{s.n}</span>
            {s.label}
          </div>
          {i < arr.length - 1 && <div className="w-8 h-px bg-gray-200" />}
        </div>
      ))}
    </div>
  )

  if (vista === 'identificacion') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="bg-white border border-gray-200 rounded-xl w-full max-w-md overflow-hidden">
          <div className="px-6 py-6 border-b border-gray-100 flex flex-col items-center">
            <img src={LOGO} alt="Savino del Bene" className="h-12 object-contain mb-3" />
            <p className="text-xs text-gray-500">Portal de Crédito</p>
          </div>
          <div className="p-6 grid gap-4">
            <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
              <p className="text-xs text-blue-700">¿Ya tienes una solicitud en proceso? Ingresa tu RFC y correo para continuar donde lo dejaste.</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">RFC de la empresa</label>
              <input value={credenciales.rfc} onChange={e => setCredenciales(prev => ({ ...prev, rfc: e.target.value }))} placeholder="EMP900101ABC" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none uppercase" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Correo electrónico</label>
              <input type="email" value={credenciales.email} onChange={e => setCredenciales(prev => ({ ...prev, email: e.target.value }))} placeholder="contacto@empresa.com" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
            </div>
            {credError && <p className="text-xs text-red-500">{credError}</p>}
            <button onClick={handleBuscarSolicitud} disabled={buscando} className="w-full bg-gray-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-700 disabled:opacity-50">
              {buscando ? 'Buscando...' : 'Continuar solicitud existente'}
            </button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
              <div className="relative flex justify-center"><span className="bg-white px-3 text-xs text-gray-400">o</span></div>
            </div>
            <button onClick={() => { setVista('solicitud'); setPaso(1) }} className="w-full border border-gray-200 text-gray-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50">
              Nueva solicitud de crédito
            </button>
          </div>
        </div>
        {toast && <div className="fixed bottom-6 right-6 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg">{toast}</div>}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <img src={LOGO} alt="Savino del Bene" className="h-10 object-contain" />
            <div>
              <p className="text-sm font-medium text-gray-900">Portal de Crédito</p>
              <p className="text-xs text-gray-500">Solicitud de línea de crédito</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={'text-xs px-3 py-1.5 rounded-full font-medium ' + (statusConfig[status]?.color || 'bg-gray-100 text-gray-600')}>
              {statusConfig[status]?.label || status}
            </span>
            <button onClick={() => setVista('identificacion')} className="text-xs text-gray-400 hover:text-gray-600 underline">Salir</button>
          </div>
        </div>

        <PasoIndicador />

        {paso === 1 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-medium text-gray-900">Datos de la empresa</h2>
              <p className="text-xs text-gray-500 mt-0.5">Completa la información antes de subir documentos</p>
            </div>
            <div className="p-6 grid gap-4">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Denominación Social <span className="text-red-500">*</span></label>
                <input name="denominacion" value={form.denominacion} onChange={handleFormChange} placeholder="Empresa SA de CV" className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ' + (formErrors.denominacion ? 'border-red-300' : 'border-gray-200')} />
                {formErrors.denominacion && <p className="text-xs text-red-500 mt-1">{formErrors.denominacion}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Nombre del Representante Legal <span className="text-red-500">*</span></label>
                <input name="representante" value={form.representante} onChange={handleFormChange} placeholder="Juan Pérez López" className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ' + (formErrors.representante ? 'border-red-300' : 'border-gray-200')} />
                {formErrors.representante && <p className="text-xs text-red-500 mt-1">{formErrors.representante}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">RFC <span className="text-red-500">*</span></label>
                <input name="rfc" value={form.rfc} onChange={handleFormChange} placeholder="EMP900101ABC" className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none uppercase ' + (formErrors.rfc ? 'border-red-300' : 'border-gray-200')} />
                {formErrors.rfc && <p className="text-xs text-red-500 mt-1">{formErrors.rfc}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Correo para recibir actualizaciones <span className="text-red-500">*</span></label>
                <input name="email" type="email" value={form.email} onChange={handleFormChange} placeholder="contacto@empresa.com" className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ' + (formErrors.email ? 'border-red-300' : 'border-gray-200')} />
                {formErrors.email && <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>}
                <p className="text-xs text-gray-400 mt-1">A este correo se enviarán las notificaciones</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Crédito solicitado (MXN) <span className="text-red-500">*</span></label>
                  <input name="monto" type="number" value={form.monto} onChange={handleFormChange} placeholder="500000" className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ' + (formErrors.monto ? 'border-red-300' : 'border-gray-200')} />
                  {formErrors.monto && <p className="text-xs text-red-500 mt-1">{formErrors.monto}</p>}
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Días de crédito solicitados <span className="text-red-500">*</span></label>
                  <select name="dias" value={form.dias} onChange={handleFormChange} className={'w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ' + (formErrors.dias ? 'border-red-300' : 'border-gray-200')}>
                    <option value="">Selecciona</option>
                    <option value="30">30 días</option>
                    <option value="45">45 días</option>
                    <option value="60">60 días</option>
                    <option value="90">90 días</option>
                    <option value="120">120 días</option>
                  </select>
                  {formErrors.dias && <p className="text-xs text-red-500 mt-1">{formErrors.dias}</p>}
                </div>
              </div>
              <button onClick={() => { if (validarPaso1()) setPaso(2) }} className="w-full bg-gray-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-700 mt-2">
                Continuar al expediente →
              </button>
            </div>
          </div>
        )}

        {paso === 2 && (
          <>
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-gray-400">Empresa:</span> <span className="font-medium">{form.denominacion}</span></div>
                <div><span className="text-gray-400">Representante:</span> <span className="font-medium">{form.representante}</span></div>
                <div><span className="text-gray-400">RFC:</span> <span className="font-medium">{form.rfc}</span></div>
                <div><span className="text-gray-400">Email:</span> <span className="font-medium">{form.email}</span></div>
                <div><span className="text-gray-400">Crédito:</span> <span className="font-medium">${Number(form.monto).toLocaleString()} MXN · {form.dias} días</span></div>
              </div>
              {!enviado && <button onClick={() => setPaso(1)} className="text-xs text-gray-400 hover:text-gray-600 mt-2 underline">Editar datos</button>}
            </div>

            {status === 'rejected' && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
                <p className="text-sm font-medium text-red-700">Solicitud rechazada — Correcciones necesarias</p>
                <p className="text-xs text-red-600 mt-1">Revisa el correo con el detalle de las correcciones, sube los documentos correctos y vuelve a enviar.</p>
              </div>
            )}

            {enviado && status === 'under_review' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4">
                <p className="text-sm font-medium text-yellow-700">Expediente en revisión</p>
                <p className="text-xs text-yellow-600 mt-1">Tu expediente fue enviado. Cuando el gerente lo apruebe aparecerá el contrato aquí. Esta página se actualiza automáticamente cada 5 segundos.</p>
              </div>
            )}

            {!enviado && (
              <>
                <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Progreso del expediente</p>
                    <p className="text-xs text-gray-500 mt-0.5">{subidos} de {documentos.length} documentos cargados</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gray-900 rounded-full transition-all" style={{ width: (subidos / documentos.length * 100) + '%' }} />
                    </div>
                    <span className="text-xs font-medium">{Math.round(subidos / documentos.length * 100)}%</span>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-sm font-medium">Formatos obligatorios para descargar</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Descarga, llena y súbelos en la sección de documentos</p>
                  </div>
                  <div className="p-4 grid gap-3">
                    {formatos.map(f => (
                      <div key={f.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                        <span className="text-sm text-gray-700">{f.label}</span>
                        <button onClick={() => showToast('Descargando ' + f.label + '...')} className="text-xs bg-gray-900 text-white rounded-lg px-3 py-1.5 hover:bg-gray-700">Descargar</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-sm font-medium">Documentos requeridos</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Solo se aceptan archivos PDF de máximo 5MB</p>
                  </div>
                  <div className="p-4 grid gap-3">
                    {documentos.map(doc => (
                      <div key={doc.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                        <div>
                          <p className="text-sm text-gray-700">{doc.label}</p>
                          {archivos[doc.id] && <p className="text-xs text-gray-400 mt-0.5">{archivos[doc.id].nombre}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={'text-xs px-2 py-1 rounded-full ' + (archivos[doc.id] ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                            {archivos[doc.id] ? 'Cargado' : 'Pendiente'}
                          </span>
                          <label className={'text-xs border border-gray-200 bg-white rounded-lg px-3 py-1.5 cursor-pointer hover:bg-gray-100 ' + (subiendo === doc.id ? 'opacity-50' : '')}>
                            {subiendo === doc.id ? 'Subiendo...' : archivos[doc.id] ? 'Cambiar' : 'Subir PDF'}
                            <input type="file" accept=".pdf" className="hidden" onChange={e => handleArchivo(doc.id, e)} disabled={subiendo === doc.id} />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button onClick={handleEnviar} disabled={enviado} className="w-full bg-gray-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-gray-700 disabled:opacity-50">
                  Enviar expediente para revisión
                </button>
              </>
            )}
          </>
        )}

        {paso === 3 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-medium text-gray-900">Paso 3 — Descarga tu contrato de crédito</h2>
              <p className="text-xs text-gray-500 mt-0.5">Descarga el contrato, fírmalo y súbelo en el siguiente paso.</p>
            </div>
            <div className="p-6">
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
                <p className="text-sm font-medium text-green-700 mb-2">¡Felicidades! Su crédito ha sido pre-aprobado</p>
                <p className="text-xs text-green-700 leading-relaxed mb-3">Dicho beneficio será formalizado una vez que cargue a este portal el contrato firmado por su Representante Legal en tinta azul, y el mismo sea compartido en físico a Savino del Bene México a la siguiente dirección:</p>
                <div className="bg-white border border-green-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-700 leading-relaxed">Av. Insurgentes Sur 800, Piso 15, Colonia Del Valle, Alcaldía Benito Juárez, Ciudad de México, CP 03100, México</p>
                </div>
              </div>
              <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-4 mb-6">
                <div>
                  <p className="text-sm font-medium text-gray-900">Contrato de crédito</p>
                  <p className="text-xs text-gray-500 mt-0.5">Generado por Savino del Bene México</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => window.open(contractUrl || '', '_blank')} className="text-xs border border-gray-200 bg-white rounded-lg px-3 py-2 hover:bg-gray-100">Ver PDF</button>
                  <a href={contractUrl || ''} download className="text-xs bg-gray-900 text-white rounded-lg px-3 py-2 hover:bg-gray-700">Descargar</a>
                </div>
              </div>
              <button onClick={() => setPaso(4)} className="w-full bg-gray-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-gray-700">
                Continuar — Subir contrato firmado →
              </button>
            </div>
          </div>
        )}

        {paso === 4 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-medium text-gray-900">Paso 4 — Sube el contrato firmado</h2>
              <p className="text-xs text-gray-500 mt-0.5">Firma el contrato y súbelo en formato PDF para completar el proceso.</p>
            </div>
            <div className="p-6">
              {firmaEnviada ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
                  <p className="text-sm font-medium text-green-700 mb-2">Proceso completado</p>
                  <p className="text-xs text-green-600">Tu contrato firmado fue recibido. El equipo de Savino del Bene México se pondrá en contacto contigo para los siguientes pasos.</p>
                </div>
              ) : (
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                    <p className="text-sm font-medium text-blue-700 mb-1">Instrucciones</p>
                    <ol className="text-xs text-blue-600 space-y-1 list-decimal list-inside">
                      <li>Descarga el contrato del paso anterior si aún no lo tienes</li>
                      <li>Fírmalo con el Representante Legal en tinta azul</li>
                      <li>Escanéalo en formato PDF</li>
                      <li>Súbelo aquí</li>
                    </ol>
                  </div>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                    <label className="text-xs text-gray-500 block mb-2">Contrato firmado (PDF, máximo 5MB)</label>
                    <label className={'text-xs border border-gray-200 bg-white rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-100 inline-block ' + (subiendoFirma ? 'opacity-50' : '')}>
                      {subiendoFirma ? 'Subiendo...' : signedContract ? 'Cambiar archivo' : 'Seleccionar PDF firmado'}
                      <input type="file" accept=".pdf" className="hidden" onChange={handleSubirFirma} disabled={subiendoFirma} />
                    </label>
                    {signedContract && <p className="text-xs text-green-600 mt-2">Archivo listo: {signedContract.nombre}</p>}
                  </div>
                  <button onClick={handleEnviarFirma} disabled={!signedContract} className="w-full bg-gray-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-gray-700 disabled:opacity-50">
                    Enviar contrato firmado
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {toast && <div className="fixed bottom-6 right-6 bg-gray-900 text-white text-sm px-4 py-3 rounded-xl shadow-lg">{toast}</div>}
    </div>
  )
}
