import React, { useEffect, useState } from 'react';
import { Volume2, ShieldAlert, Printer, Stethoscope, Clock, AlertCircle } from 'lucide-react';
import { apiFetch } from '../services/network';
import { EpisodioDetalle, PRIORIDADES_CONFIG, calcularEdad, minutosTranscurridos } from '../types';

export const MedicoView: React.FC<{ episodios: EpisodioDetalle[]; onSuccess: () => void }> = ({ episodios, onSuccess }) => {
  const cola = episodios.filter((e) => e.episodio.estado === 'EN_ESPERA' || e.episodio.estado === 'EN_ATENCION');
  const [seleccionadoId, setSeleccionadoId] = useState<number | null>(null);
  const [consultorio, setConsultorio] = useState('Consultorio 1');
  const [medico, setMedico] = useState('Dr/a. Guardia');
  const [diagDefinitivo, setDiagDefinitivo] = useState('');
  const [evolucion, setEvolucion] = useState('');
  const [indicaciones, setIndicaciones] = useState('');
  const [tipoEgreso, setTipoEgreso] = useState('Alta Médica');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const seleccionado = cola.find((c) => c.episodio.id === seleccionadoId) || null;

  useEffect(() => {
    if (seleccionadoId !== null && !cola.some((c) => c.episodio.id === seleccionadoId)) {
      setSeleccionadoId(null);
    }
  }, [cola, seleccionadoId]);

  const abrirHistoria = (item: EpisodioDetalle) => {
    setSeleccionadoId(item.episodio.id);
    setDiagDefinitivo(item.episodio.diagnostico_definitivo || item.episodio.diagnostico_presuntivo || '');
    setEvolucion(item.episodio.evolucion_medica || '');
    setIndicaciones(item.episodio.indicaciones_alta || '');
    setTipoEgreso(item.episodio.tipo_egreso || 'Alta Médica');
    if (item.episodio.consultorio) setConsultorio(item.episodio.consultorio);
    if (item.episodio.medico_tratante) setMedico(item.episodio.medico_tratante);
    setErrorMsg(null);
  };

  const llamarPaciente = async (item: EpisodioDetalle) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/atencion/${item.episodio.id}/llamar`, {
        method: 'PUT',
        body: JSON.stringify({ consultorio, medico_tratante: medico }),
      });
      if (seleccionadoId !== item.episodio.id) {
        abrirHistoria(item);
      }
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'No se pudo llamar al paciente.');
    }
  };

  const finalizarAtencion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seleccionado) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/api/atencion/${seleccionado.episodio.id}/finalizar`, {
        method: 'PUT',
        body: JSON.stringify({
          diagnostico_definitivo: diagDefinitivo,
          evolucion_medica: evolucion,
          indicaciones_alta: indicaciones,
          tipo_egreso: tipoEgreso,
          medico_tratante: medico,
        }),
      });
      setSeleccionadoId(null);
      setDiagDefinitivo('');
      setEvolucion('');
      setIndicaciones('');
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al finalizar la atención médica.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3 no-print">
        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <select className="text-xs font-semibold border rounded-lg p-2 bg-white" value={consultorio} onChange={(e) => setConsultorio(e.target.value)}>
            <option>Consultorio 1</option>
            <option>Consultorio 2</option>
            <option>Consultorio 3</option>
            <option>Shock Room</option>
            <option>Box Observación</option>
          </select>
          <input type="text" placeholder="Nombre Médico" className="text-xs border rounded-lg p-2 bg-white" value={medico} onChange={(e) => setMedico(e.target.value)} />
        </div>

        <h3 className="font-bold text-slate-900 text-sm">Cola Priorizada ({cola.length})</h3>
        <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-1">
          {cola.length === 0 && <p className="text-sm text-slate-500 py-8 text-center">No hay pacientes en espera.</p>}
          {cola.map((item) => {
            const prio = item.episodio.prioridad ? PRIORIDADES_CONFIG[item.episodio.prioridad] : null;
            const espera = minutosTranscurridos(item.episodio.fecha_ingreso);
            const excedido = prio ? espera > prio.tiempoMaxMin : false;
            return (
              <div
                key={item.episodio.id}
                onClick={() => abrirHistoria(item)}
                className={`p-3.5 rounded-xl border-l-4 border border-slate-200 cursor-pointer transition ${prio?.bgSoft || 'bg-white'} ${prio?.border || ''} ${
                  seleccionado?.episodio.id === item.episodio.id ? 'ring-2 ring-teal-600' : ''
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="font-bold text-slate-900 text-sm">{item.paciente.apellido}, {item.paciente.nombre}</span>
                  {prio && <span className={`text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${prio.badge}`}>{prio.nombre.split('• ')[1]}</span>}
                </div>
                <p className="text-xs text-slate-700 mt-1 line-clamp-1">{item.episodio.motivo_consulta}</p>
                <div className="mt-2.5 flex justify-between items-center text-xs">
                  <span className={`flex items-center gap-1 font-semibold ${excedido ? 'text-rose-700' : 'text-slate-600'}`}>
                    <Clock className="w-3.5 h-3.5" /> {espera}m {item.episodio.estado === 'EN_ATENCION' && `• ${item.episodio.consultorio}`}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); llamarPaciente(item); }}
                    className="flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1 rounded-lg hover:bg-slate-700 font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Llamar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        {!seleccionado ? (
          <div className="h-80 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Stethoscope className="w-10 h-10 text-slate-300" />
            <p className="text-sm">Seleccione un paciente de la cola para iniciar la historia clínica de guardia.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold no-print">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">{seleccionado.episodio.codigo_atencion}</span>
                  <h3 className="text-xl font-extrabold text-slate-900">{seleccionado.paciente.apellido}, {seleccionado.paciente.nombre}</h3>
                  <p className="text-xs text-slate-600">
                    DNI {seleccionado.paciente.dni} • {calcularEdad(seleccionado.paciente.fecha_nacimiento)} ({seleccionado.paciente.sexo}) • Cobertura: <strong>{seleccionado.paciente.tipo_cobertura} {seleccionado.paciente.nombre_cobertura}</strong>
                  </p>
                </div>
                <div className="flex gap-2 no-print">
                  <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-100 cursor-pointer">
                    <Printer className="w-3.5 h-3.5" /> Imprimir
                  </button>
                  <button type="button" onClick={() => llamarPaciente(seleccionado)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg hover:bg-amber-600 cursor-pointer">
                    <Volume2 className="w-3.5 h-3.5" /> Re-llamar ({consultorio})
                  </button>
                </div>
              </div>

              {seleccionado.paciente.alergias && seleccionado.paciente.alergias !== 'Sin alergias conocidas' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-100 text-rose-900 text-xs font-bold">
                  <ShieldAlert className="w-4 h-4" /> ALERGIAS: {seleccionado.paciente.alergias}
                </div>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 text-center bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                <div><span className="text-slate-400 block text-[10px]">TA</span><strong>{seleccionado.episodio.presion_arterial}</strong></div>
                <div><span className="text-slate-400 block text-[10px]">FC</span><strong>{seleccionado.episodio.frecuencia_cardiaca} lpm</strong></div>
                <div><span className="text-slate-400 block text-[10px]">FR</span><strong>{seleccionado.episodio.frecuencia_respiratoria || '-'} rpm</strong></div>
                <div><span className="text-slate-400 block text-[10px]">Temp</span><strong>{seleccionado.episodio.temperatura} °C</strong></div>
                <div><span className="text-slate-400 block text-[10px]">SatO2</span><strong>{seleccionado.episodio.saturacion_o2}%</strong></div>
                <div><span className="text-slate-400 block text-[10px]">HGT</span><strong>{seleccionado.episodio.glucemia || '-'}</strong></div>
                <div><span className="text-slate-400 block text-[10px]">Dolor</span><strong>{seleccionado.episodio.escala_dolor ?? '-'}/10</strong></div>
              </div>

              <div className="text-xs space-y-1 text-slate-700">
                <p><strong>Motivo de Consulta:</strong> {seleccionado.episodio.motivo_consulta}</p>
                <p><strong>Presuntivo Enfermería:</strong> {seleccionado.episodio.diagnostico_presuntivo}</p>
                {seleccionado.episodio.observaciones_enfermeria && <p><strong>Notas Enfermería:</strong> {seleccionado.episodio.observaciones_enfermeria}</p>}
              </div>
            </div>

            <form onSubmit={finalizarAtencion} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Diagnóstico Definitivo / CIE-10 *</label>
                  <input required type="text" className="w-full p-2.5 border rounded-lg text-sm" value={diagDefinitivo} onChange={(e) => setDiagDefinitivo(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Condición de Egreso *</label>
                  <select className="w-full p-2.5 border rounded-lg bg-white text-sm" value={tipoEgreso} onChange={(e) => setTipoEgreso(e.target.value)}>
                    <option>Alta Médica</option>
                    <option>Pase a Internación</option>
                    <option>Observación en Guardia</option>
                    <option>Derivación a Centro de Mayor Complejidad</option>
                    <option>Retiro Voluntario</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Evolución Clínica y Conducta Terapéutica *</label>
                <textarea required rows={4} className="w-full p-2.5 border rounded-lg text-sm" value={evolucion} onChange={(e) => setEvolucion(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Indicaciones al Alta / Receta / Pautas de Alarma *</label>
                <textarea required rows={2} className="w-full p-2.5 border rounded-lg text-sm" value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 bg-teal-600 text-white font-bold rounded-xl hover:bg-teal-700 transition cursor-pointer no-print disabled:opacity-50">
                {loading ? 'Registrando Egreso...' : 'Cerrar Episodio y Registrar Egreso Médico'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
