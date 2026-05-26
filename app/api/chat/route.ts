export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
  const res = await fetch(url, { method: 'GET' })
  const data = await res.json()
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  return NextResponse.json({ message: 'usa GET para ver modelos' })
}
