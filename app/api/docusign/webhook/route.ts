// app/api/docusign/webhook/route.ts
export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''
    let envelopeId = ''
    let status = ''

    if (contentType.includes('application/json')) {
      const body = await req.json()
      envelopeId = body.envelopeId || body.data?.envelopeId || ''
      status = body.status || body.data?.envelopeSummary?.status || ''
    } else {
      const text = await req.text()
      envelopeId = text.match(/<EnvelopeID>([^<]+)<\/EnvelopeID>/i)?.[1] || ''
      status = text.match(/<Status>([^<]+)<\/Status>/i)?.[1] || ''
    }

    if (!envelopeId || !status) {
      return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 })
    }

    const statusMap: Record<string, string> = {
      sent: 'sent',
      delivered: 'delivered',
      completed: 'signed',
      declined: 'declined',
      voided: 'voided'
    }

    const internalStatus = statusMap[status.toLowerCase()] || status.toLowerCase()

    const supabase = createClient()
    const { data } = await supabase
      .from('applications')
      .update({
        docusign_status: internalStatus,
        ...(internalStatus === 'signed' && {
          contrato_firmado_at: new Date().toISOString(),
          status: 'approved'
        })
      })
      .eq('docusign_envelope_id', envelopeId)
      .select('id, denominacion, email_contacto')
      .single()

    if (internalStatus === 'signed' && data) {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
      await fetch(`${baseUrl}/api/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'juancarlos.ibarra@savinodelbene.com',
          type: 'contrato_firmado',
          data: { cliente: data.denominacion, applicationId: data.id }
        })
      }).catch(console.error)

      await fetch(`${baseUrl}/api/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: data.email_contacto,
          type: 'confirmacion_firma',
          data: { cliente: data.denominacion }
        })
      }).catch(console.error)
    }

    return NextResponse.json({ success: true, envelopeId, status: internalStatus })

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error desconocido'
    console.error('Webhook error:', message)
    return NextResponse.json({ received: true })
  }
}
