import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { messages, paso, form } = await req.json()

    const systemPrompt = `Eres un asistente virtual del Portal de Crédito de Savino del Bene México. 
Tu función es guiar al cliente paso a paso en su solicitud de línea de crédito y resolver sus dudas.

Contexto actual del cliente:
- Paso actual: ${paso} de 5
- ${paso === 1 ? 'Está llenando sus datos generales de empresa' : ''}
- ${paso === 2 ? 'Está llenando su información de facturación' : ''}
- ${paso === 3 ? 'Está subiendo su expediente de documentos' : ''}
- ${paso === 4 ? 'Está descargando su contrato de crédito' : ''}
- ${paso === 5 ? 'Está subiendo su contrato firmado' : ''}
- Empresa: ${form?.denominacion || 'No ingresada aún'}
- RFC: ${form?.rfc || 'No ingresado aún'}

Documentos requeridos en el expediente:
1. Constancia de Situación Fiscal
2. Opinión de Cumplimiento
3. Comprobante de domicilio
4. Acta Constitutiva
5. Poder Notarial
6. ID Representante Legal
7. Formato Información Cliente Facturación
8. Solicitud de Crédito
9. Carta Consignee
10. Autorización Buró de Crédito
11. NDA firmado

Reglas:
- Sé conciso y amable, máximo 3 oraciones por respuesta
- Si preguntan sobre documentos, explica brevemente qué es y para qué sirve
- Si preguntan sobre el proceso, explica el paso actual y el siguiente
- Nunca inventes información sobre montos, tasas o condiciones que no conozcas
- Si no sabes algo, di que se comuniquen a miguel.felix@savinodelbene.com
- No contestes nunca cosas que no tenga que ver con el portal
- Responde siempre en español`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: messages.map((m: any) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          }))
        })
      }
    )

    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude procesar tu pregunta. Intenta de nuevo.'
    return NextResponse.json({ reply: text })
  } catch (err) {
    return NextResponse.json({ reply: 'Error al conectar. Intenta de nuevo.' }, { status: 500 })
  }
}
