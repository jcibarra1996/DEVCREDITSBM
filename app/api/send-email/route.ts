export const runtime = 'nodejs'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { to, type, data } = await request.json()

    let subject = ''
    let html = ''

    if (type === 'aprobacion') {
      subject = 'SBM — Tu línea de crédito fue pre-aprobada'
      html = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <img src="https://i.imgur.com/JJTbpFw.png" style="height:48px;margin-bottom:24px" />
          <h2 style="color:#111">Tu solicitud fue pre-aprobada</h2>
          <p>Estimado cliente,</p>
          <p>Tu solicitud de línea de crédito ha sido <strong>pre-aprobada</strong>:</p>
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:16px 0">
            <p style="margin:4px 0"><strong>Monto aprobado:</strong> $${Number(data.monto).toLocaleString()} MXN</p>
            <p style="margin:4px 0"><strong>Días de crédito:</strong> ${data.dias} días</p>
          </div>
          <p>Ingresa al portal para descargar y firmar tu contrato.</p>
          <p>Saludos,<br><strong>Savino del Bene México</strong></p>
        </div>
      `
    } else {
      subject = 'SBM — Tu solicitud requiere correcciones'
      html = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <img src="https://i.imgur.com/JJTbpFw.png" style="height:48px;margin-bottom:24px" />
          <h2 style="color:#111">Tu solicitud requiere correcciones</h2>
          <p>Estimado cliente,</p>
          <p>Encontramos inconsistencias en los siguientes documentos:</p>
          <div style="background:#fff3f3;border:1px solid #fecaca;border-radius:8px;padding:16px;margin:16px 0">
            <p style="margin:4px 0"><strong>Documentos:</strong> ${data.docs.join(', ')}</p>
            ${data.motivo ? `<p style="margin:4px 0"><strong>Motivo:</strong> ${data.motivo}</p>` : ''}
          </div>
          <p>Por favor corrige los documentos y vuelve a enviar tu expediente en el portal.</p>
          <p>Saludos,<br><strong>Savino del Bene México</strong></p>
        </div>
      `
    }

    const GMAIL_USER = process.env.GMAIL_USER
    const GMAIL_PASS = process.env.GMAIL_PASS

    const nodemailer = require('nodemailer')
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_PASS,
      },
    })

    await transporter.sendMail({
      from: `"SBM Portal de Crédito" <${GMAIL_USER}>`,
      to,
      subject,
      html,
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error enviando email:', error)
    return NextResponse.json({ error: 'Error al enviar email' }, { status: 500 })
  }
}
