import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { to, type, data } = await request.json()

    const RESEND_API_KEY = process.env.RESEND_API_KEY

    let subject = ''
    let html = ''

    if (type === 'aprobacion') {
      subject = 'SBM — Tu línea de crédito fue aprobada'
      html = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <h2 style="color:#111">Tu solicitud fue aprobada</h2>
          <p>Estimado cliente,</p>
          <p>Tu solicitud de línea de crédito ha sido <strong>aprobada</strong>:</p>
          <div style="background:#f5f5f5;border-radius:8px;padding:16px;margin:16px 0">
            <p style="margin:4px 0"><strong>Monto aprobado:</strong> $${Number(data.monto).toLocaleString()} MXN</p>
            <p style="margin:4px 0"><strong>Días de crédito:</strong> ${data.dias} días</p>
          </div>
          <p>Adjunto encontrarás el contrato para tu revisión y firma.</p>
          <p>Saludos,<br><strong>Savino del Bene México</strong></p>
        </div>
      `
    } else {
      subject = 'SBM — Tu solicitud requiere correcciones'
      html = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <h2 style="color:#111">Tu solicitud requiere correcciones</h2>
          <p>Estimado cliente,</p>
          <p>Encontramos inconsistencias en los siguientes documentos:</p>
          <div style="background:#fff3f3;border-radius:8px;padding:16px;margin:16px 0">
            <p style="margin:4px 0"><strong>Documentos:</strong> ${data.docs.join(', ')}</p>
            <p style="margin:4px 0"><strong>Motivo:</strong> ${data.motivo}</p>
          </div>
          <p>Por favor corrige los documentos y vuelve a enviar tu expediente.</p>
          <p>Saludos,<br><strong>Savino del Bene México</strong></p>
        </div>
      `
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'SBM Portal <onboarding@resend.dev>',
        to,
        subject,
        html,
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: err }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: 'Error al enviar email' }, { status: 500 })
  }
}
