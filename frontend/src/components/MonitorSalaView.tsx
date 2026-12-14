import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { EpisodioDetalle, PRIORIDADES_CONFIG, formatearHoraLocal, minutosTranscurridos } from '../types';

export const MonitorSalaView: React.FC<{ episodios: EpisodioDetalle[] }> = ({ episodios }) => {
  const llamados = [...episodios.filter((e) => e.episodio.estado === 'EN_ATENCION')].sort((a, b) =>
    (b.episodio.fecha_llamado || '').localeCompare(a.episodio.fecha_llamado || '')
  );
  const enEspera = episodios.filter((e) => e.episodio.estado === 'EN_ESPERA');
  const [vozActiva, setVozActiva] = useState(true);
  const firmaAnterior = useRef('');

  const anunciarLlamado = (textoVoz?: string) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch {}

    if (vozActiva && textoVoz && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(textoVoz);
      utter.lang = 'es-AR';
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    }
  };

  useEffect(() => {
    const firmaActual = llamados.map((l) => `${l.episodio.id}-${l.episodio.cantidad_llamados}-${l.episodio.fecha_llamado}`).join('|');
    if (firmaActual && firmaActual !== firmaAnterior.current) {
      if (firmaAnterior.current !== '' && llamados.length > 0) {
        const ultimo = llamados[0];
        anunciarLlamado(`Paciente ${ultimo.paciente.nombre} ${ultimo.paciente.apellido}, dirigirse a ${ultimo.episodio.consultorio}`);
      }
      firmaAnterior.current = firmaActual;
    }
  }, [llamados]);

  return (
    <div className="bg-slate-950 text-white p-6 rounded-3xl shadow-2xl min-h-[78vh] grid grid-cols-1 lg:grid-cols-12 gap-6 border border-slate-800">
      <div className="lg:col-span-7 flex flex-col">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-2xl font-black tracking-wide text-teal-400 uppercase">Llamado a Consultorio</h2>
          <div className="flex gap-2">
            <button onClick={() => setVozActiva(!vozActiva)} className="flex items-center gap-1.5 text-xs bg-slate-800 px-3 py-1.5 rounded-lg text-slate-200 hover:bg-slate-700 cursor-pointer">
              {vozActiva ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
              {vozActiva ? 'Voz Activa' : 'Silenciado'}
            </button>
            <button onClick={() => anunciarLlamado('Prueba de audio en sala de espera')} className="text-xs bg-teal-600 px-3 py-1.5 rounded-lg font-semibold hover:bg-teal-500 cursor-pointer">
              Probar Timbre
            </button>
          </div>
        </div>

        <div className="space-y-4 flex-1">
          {llamados.length === 0 ? (
            <div className="h-64 border-2 border-dashed border-slate-800 rounded-2xl flex items-center justify-center text-slate-500 text-xl font-medium">
              Aguardando próximos llamados médicos...
            </div>
          ) : (
            llamados.map((item, idx) => (
              <div
                key={item.episodio.id}
                className={`p-6 rounded-2xl shadow-lg border-2 ${
                  idx === 0
                    ? 'bg-gradient-to-r from-teal-900/60 to-emerald-900/50 border-teal-400'
                    : 'bg-slate-900/90 border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs uppercase tracking-widest text-teal-300 font-bold">Dirigirse a</span>
                  <span className="text-xs font-mono text-slate-400">Llamado {formatearHoraLocal(item.episodio.fecha_llamado)}</span>
                </div>
                <div className="text-3xl sm:text-4xl font-black text-white mt-0.5 mb-2">{item.episodio.consultorio}</div>
                <div className="text-4xl sm:text-5xl font-black text-amber-300 tracking-tight">
                  {item.paciente.apellido.toUpperCase()}, {item.paciente.nombre}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-5 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <h3 className="text-lg font-bold text-slate-200 mb-4 border-b border-slate-800 pb-3">
          Sala de Espera Priorizada ({enEspera.length})
        </h3>
        <div className="space-y-3">
          {enEspera.length === 0 && <p className="text-sm text-slate-400">No hay pacientes aguardando turno.</p>}
          {enEspera.map((item) => {
            const prio = item.episodio.prioridad ? PRIORIDADES_CONFIG[item.episodio.prioridad] : null;
            return (
              <div key={item.episodio.id} className="flex items-center justify-between bg-slate-950/90 p-4 rounded-xl border border-slate-800">
                <div>
                  <div className="font-bold text-xl text-slate-100">{item.paciente.apellido}, {item.paciente.nombre[0]}.</div>
                  <div className="text-xs text-slate-400">
                    Ingreso: {formatearHoraLocal(item.episodio.fecha_ingreso)} • Espera: {minutosTranscurridos(item.episodio.fecha_ingreso)} min
                  </div>
                </div>
                {prio && <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${prio.badge}`}>{prio.nombre.split('• ')[1]}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
