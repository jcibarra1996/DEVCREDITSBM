// app/api/docusign/send/route.ts
export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

function pemToBuffer(pem: string): ArrayBuffer {
  const base64 = pem
    .replace(/-----BEGIN RSA PRIVATE KEY-----/, '')
    .replace(/-----END RSA PRIVATE KEY-----/, '')
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s/g, '')
  const binary = atob(base64)
  const buffer = new ArrayBuffer(binary.length)
  const view = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) view[i] = binary.charCodeAt(i)
  return buffer
}

async function getDocuSignToken(): Promise<string> {
  const integrationKey = process.env.DOCUSIGN_INTEGRATION_KEY!
  const userId = process.env.DOCUSIGN_USER_ID!
  const privateKey = process.env.DOCUSIGN_PRIVATE_KEY!.replace(/\\n/g, '\n')

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToBuffer(privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const now = Math.floor(Date.now() / 1000)
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({
    iss: integrationKey,
    sub: userId,
    aud: 'account-d.docusign.com',
    iat: now,
    exp: now + 3600,
    scope: 'signature impersonation'
  }))

  const signingInput = `${header}.${payload}`
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  )

  const jwt = `${signingInput}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`

  const res = await fetch('https://account-d.docusign.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(`DocuSign auth error: ${JSON.stringify(err)}`)
  }

  const data = await res.json()
  return data.access_token
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      applicationId,
      denominacion,
      representanteLegal,
      domicilioCliente,
      montoCreditoNum,
      diasCreditoNumero,
      diasCreditoLetra,
      diaFirma,
      mesFirma,
      anioFirma,
      emailCliente,
      nombreCliente,
    } = body

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const pdfRes = await fetch(`${baseUrl}/api/docusign/generate-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        denominacion,
        representanteLegal,
        domicilioCliente,
        montoCreditoNum,
        diasCreditoNumero,
        diasCreditoLetra,
        diaFirma,
        mesFirma,
        anioFirma,
      })
    })

    if (!pdfRes.ok) {
      const err = await pdfRes.json()
      throw new Error(`Error generando PDF: ${err.error}`)
    }

    const { pdfBase64 } = await pdfRes.json()

    const token = await getDocuSignToken()
    const accountId = process.env.DOCUSIGN_ACCOUNT_ID!
    const baseUri = 'https://demo.docusign.net/restapi'

    const envelope = {
      emailSubject: `Contrato de Crédito — Savino del Bene México`,
      emailBlurb: `Estimado/a ${nombreCliente}, le compartimos el contrato de condiciones de pago diferido para su firma.`,
      documents: [{
        documentBase64: pdfBase64,
        name: `Contrato_Credito_${denominacion}.pdf`,
        fileExtension: 'pdf',
        documentId: '1'
      }],
      recipients: {
        signers: [{
          email: emailCliente,
          name: nombreCliente,
          recipientId: '1',
          routingOrder: '1',
          tabs: {
            signHereTabs: [{
              pageNumber: '12',
              xPosition: '330',
              yPosition: '620',
              documentId: '1',
              recipientId: '1'
            }]
          }
        }]
      },
      status: 'sent'
    }

    const envelopeRes = await fetch(
      `${baseUri}/v2.1/accounts/${accountId}/envelopes`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(envelope)
      }
    )

    if (!envelopeRes.ok) {
      const err = await envelopeRes.json()
      throw new Error(`DocuSign envelope error: ${JSON.stringify(err)}`)
    }

    const { envelopeId } = await envelopeRes.json()

    const supabase = createClient()
    await supabase
      .from('applications')
      .update({
        docusign_envelope_id: envelopeId,
        docusign_status: 'sent',
        contrato_enviado_at: new Date().toISOString()
      })
      .eq('id', applicationId)

    return NextResponse.json({
      success: true,
      envelopeId,
      message: `Contrato enviado a ${emailCliente}`
    })

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error desconocido'
    console.error('DocuSign send error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
