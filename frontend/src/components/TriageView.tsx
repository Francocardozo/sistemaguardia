import React, { useEffect, useState } from 'react';
import { Activity, ShieldAlert, Clock, AlertCircle, HeartPulse } from 'lucide-react';
import { apiFetch } from '../services/network';
import { EpisodioDetalle, PRIORIDADES_CONFIG, calcularEdad, minutosTranscurridos } from '../types';

const INITIAL_TRIAGE = {
  prioridad: 3,
  motivo_consulta: '',
  diagnostico_presuntivo: '',
  observaciones_enfermeria: '',
  presion_arterial: '120/80',
  frecuencia_cardiaca: 80,
  frecuencia_respiratoria: 16,
  temperatura: 36.6,
  saturacion_o2: 98,
  glucemia: 95,
  escala_dolor: 3,
};

export const TriageView: React.FC<{ episodios: EpisodioDetalle[]; onSuccess: () => void }> = ({ episodios, onSuccess }) => {
  const pendientes = episodios.filter((e) => e.episodio.estado === 'EN_TRIAGE');
  const [seleccionado, setSeleccionado] = useState<EpisodioDetalle | null>(null);
  const [form, setForm] = useState(INITIAL_TRIAGE);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (seleccionado && !pendientes.some((p) => p.episodio.id === seleccionado.episodio.id)) {
      setSeleccionado(null);
    }
  }, [pendientes, seleccionado]);

  const seleccionarPaciente = (item: EpisodioDetalle) => {
    setSeleccionado(item);
    setForm(INITIAL_TRIAGE);
    setErrorMsg(null);
  };

  const signosCriticos =
    form.saturacion_o2 < 90 ||
    form.frecuencia_cardiaca > 130 ||
    form.frecuencia_cardiaca < 45 ||
    form.temperatura >= 39.5 ||
    form.escala_dolor >= 8;

  const guardarTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seleccionado) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/api/triage/${seleccionado.episodio.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setSeleccionado(null);
      setForm(INITIAL_TRIAGE);
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'No se pudo guardar la categorización de triage.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-900 mb-3 flex items-center justify-between">
          <span>En Espera de Triage</span>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">{pendientes.length}</span>
        </h3>
        <div className="space-y-2.5">
          {pendientes.length === 0 && <p className="text-sm text-slate-500 py-8 text-center">Sin pacientes pendientes de categorización.</p>}
          {pendientes.map((item) => (
            <button
              key={item.episodio.id}
              onClick={() => seleccionarPaciente(item)}
              className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                seleccionado?.episodio.id === item.episodio.id ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="font-bold text-slate-900">{item.paciente.apellido}, {item.paciente.nombre}</span>
                <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">{item.episodio.codigo_atencion}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span>{calcularEdad(item.paciente.fecha_nacimiento)} • {item.episodio.modo_llegada}</span>
                <span className="flex items-center gap-1 font-semibold text-amber-700"><Clock className="w-3 h-3" /> {minutosTranscurridos(item.episodio.fecha_ingreso)}m</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        {!seleccionado ? (
          <div className="h-80 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Activity className="w-10 h-10 text-slate-300" />
            <p className="text-sm">Seleccione un paciente de la lista para registrar signos vitales y prioridad.</p>
          </div>
        ) : (
          <form onSubmit={guardarTriage} className="space-y-5">
            <div className="flex flex-wrap justify-between items-start gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{seleccionado.paciente.apellido}, {seleccionado.paciente.nombre}</h3>
                <p className="text-xs text-slate-500">DNI {seleccionado.paciente.dni} • {calcularEdad(seleccionado.paciente.fecha_nacimiento)} • {seleccionado.paciente.tipo_cobertura}</p>
              </div>
              {seleccionado.paciente.alergias && seleccionado.paciente.alergias !== 'Sin alergias conocidas' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-100 text-rose-900 text-xs font-bold">
                  <ShieldAlert className="w-4 h-4" /> ALERGIA: {seleccionado.paciente.alergias}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {signosCriticos && form.prioridad > 2 && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-semibold">
                <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Alerta clínica: signos vitales o dolor elevado detectados. Considere asignar Prioridad Nivel I (Rojo) o Nivel II (Naranja).</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">TA (mmHg)</label>
                <input required type="text" placeholder="120/80" className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.presion_arterial} onChange={(e) => setForm({ ...form, presion_arterial: e.target.value })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">FC (lpm)</label>
                <input required type="number" min={20} max={260} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.frecuencia_cardiaca} onChange={(e) => setForm({ ...form, frecuencia_cardiaca: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">FR (rpm)</label>
                <input type="number" min={5} max={80} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.frecuencia_respiratoria} onChange={(e) => setForm({ ...form, frecuencia_respiratoria: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Temp (°C)</label>
                <input required type="number" step="0.1" min={30} max={44} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.temperatura} onChange={(e) => setForm({ ...form, temperatura: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">SatO2 (%)</label>
                <input required type="number" min={40} max={100} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.saturacion_o2} onChange={(e) => setForm({ ...form, saturacion_o2: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">HGT (mg/dL)</label>
                <input type="number" min={15} max={900} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.glucemia} onChange={(e) => setForm({ ...form, glucemia: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Dolor (0-10)</label>
                <input type="number" min={0} max={10} className="w-full p-2 border rounded-lg bg-white text-sm font-semibold" value={form.escala_dolor} onChange={(e) => setForm({ ...form, escala_dolor: Number(e.target.value) })} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Motivo de Consulta *</label>
                <input required type="text" className="w-full p-2.5 border rounded-lg text-sm" value={form.motivo_consulta} onChange={(e) => setForm({ ...form, motivo_consulta: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Impresión / Presuntivo Enfermería *</label>
                <input required type="text" className="w-full p-2.5 border rounded-lg text-sm" value={form.diagnostico_presuntivo} onChange={(e) => setForm({ ...form, diagnostico_presuntivo: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Observaciones / Acciones Iniciales</label>
              <input type="text" placeholder="Ej: Se coloca vía periférica, ECG realizado, analgesia..." className="w-full p-2.5 border rounded-lg text-sm" value={form.observaciones_enfermeria} onChange={(e) => setForm({ ...form, observaciones_enfermeria: e.target.value })} />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-2">Categorización de Riesgo (Sistema Manchester / ESI) *</label>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                {[1, 2, 3, 4, 5].map((nivel) => {
                  const cfg = PRIORIDADES_CONFIG[nivel];
                  const active = form.prioridad === nivel;
                  return (
                    <button
                      type="button"
                      key={nivel}
                      onClick={() => setForm({ ...form, prioridad: nivel })}
                      className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${cfg.border} ${cfg.bgSoft} ${active ? 'ring-2 ring-slate-900 scale-[1.02] shadow-sm' : 'opacity-75 hover:opacity-100'}`}
                    >
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold mb-1 ${cfg.badge}`}>{cfg.nombre}</span>
                      <div className="text-xs font-bold text-slate-900">{cfg.categoria}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">Meta: {cfg.tiempoTexto}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50">
              {loading ? 'Guardando Triage...' : 'Confirmar Triage y Enviar a Cola Médica'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
