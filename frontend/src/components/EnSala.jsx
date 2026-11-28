/* ==================================================================
 * PACIENTES EN SALA (bloque de "Mis citas" y de "Citas" de administración).
 * Cada paciente que ya llegó tiene su flecha para desplegar su información (ficha, tratamiento,
 * línea de tiempo y notas) y el botón "Comenzar cita", que abre la ficha con la atención iniciada.
 * "Comenzar cita" solo se activa en las citas propias: solo el especialista de la cita puede terminarla.
 * ================================================================== */
import { Play } from 'lucide-react'
import { useApp } from '../contexto'
import { Idioma } from './Desplegable'
import { FilaAbrible, useAbierta } from './Abrible'
import PacienteVista from './LineaTiempo'
import { hora } from '../util'

export default function ListaEnSala({ citas, conEspecialista = false, conSede = false }) {
  const { cat, abrirFicha } = useApp()
  const a = useAbierta()
  return (
    <div className="en-sala-lista">
      {citas.map((c) => {
        const propia = c.especialista.id === cat.usuario.id
        return (
          <FilaAbrible key={c.id} a={a} id={c.id} className="es-fila"
            cabeza={<>
              <span className="dot" style={{ background: c.especialista.color || 'var(--azul)', borderRadius: '50%' }} />
              <span className="es-txt">
                <b>{c.paciente.nombre} <Idioma idioma={c.paciente.idioma} /></b>
                <small>
                  {conEspecialista ? `${c.especialista.nombre} · ` : ''}{conSede && c.sede ? `${c.sede} · ` : ''}
                  {c.consultorio} · {hora(c.inicio)} – {hora(c.fin)} · {c.tipo}
                </small>
              </span>
              <span onClick={(e) => e.stopPropagation()}>
                <button className="btn primario chico" disabled={!propia}
                  title={propia ? 'Abrir la ficha y empezar la atención' : `Solo ${c.especialista.nombre} puede comenzar esta cita`}
                  onClick={() => abrirFicha(c.paciente.id, { comenzar: true })}>
                  <Play size={14} /> Comenzar cita
                </button>
              </span>
            </>}>
            <PacienteVista pacienteId={c.paciente.id} />
          </FilaAbrible>
        )
      })}
    </div>
  )
}
