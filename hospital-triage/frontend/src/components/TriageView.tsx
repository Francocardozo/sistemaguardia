import React, { useState } from 'react';
import { EpisodioDetalle, PRIORIDADES_CONFIG } from '../types';

interface Props {
  apiUrl: string;
  episodios: EpisodioDetalle[];
  onSuccess: () => void;
}

export const TriageView: React.FC<Props> = ({ apiUrl, episodios, onSuccess }) => {
  const pendientes = episodios.filter((e) => e.episodio.estado === 'EN_TRIAGE');
  const [seleccionado, setSeleccionado] = useState<EpisodioDetalle | null>(null);
  const [form, setForm] = useState({
    prioridad: 3,
    motivo_consulta: '',
    diagnostico_presuntivo: '',
    presion_arterial: '120/80',
    frecuencia_cardiaca: 80,
    temperatura: 36.6,
    saturacion_o2: 98,
  });

  const guardarTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seleccionado) return;
    const res = await fetch(`${apiUrl}/api/triage/${seleccionado.episodio.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setSeleccionado(null);
      setForm({
        prioridad: 3,
        motivo_consulta: '',
        diagnostico_presuntivo: '',
        presion_arterial: '120/80',
        frecuencia_cardiaca: 80,
        temperatura: 36.6,
        saturacion_o2: 98,
      });
      onSuccess();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-800 mb-3">Pendientes de Triage ({pendientes.length})</h3>
        {pendientes.length === 0 ? (
          <p className="text-sm text-slate-500">No hay pacientes aguardando categorización.</p>
        ) : (
          <div className="space-y-2">
            {pendientes.map((item) => (
              <button
                key={item.episodio.id}
                onClick={() => setSeleccionado(item)}
                className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                  seleccionado?.episodio.id === item.episodio.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-slate-900">{item.paciente.apellido}, {item.paciente.nombre}</div>
                <div className="text-xs text-slate-500">DNI: {item.paciente.dni} • Ingreso: {new Date(item.episodio.fecha_ingreso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        {!seleccionado ? (
          <div className="h-64 flex items-center justify-center text-slate-400">
            Seleccione un paciente de la lista para iniciar la evaluación de enfermería.
          </div>
        ) : (
          <form onSubmit={guardarTriage} className="space-y-4">
            <div className="border-b pb-3">
              <h3 className="text-lg font-bold text-slate-800">
                Evaluación: {seleccionado.paciente.apellido}, {seleccionado.paciente.nombre}
              </h3>
              <p className="text-sm text-slate-500">
                Cobertura: {seleccionado.paciente.tipo_cobertura} {seleccionado.paciente.nombre_cobertura ? `(${seleccionado.paciente.nombre_cobertura})` : ''}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Presión Arterial</label>
                <input required type="text" className="w-full p-2 border rounded-lg" value={form.presion_arterial} onChange={(e) => setForm({ ...form, presion_arterial: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Frec. Cardíaca (lpm)</label>
                <input required type="number" className="w-full p-2 border rounded-lg" value={form.frecuencia_cardiaca} onChange={(e) => setForm({ ...form, frecuencia_cardiaca: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Temperatura (°C)</label>
                <input required type="number" step="0.1" className="w-full p-2 border rounded-lg" value={form.temperatura} onChange={(e) => setForm({ ...form, temperatura: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Saturación O2 (%)</label>
                <input required type="number" className="w-full p-2 border rounded-lg" value={form.saturacion_o2} onChange={(e) => setForm({ ...form, saturacion_o2: Number(e.target.value) })} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Motivo de Consulta *</label>
              <input required type="text" placeholder="Ej: Dolor precordial, fiebre persistente..." className="w-full p-2 border rounded-lg" value={form.motivo_consulta} onChange={(e) => setForm({ ...form, motivo_consulta: e.target.value })} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Diagnóstico Presuntivo Inicial *</label>
              <input required type="text" className="w-full p-2 border rounded-lg" value={form.diagnostico_presuntivo} onChange={(e) => setForm({ ...form, diagnostico_presuntivo: e.target.value })} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nivel de Prioridad (Triage) *</label>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((nivel) => {
                  const cfg = PRIORIDADES_CONFIG[nivel];
                  const active = form.prioridad === nivel;
                  return (
                    <button
                      type="button"
                      key={nivel}
                      onClick={() => setForm({ ...form, prioridad: nivel })}
                      className={`p-2 rounded-lg border-2 text-left transition cursor-pointer ${cfg.color} ${active ? 'ring-2 ring-slate-900 scale-[1.02]' : 'opacity-80'}`}
                    >
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold mb-1 ${cfg.badge}`}>Nivel {nivel}</span>
                      <div className="text-xs font-bold text-slate-800">{cfg.label.split(' - ')[1]}</div>
                      <div className="text-[11px] text-slate-600">Espera: {cfg.tiempo}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer">
              Guardar Categorización y Pasar a Sala de Espera
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
