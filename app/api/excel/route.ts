<div className="flex items-center gap-3">
  <p className="text-xs text-gray-400">{historialFiltrado.length} de {historial.length} solicitudes</p>
  <button
    onClick={() => {
      const params = new URLSearchParams()
      if (filtrosHistorial.busqueda) params.set('busqueda', filtrosHistorial.busqueda)
      if (filtrosHistorial.fechaInicio) params.set('fechaInicio', filtrosHistorial.fechaInicio)
      if (filtrosHistorial.fechaFin) params.set('fechaFin', filtrosHistorial.fechaFin)
      if (filtrosHistorial.montoMin) params.set('montoMin', filtrosHistorial.montoMin)
      if (filtrosHistorial.montoMax) params.set('montoMax', filtrosHistorial.montoMax)
      window.open('/api/export/excel?' + params.toString(), '_blank')
    }}
    className="text-xs bg-green-600 text-white rounded-lg px-3 py-1.5 hover:bg-green-700"
  >
    Exportar Excel
  </button>
</div>
