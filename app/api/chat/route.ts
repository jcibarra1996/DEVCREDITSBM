export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
 
export async function GET() {
  return NextResponse.json({ status: 'ok' })
}
 
export async function POST(req: NextRequest) {
  try {
    const { messages, paso, form } = await req.json()
 
    const systemPrompt = `Eres Conty, asistente virtual del Portal de Crédito de Savino del Bene México.
Reglas:
1. Solo responde temas del portal de crédito.
2. Sé amable, claro y conciso.
3. NUNCA apruebes créditos. Eso es exclusivo del equipo SBM.
4. Temas ajenos: responde solo "Solo puedo ayudarte con tu solicitud de crédito."
5. Máximo 3 oraciones por respuesta.
6. Siempre en español.
Paso actual: ${paso}.`
 
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`
 
    const body = {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: messages.slice(-6).map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      })),
      generationConfig: { maxOutputTokens: 150, temperature: 0.2 }
    }
 
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
 
    if (!res.ok) {
      const err = await res.json()
      console.error('Gemini error:', JSON.stringify(err))
      return NextResponse.json({ reply: `Gemini error: ${JSON.stringify(err)}` }, { status: 500 })
    }
 
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sin respuesta.'
    return NextResponse.json({ reply: text })
 
  } catch (err: any) {
    console.error('Error:', err)
    return NextResponse.json({ reply: `Error: ${err.message}` }, { status: 500 })
  }
}
