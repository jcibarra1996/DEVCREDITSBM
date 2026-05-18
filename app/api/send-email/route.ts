export const runtime = 'nodejs'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { to, type, data } = await request.json()

    let subject = ''
    let html = ''

    if (type === 'aprobacion') {
      subject = 'SBM — Tu línea de crédito fue pre-aprobada'
      html = `<p>Monto aprobado: <strong>$${Number(data.monto).toLocaleString()} MXN</strong> · <strong>${data.dias} días</strong> de crédito.</p>`
    } else {
      subject = 'SBM — Tu solicitud requiere correcciones'
      html = `<p>Documentos con inconsistencia: ${data.docs.join(', ')}</p>${data.motivo ? `<p>Motivo: ${data.motivo}</p>` : ''}`
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'SBM Portal de Crédito <onboarding@resend.dev>',
        to,
        subject,
        html,
      }),
    })

    const result = await res.json()

    if (!res.ok) {
      console.error('Resend error:', result)
      return NextResponse.json({ error: result }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('Error enviando email:', error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}
