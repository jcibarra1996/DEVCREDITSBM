export const runtime = 'nodejs'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { to, type, data } = await request.json()
    console.log('Email request recibido:', { to, type })

    const GMAIL_USER = process.env.GMAIL_USER
    const GMAIL_PASS = process.env.GMAIL_PASS
    console.log('Credenciales:', { user: GMAIL_USER, passLength: GMAIL_PASS?.length })

    let subject = ''
    let html = ''

    if (type === 'aprobacion') {
      subject = 'SBM — Tu línea de crédito fue pre-aprobada'
      html = `<p>Monto: $${Number(data.monto).toLocaleString()} MXN · ${data.dias} días</p>`
    } else {
      subject = 'SBM — Tu solicitud requiere correcciones'
      html = `<p>Documentos: ${data.docs.join(', ')}</p>`
    }

    const nodemailer = require('nodemailer')
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_PASS,
      },
    })

    console.log('Intentando enviar a:', to)
    const result = await transporter.sendMail({
      from: `"SBM Portal de Crédito" <${GMAIL_USER}>`,
      to,
      subject,
      html,
    })
    console.log('Email enviado:', result.messageId)

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('Error enviando email:', error?.message, error?.code)
    return NextResponse.json({ error: error?.message || 'Error al enviar email' }, { status: 500 })
  }
}
