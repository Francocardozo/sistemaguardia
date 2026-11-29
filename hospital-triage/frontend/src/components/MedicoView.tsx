import React, { useState } from 'react';
import { EpisodioDetalle, PRIORIDADES_CONFIG } from '../types';

interface Props {
  apiUrl: string;
  episodios: EpisodioDetalle[];
  onSuccess: () => void;
}

export const MedicoView: React.FC<Props> = ({ apiUrl, episodios, onSuccess }) => {
  const colaAtencion = episodios.filter((e) => e.episodio.estado === 'EN_ESPERA' || e.episodio.estado === 'EN_ATENCION');
  const [seleccionado, setSeleccionado] = useState<EpisodioDetalle | null>(null);
  const [consultorio, setConsultorio] = useState('Consultorio 1');
  const [evolucion, setEvolucion] = useState('');
  const [indicaciones, setIndicaciones] = useState('');

  const llamarAConsultorio = async (item: EpisodioDetalle) => {
    const res = await fetch(`${apiUrl}/api/atencion/${item.episodio.id}/llamar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consultorio }),
    });
    if (res.ok) {
      onSuccess();
      setSeleccionado({ ...item, episodio: { ...item.episodio, estado: 'EN_ATENCION', consultorio } });
    }
  };

  const finalizarConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seleccionado) return;
    const res = await fetch(`${apiUrl}/api/atencion/${seleccionado.episodio.id}/finalizar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evolucion_medica: evolucion, indicaciones_alta: indicaciones }),
    });
    if (res.ok) {
      setSeleccionado(null);
      setEvolucion('');
      setIndicaciones('');
      onSuccess();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-slate-800">Cola Priorizada ({colaAtencion.length})</h3>
          <select className="text-xs border rounded p-1 bg-white" value={consultorio} onChange={(e) => setConsultorio(e.target.value)}>
            <option>Consultorio 1</option>
            <option>Consultorio 2</option>
            <option>Shock Room</option>
          </select>
        </div>

        <div className="space-y-2">
          {colaAtencion.length === 0 && (
            <p className="text-sm text-slate-500">No hay pacientes en espera de atención médica.</p>
          )}
          {colaAtencion.map((item) => {
            const prio = item.episodio.prioridad ? PRIORIDADES_CONFIG[item.episodio.prioridad] : null;
            return (
              <div
                key={item.episodio.id}
                onClick={() => setSeleccionado(item)}
                className={`p-3 rounded-lg border-l-4 cursor-pointer transition ${prio?.color || 'bg-slate-50'} ${
                  seleccionado?.episodio.id === item.episodio.id ? 'ring-2 ring-blue-600' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="font-bold text-slate-900">{item.paciente.apellido}, {item.paciente.nombre}</span>
                  {prio && <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${prio.badge}`}>{prio.label.split(' - ')[0]}</span>}
                </div>
                <p className="text-xs text-slate-700 mt-1 line-clamp-1">{item.episodio.motivo_consulta}</p>
                <div className="mt-2 flex justify-between items-center">
                  <span className="text-[11px] font-medium text-slate-500">
                    {item.episodio.estado === 'EN_ATENCION' ? `En ${item.episodio.consultorio}` : 'En sala de espera'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); llamarAConsultorio(item); }}
                    className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded hover:bg-blue-700 font-medium cursor-pointer"
                  >
                    Llamar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        {!seleccionado ? (
          <div className="h-64 flex items-center justify-center text-slate-400">
            Seleccione o llame un paciente para visualizar su ficha clínica y registrar evolución.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{seleccionado.paciente.apellido}, {seleccionado.paciente.nombre}</h3>
                  <p className="text-xs text-slate-600">
                    DNI: {seleccionado.paciente.dni} • Nac: {seleccionado.paciente.fecha_nacimiento} • Cobertura: <strong>{seleccionado.paciente.tipo_cobertura} {seleccionado.paciente.nombre_cobertura}</strong> ({seleccionado.paciente.numero_afiliado || 'S/N'})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => llamarAConsultorio(seleccionado)}
                  className="px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg hover:bg-amber-600 cursor-pointer"
                >
                  Re-llamar por Pantalla ({consultorio})
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center bg-white p-2 rounded border text-xs my-3">
                <div><span className="text-slate-400 block">TA</span><strong>{seleccionado.episodio.presion_arterial}</strong></div>
                <div><span className="text-slate-400 block">FC</span><strong>{seleccionado.episodio.frecuencia_cardiaca} lpm</strong></div>
                <div><span className="text-slate-400 block">Temp</span><strong>{seleccionado.episodio.temperatura} °C</strong></div>
                <div><span className="text-slate-400 block">SatO2</span><strong>{seleccionado.episodio.saturacion_o2}%</strong></div>
              </div>

              <p className="text-sm"><strong>Motivo:</strong> {seleccionado.episodio.motivo_consulta}</p>
              <p className="text-sm"><strong>Presuntivo Enfermería:</strong> {seleccionado.episodio.diagnostico_presuntivo}</p>
            </div>

            <form onSubmit={finalizarConsulta} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Evolución Clínica / Diagnóstico Médico *</label>
                <textarea required rows={4} className="w-full p-2.5 border rounded-lg" placeholder="Anamnesis, examen físico y conducta terapéutica..." value={evolucion} onChange={(e) => setEvolucion(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Indicaciones al Alta / Derivación *</label>
                <textarea required rows={2} className="w-full p-2.5 border rounded-lg" placeholder="Signos de alarma, medicación prescripta o pase a internación..." value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} />
              </div>
              <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 cursor-pointer">
                Guardar Evolución y Finalizar Atención
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
