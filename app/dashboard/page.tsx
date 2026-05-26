function Conty({ paso, form }: { paso: number; form: any }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [blinking, setBlinking] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const prevPasoRef = useRef(paso)

  const mensajesPorPaso: Record<number, string> = {
    1: '¡Hola! Soy Conty 😊 Estoy aquí para ayudarte con tu solicitud de crédito. ¡Empieza llenando los datos de tu empresa!',
    2: '¡Vamos bien! Ahora toca la información de facturación. El método PPD es el más común. ¿Tienes alguna duda?',
    3: 'Paso clave: el expediente. Necesitas 11 documentos. Descarga primero los 3 formatos, fírmalos en tinta azul y súbelos. ¿Te explico alguno?',
    4: '¡Felicidades, tu crédito fue aprobado! 🎉 Descarga el contrato, fírmalo en tinta azul y regresa aquí.',
    5: '¡Último paso! Sube el contrato firmado en PDF y habrás terminado. ¡Casi lo logramos!',
  }

  const sugerenciasPorPaso: Record<number, string[]> = {
    1: ['¿Qué RFC ingreso?', '¿Qué días puedo pedir?', '¿Cuánto tarda el proceso?'],
    2: ['¿Qué es PPD?', '¿Qué CFDI elijo?', '¿Qué es el régimen fiscal?'],
    3: ['¿Qué es el NDA?', '¿Para qué es el Buró?', '¿Qué es la Carta Consignee?'],
    4: ['¿Dónde firmo?', '¿Qué es tinta azul?', '¿Dónde mando el físico?'],
    5: ['¿Cómo escaneo?', '¿Qué formato necesito?', '¿Qué pasa después?'],
  }

  useEffect(() => {
    if (prevPasoRef.current !== paso) {
      prevPasoRef.current = paso
      setMessages([{ role: 'assistant', content: mensajesPorPaso[paso] }])
      setOpen(true)
    } else if (messages.length === 0) {
      setMessages([{ role: 'assistant', content: mensajesPorPaso[paso] }])
    }
  }, [paso])

  useEffect(() => {
    const interval = setInterval(() => {
      setBlinking(true)
      setTimeout(() => setBlinking(false), 150)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  async function sendMessage(text?: string) {
    const content = text || input.trim()
    if (!content) return
    const newMessages = [...messages, { role: 'user', content }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, paso, form })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error al conectar. Intenta de nuevo.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @keyframes contyFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
      `}</style>

      <div className="fixed right-6 bottom-6 z-50 flex flex-col items-end gap-3">
        {open && (
          <div className="w-80 bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ height: '460px' }}>
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between" style={{ background: '#1E3A5F' }}>
              <div className="flex items-center gap-2">
                <ContyAvatar size={28} />
                <div>
                  <p className="text-xs font-medium text-white">Conty</p>
                  <p className="text-xs text-blue-300">Asistente SBM</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white text-sm">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && <div className="flex-shrink-0 mt-1"><ContyAvatar size={24} /></div>}
                  <div className={`max-w-[80%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gray-900 text-white rounded-br-none'
                      : 'bg-blue-50 text-gray-700 rounded-bl-none'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2 justify-start">
                  <div className="flex-shrink-0"><ContyAvatar size={24} /></div>
                  <div className="bg-blue-50 px-3 py-2 rounded-xl rounded-bl-none">
                    <span className="text-xs text-gray-400">Conty está escribiendo...</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="px-3 py-2 border-t border-gray-100">
              <div className="flex flex-wrap gap-1 mb-2">
                {(sugerenciasPorPaso[paso] || []).map((s, i) => (
                  <button key={i} onClick={() => sendMessage(s)} className="text-xs border border-blue-200 rounded-full px-2 py-1 hover:bg-blue-50 text-blue-600">
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Pregúntale a Conty..."
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                />
                <button onClick={() => sendMessage()} disabled={loading || !input.trim()} className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-xs disabled:opacity-50 hover:bg-blue-700">
                  Enviar
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-1">
          {!open && (
            <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-md text-xs text-gray-600 whitespace-nowrap">
              ¿Tienes alguna duda? 💬
            </div>
          )}
          <button
            onClick={() => setOpen(o => !o)}
            className="focus:outline-none"
            style={{ animation: 'contyFloat 3s ease-in-out infinite' }}
            title="Hablar con Conty"
          >
            <ContyAvatar size={72} blinking={blinking} />
          </button>
        </div>
      </div>
    </>
  )
}
