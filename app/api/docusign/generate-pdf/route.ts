// app/api/docusign/generate-pdf/route.ts
export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import { writeFile, readFile, unlink, mkdir } from 'fs/promises'
import path from 'path'
import os from 'os'

const execAsync = promisify(exec)

function escapePy(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
}

export async function POST(req: NextRequest) {
  const tmpDir = path.join(os.tmpdir(), `contrato-${Date.now()}`)
  const docxOut = path.join(tmpDir, 'contrato.docx')
  const scriptPath = path.join(tmpDir, 'generar.py')

  try {
    const {
      denominacion,
      representanteLegal,
      domicilioCliente,
      montoCreditoNum,
      diasCreditoNumero,
      diasCreditoLetra,
      diaFirma,
      mesFirma,
      anioFirma,
    } = await req.json()

    await mkdir(tmpDir, { recursive: true })

    const templatePath = path.join(process.cwd(), 'public', 'templates', 'contrato_base.docx')
    const templateBuffer = await readFile(templatePath)
    await writeFile(docxOut, templateBuffer)

    const pythonScript = `
from docx import Document

doc = Document("${docxOut.replace(/\\/g, '/')}")

replacements = {
    "[NOMBRE DEL CLIENTE]": "${escapePy(denominacion)}",
    "NOMBRE DEL REPRESENTANTE LEGAL DEL CLIENTE]": "${escapePy(representanteLegal)}",
    "[NOMBRE DEL REPRESENTANTE LEGAL DEL CLIENTE]": "${escapePy(representanteLegal)}",
    "[DOMICILIO DEL CLIENTE]": "${escapePy(domicilioCliente)}",
    "[MONTO DE CRÉDITO]": "${escapePy(montoCreditoNum)}",
    "MONTO DE CRÉDITO": "${escapePy(montoCreditoNum)}",
    "DÍAS DE CRÉDITO EN NÚMERO": "${escapePy(diasCreditoNumero)}",
    "DÍAS DE CRÉDITO EN LETRA": "${escapePy(diasCreditoLetra)}",
    "[DÍA]": "${escapePy(diaFirma)}",
    "[MES]": "${escapePy(mesFirma)}",
    "[AÑO]": "${escapePy(anioFirma)}",
}

def reemplazar(paragraph):
    full = "".join(r.text for r in paragraph.runs)
    modified = full
    for old, new in replacements.items():
        modified = modified.replace(old, new)
    if modified != full and paragraph.runs:
        paragraph.runs[0].text = modified
        for r in paragraph.runs[1:]:
            r.text = ""

for p in doc.paragraphs:
    reemplazar(p)

for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                reemplazar(p)

doc.save("${docxOut.replace(/\\/g, '/')}")
print("OK")
`

    await writeFile(scriptPath, pythonScript)
    const { stdout } = await execAsync(`python3 "${scriptPath}"`)
    if (!stdout.includes('OK')) throw new Error('Error en script Python')

    await execAsync(`libreoffice --headless --convert-to pdf --outdir "${tmpDir}" "${docxOut}"`)

    const pdfPath = docxOut.replace('.docx', '.pdf')
    const pdfBuffer = await readFile(pdfPath)
    const pdfBase64 = pdfBuffer.toString('base64')

    await Promise.allSettled([unlink(docxOut), unlink(pdfPath), unlink(scriptPath)])

    return NextResponse.json({ pdfBase64 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error desconocido'
    console.error('generate-pdf error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
