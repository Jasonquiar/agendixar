import { useEffect, useRef, useState } from 'react'
import { api, descargar } from '../api'
import { esEspecialista, useApp } from '../contexto'

export default function BlissensPlusWidget() {
  const { cat } = useApp()
  const [abierto, setAbierto] = useState(false)
  const [tab, setTab] = useState('ia')
  const [pregunta, setPregunta] = useState('')
  const [mensajes, setMensajes] = useState([
    '¡Hola! Pregúntame sobre citas, semáforo de riesgo o ingreso recuperable de esta sede.',
  ])
  const [semaforo, setSemaforo] = useState(null)
  const [autopilot, setAutopilot] = useState(null)
  const [autoMsg, setAutoMsg] = useState('')
  const [pos, setPos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('blissens_plus_fab_pos') || 'null')
    } catch {
      return null
    }
  })
  const dragRef = useRef({ dragging: false, moved: false, sx: 0, sy: 0, ol: 0, ot: 0 })

  const permitido = cat && !esEspecialista(cat)

  useEffect(() => {
    if (!permitido) return
    const onKey = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'i') {
        setAbierto((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [permitido])

  const cargarSemaforo = async () => {
    try {
      setSemaforo(await api('/plus/semaforo'))
    } catch {}
  }

  const cargarAutopilot = async () => {
    try {
      setAutopilot(await api('/plus/autopilot'))
    } catch {}
  }

  useEffect(() => {
    if (!abierto || !permitido) return
    if (tab === 'sem') cargarSemaforo()
    if (tab === 'auto') cargarAutopilot()
  }, [abierto, tab, permitido])

  if (!permitido) return null

  const preguntar = async (texto) => {
    const q = (texto || '').trim()
    if (!q) return
    setMensajes((m) => [...m, `🧑 ${q}`, '🤖 Consultando...'])
    try {
      const r = await api('/plus/asistente', { method: 'POST', body: { pregunta: q } })
      setMensajes((m) => [...m.slice(0, -1), `🤖 ${r.respuesta}`])
    } catch {
      setMensajes((m) => [...m.slice(0, -1), '🤖 No pude consultar la información en este momento.'])
    }
  }

  const ejecutarAutopilot = async () => {
    await api('/plus/autopilot/ejecutar', { method: 'POST' })
    await cargarAutopilot()
  }

  const responderCita = async (citaId, accion) => {
    const rd = await api('/plus/responder', { params: { cita_id: citaId, accion, json: 1 } })
    let txt = rd.mensaje
    if (rd.reasignada) txt += `\n⚡ Reasignada automáticamente a ${rd.reasignada.paciente}`
    setAutoMsg(txt)
    await cargarAutopilot()
  }

  const onMouseDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    dragRef.current = { dragging: true, moved: false, sx: e.clientX, sy: e.clientY, ol: rect.left, ot: rect.top }
    const onMove = (mv) => {
      const d = dragRef.current
      if (!d.dragging) return
      const dx = mv.clientX - d.sx
      const dy = mv.clientY - d.sy
      if (!d.moved && Math.hypot(dx, dy) > 5) d.moved = true
      if (d.moved) {
        setPos({
          left: Math.max(6, Math.min(window.innerWidth - 62, d.ol + dx)),
          top: Math.max(6, Math.min(window.innerHeight - 62, d.ot + dy)),
        })
      }
    }
    const onUp = () => {
      const d = dragRef.current
      d.dragging = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      if (d.moved) {
        setPos((p) => {
          if (p) localStorage.setItem('blissens_plus_fab_pos', JSON.stringify(p))
          return p
        })
      } else {
        setAbierto((v) => !v)
      }
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const fabStyle = {
    position: 'fixed',
    width: 56,
    height: 56,
    borderRadius: '50%',
    zIndex: 99999,
    background: 'linear-gradient(135deg, #143D2B 0%, #2F6B4F 100%)',
    color: '#F7F5F0',
    border: '2px solid #D9E4DC',
    fontSize: 24,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'grab',
    boxShadow: '0 8px 24px rgba(20, 61, 43, 0.32)',
    userSelect: 'none',
    ...(pos ? { left: pos.left, top: pos.top } : { right: 22, top: '50%', transform: 'translateY(-50%)' }),
  }

  return (
    <>
      <div style={fabStyle} onMouseDown={onMouseDown} title="Asistente IA, Piloto y Semáforo (Alt+I)">
        🤖
      </div>
      {abierto && (
        <div
          style={{
            position: 'fixed',
            right: 88,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 380,
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '78vh',
            background: '#FAF8F4',
            color: '#183024',
            border: '1px solid #D4DDD6',
            borderRadius: 16,
            boxShadow: '0 16px 40px rgba(20, 61, 43, 0.22)',
            zIndex: 99998,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div style={{ background: '#143D2B', color: '#F7F5F0', padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>✨ Blissens Plus · IA &amp; Piloto</strong>
            <button onClick={() => setAbierto(false)} style={{ background: 'none', border: 'none', color: '#F7F5F0', fontSize: 18, cursor: 'pointer' }}>
              ✕
            </button>
          </div>
          <div style={{ display: 'flex', background: '#EEF2EE', borderBottom: '1px solid #D4DDD6' }}>
            {[
              ['ia', '✨ IA'],
              ['auto', '🤖 Piloto'],
              ['sem', '🚦 Semáforo'],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                style={{
                  flex: 1,
                  padding: 9,
                  border: 'none',
                  background: tab === id ? '#FAF8F4' : 'transparent',
                  color: tab === id ? '#143D2B' : '#355243',
                  borderBottom: tab === id ? '2px solid #143D2B' : 'none',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ padding: 12, overflowY: 'auto', flex: 1, fontSize: 13 }}>
            {tab === 'ia' && (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {[
                    ['📅 Citas hoy', '¿Cómo están las citas de hoy?'],
                    ['🔴 En rojo', '¿Quiénes están en rojo?'],
                    ['💰 Recuperable', '¿Cuánto ingreso podemos recuperar?'],
                    ['⚡ Ocupar 1er hueco', 'Ocupa el primer hueco libre de mañana'],
                  ].map(([lbl, q]) => (
                    <button
                      key={lbl}
                      onClick={() => preguntar(q)}
                      style={{ background: '#E6EFE9', color: '#143D2B', border: '1px solid #C6D8CC', borderRadius: 999, padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div style={{ margin: '8px 0' }}>
                  {mensajes.map((m, idx) => (
                    <div key={idx} style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: '9px 11px', margin: '6px 0', whiteSpace: 'pre-line' }}>
                      {m}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    preguntar(pregunta)
                    setPregunta('')
                  }}
                  style={{ display: 'flex', gap: 6 }}
                >
                  <input
                    value={pregunta}
                    onChange={(e) => setPregunta(e.target.value)}
                    placeholder="Escribe tu pregunta..."
                    style={{ flex: 1, padding: 8, border: '1px solid #CBD5CE', borderRadius: 8 }}
                  />
                  <button type="submit" style={{ background: '#143D2B', color: '#F7F5F0', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontWeight: 600 }}>
                    Enviar
                  </button>
                </form>
              </>
            )}

            {tab === 'auto' && (
              <>
                {!autopilot ? (
                  <div>Cargando piloto automático...</div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>Total día</div>
                        <strong>{autopilot.total_citas}</strong>
                      </div>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>✅ Conf.</div>
                        <strong>{autopilot.confirmadas}</strong>
                      </div>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>⏳ Pend.</div>
                        <strong>{autopilot.por_confirmar}</strong>
                      </div>
                    </div>
                    <button
                      onClick={ejecutarAutopilot}
                      style={{ width: '100%', marginBottom: 8, background: '#143D2B', color: '#F7F5F0', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontWeight: 600 }}
                    >
                      ⚡ Llenar huecos del día ({autopilot.fecha})
                    </button>
                    {autoMsg && (
                      <div style={{ background: '#E6EFE9', border: '1px solid #C6D8CC', borderRadius: 10, padding: '9px 11px', marginBottom: 8, whiteSpace: 'pre-line' }}>
                        {autoMsg}
                      </div>
                    )}
                    <strong>Citas gestionadas por el bot ({(autopilot.citas_ia || []).length}):</strong>
                    {(autopilot.citas_ia || []).slice(0, 6).map((c) => (
                      <div key={c.cita_id} style={{ padding: '6px 0', borderBottom: '1px solid #EAEAEA' }}>
                        <strong>{c.hora} · {c.paciente}</strong> ({c.estado})
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <button onClick={() => responderCita(c.cita_id, 'confirmar')} style={{ background: '#E6EFE9', color: '#143D2B', border: '1px solid #C6D8CC', borderRadius: 999, padding: '4px 9px', fontSize: 12, cursor: 'pointer' }}>
                            ✅ Confirmar
                          </button>
                          <button onClick={() => responderCita(c.cita_id, 'cancelar')} style={{ background: '#E6EFE9', color: '#143D2B', border: '1px solid #C6D8CC', borderRadius: 999, padding: '4px 9px', fontSize: 12, cursor: 'pointer' }}>
                            ❌ Cancelar y reasignar
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}

            {tab === 'sem' && (
              <>
                {!semaforo ? (
                  <div>Cargando semáforo...</div>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>🔴 Rojo</div>
                        <strong>{semaforo.rojos}</strong>
                      </div>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>🟡 Amarillo</div>
                        <strong>{semaforo.amarillos}</strong>
                      </div>
                      <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                        <div>🟢 Verde</div>
                        <strong>{semaforo.verdes}</strong>
                      </div>
                    </div>
                    <div style={{ background: '#fff', border: '1px solid #E2E8E3', borderRadius: 10, padding: '9px 11px', marginBottom: 8 }}>
                      💰 <strong>Ingreso recuperable:</strong> ${Number(semaforo.ingreso_recuperable).toLocaleString('es-CO')} COP ({semaforo.por_recuperar} pacientes)
                    </div>
                    <button
                      onClick={() => descargar('/plus/exportar-semaforo')}
                      style={{ width: '100%', marginBottom: 8, background: '#143D2B', color: '#F7F5F0', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontWeight: 600 }}
                    >
                      📥 Descargar Semáforo (.xlsx)
                    </button>
                    <strong>Top pacientes en riesgo:</strong>
                    {(semaforo.top_riesgo || []).slice(0, 6).map((p, idx) => (
                      <div key={idx} style={{ padding: '6px 0', borderBottom: '1px solid #EAEAEA' }}>
                        <strong>{p.semaforo} {p.nombre}</strong> ({p.puntos} pts)
                        <br />
                        <small style={{ color: '#52665B' }}>{p.motivos}</small>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
