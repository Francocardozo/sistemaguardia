import React, { useEffect, useRef } from 'react';
import { EpisodioDetalle, PRIORIDADES_CONFIG } from '../types';

interface Props {
  episodios: EpisodioDetalle[];
}

export const MonitorSalaView: React.FC<Props> = ({ episodios }) => {
  const llamados = episodios.filter((e) => e.episodio.estado === 'EN_ATENCION');
  const enEspera = episodios.filter((e) => e.episodio.estado === 'EN_ESPERA');
  const ultimoLlamadoRef = useRef<string>('');

  const reproducirAlerta = () => {
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Audio bloqueado hasta interacción del usuario
    }
  };

  useEffect(() => {
    const firmaActual = llamados.map((l) => `${l.episodio.id}-${l.episodio.fecha_llamado}`).join('|');
    if (firmaActual && firmaActual !== ultimoLlamadoRef.current) {
      if (ultimoLlamadoRef.current !== '') {
        reproducirAlerta();
      }
      ultimoLlamadoRef.current = firmaActual;
    }
  }, [llamados]);

  return (
    <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl min-h-[75vh] grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-extrabold tracking-wide text-emerald-400 uppercase">Llamado a Consultorio</h2>
          <button onClick={reproducirAlerta} className="text-xs bg-slate-800 px-3 py-1 rounded text-slate-300 hover:bg-slate-700 cursor-pointer">
            Probar Sonido
          </button>
        </div>

        <div className="space-y-4 flex-1">
          {llamados.length === 0 ? (
            <div className="h-48 border border-slate-700 rounded-xl flex items-center justify-center text-slate-500 text-lg">
              Aguardando próximos llamados...
            </div>
          ) : (
            llamados.map((item) => (
              <div key={item.episodio.id} className="bg-emerald-600/20 border-2 border-emerald-400 p-6 rounded-xl animate-pulse">
                <div className="text-sm uppercase tracking-wider text-emerald-300 font-semibold">Dirigirse a</div>
                <div className="text-3xl font-black text-white mb-2">{item.episodio.consultorio}</div>
                <div className="text-4xl font-extrabold text-amber-300">
                  {item.paciente.apellido.toUpperCase()}, {item.paciente.nombre}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-5 bg-slate-800 p-5 rounded-xl border border-slate-700">
        <h3 className="text-lg font-bold text-slate-200 mb-4 border-b border-slate-700 pb-2">
          Próximos en Sala de Espera ({enEspera.length})
        </h3>
        <div className="space-y-3">
          {enEspera.length === 0 && (
            <p className="text-sm text-slate-400">No hay pacientes en espera.</p>
          )}
          {enEspera.map((item) => {
            const prio = item.episodio.prioridad ? PRIORIDADES_CONFIG[item.episodio.prioridad] : null;
            return (
              <div key={item.episodio.id} className="flex items-center justify-between bg-slate-900/80 p-3.5 rounded-lg border border-slate-700">
                <div>
                  <div className="font-bold text-lg">{item.paciente.apellido}, {item.paciente.nombre[0]}.</div>
                  <div className="text-xs text-slate-400">
                    Ingreso: {new Date(item.episodio.fecha_ingreso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                {prio && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${prio.badge}`}>
                    {prio.label.split(' - ')[0]}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
