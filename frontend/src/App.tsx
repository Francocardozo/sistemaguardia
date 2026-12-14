import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, ClipboardPlus, Stethoscope, Tv, History, Wifi, WifiOff,
  Clock, Users, AlertTriangle, CheckCircle2, RefreshCw
} from 'lucide-react';
import { EpisodioDetalle, EstadisticasGuardia } from './types';
import { apiFetch, getWebSocketUrl } from './services/network';
import { AdmisionView } from './components/AdmisionView';
import { TriageView } from './components/TriageView';
import { MedicoView } from './components/MedicoView';
import { MonitorSalaView } from './components/MonitorSalaView';
import { HistorialView } from './components/HistorialView';

type Vista = 'ADMISION' | 'TRIAGE' | 'MEDICO' | 'MONITOR' | 'HISTORIAL';

export default function App() {
  const [vista, setVista] = useState<Vista>('ADMISION');
  const [episodios, setEpisodios] = useState<EpisodioDetalle[]>([]);
  const [stats, setStats] = useState<EstadisticasGuardia | null>(null);
  const [wsOnline, setWsOnline] = useState(false);
  const [latenciaMs, setLatenciaMs] = useState<number | null>(null);
  const [horaActual, setHoraActual] = useState(new Date());
  const wsRef = useRef<WebSocket | null>(null);

  const sincronizarDatos = useCallback(async () => {
    const t0 = performance.now();
    try {
      const [activos, estadisticas] = await Promise.all([
        apiFetch<EpisodioDetalle[]>('/api/episodios/activos'),
        apiFetch<EstadisticasGuardia>('/api/estadisticas'),
      ]);
      setEpisodios(activos);
      setStats(estadisticas);
      setLatenciaMs(Math.round(performance.now() - t0));
    } catch (err) {
      console.error('Error sincronizando datos de guardia:', err);
    }
  }, []);

  useEffect(() => {
    sincronizarDatos();
    let reconnectTimer: number;
    let pingTimer: number;
    let activo = true;

    const conectarWS = () => {
      if (!activo) return;
      const ws = new WebSocket(getWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        setWsOnline(true);
        sincronizarDatos();
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) ws.send('ping');
        }, 15000);
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type !== 'pong') sincronizarDatos();
        } catch {
          sincronizarDatos();
        }
      };

      ws.onclose = () => {
        setWsOnline(false);
        clearInterval(pingTimer);
        if (activo) {
          reconnectTimer = window.setTimeout(conectarWS, 2500);
        }
      };

      ws.onerror = () => ws.close();
    };

    conectarWS();
    const fallbackPoll = window.setInterval(sincronizarDatos, 20000);
    const clock = window.setInterval(() => setHoraActual(new Date()), 1000);

    return () => {
      activo = false;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      clearInterval(fallbackPoll);
      clearInterval(clock);
      wsRef.current?.close();
    };
  }, [sincronizarDatos]);

  const pendientesTriage = episodios.filter((e) => e.episodio.estado === 'EN_TRIAGE').length;
  const pendientesMedico = episodios.filter((e) => e.episodio.estado === 'EN_ESPERA' || e.episodio.estado === 'EN_ATENCION').length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md no-print">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-lg tracking-tight">SISTEMA DE <span className="text-teal-400">GUARDIA</span></h1>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Guardia & Triage v2.1
                </span>
              </div>
              <p className="text-xs text-slate-400">Gestión Hospitalaria Sincronizada en Red Local</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/80">
            <button
              onClick={() => setVista('ADMISION')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'ADMISION' ? 'bg-teal-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/70'
              }`}
            >
              <ClipboardPlus className="w-4 h-4" /> 1. Admisión
            </button>
            <button
              onClick={() => setVista('TRIAGE')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'TRIAGE' ? 'bg-teal-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/70'
              }`}
            >
              <Activity className="w-4 h-4" /> 2. Enfermería
              {pendientesTriage > 0 && (
                <span className="px-1.5 py-0.2 text-xs rounded-full bg-amber-400 text-slate-950 font-bold">{pendientesTriage}</span>
              )}
            </button>
            <button
              onClick={() => setVista('MEDICO')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'MEDICO' ? 'bg-teal-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/70'
              }`}
            >
              <Stethoscope className="w-4 h-4" /> 3. Consultorios
              {pendientesMedico > 0 && (
                <span className="px-1.5 py-0.2 text-xs rounded-full bg-sky-400 text-slate-950 font-bold">{pendientesMedico}</span>
              )}
            </button>
            <button
              onClick={() => setVista('MONITOR')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'MONITOR' ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/70'
              }`}
            >
              <Tv className="w-4 h-4" /> 4. Pantalla Sala
            </button>
            <button
              onClick={() => setVista('HISTORIAL')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                vista === 'HISTORIAL' ? 'bg-slate-600 text-white shadow' : 'text-slate-300 hover:bg-slate-700/70'
              }`}
            >
              <History className="w-4 h-4" /> Historial
            </button>
          </nav>

          <div className="flex items-center gap-3 text-xs">
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium ${
              wsOnline ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300' : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
            }`}>
              {wsOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{wsOnline ? `WS Activo (${latenciaMs ?? '-'}ms)` : 'Reconectando...'}</span>
            </div>
            <button onClick={sincronizarDatos} title="Forzar sincronización" className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <div className="text-right font-mono hidden sm:block">
              <div className="font-bold text-slate-100">{horaActual.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
              <div className="text-[10px] text-slate-400">{horaActual.toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      </header>

      {vista !== 'MONITOR' && stats && (
        <div className="bg-white border-b border-slate-200 no-print">
          <div className="max-w-[1440px] mx-auto px-4 py-2.5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
              <Users className="w-4 h-4 text-slate-600" />
              <div><span className="text-slate-500 block">Activos en Guardia</span><strong className="text-sm text-slate-900">{stats.total_activos} pacientes</strong></div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-amber-50/70 border border-amber-200/80">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <div><span className="text-amber-800 block">Sin Categorizar</span><strong className="text-sm text-amber-950">{stats.en_triage} en triage</strong></div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-sky-50/70 border border-sky-200/80">
              <Stethoscope className="w-4 h-4 text-sky-600" />
              <div><span className="text-sky-800 block">En Espera / Box</span><strong className="text-sm text-sky-950">{stats.en_espera} esp. / {stats.en_atencion} box</strong></div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
              <Clock className="w-4 h-4 text-indigo-600" />
              <div><span className="text-slate-500 block">Demora Promedio</span><strong className="text-sm text-slate-900">{stats.tiempo_promedio_espera_min} min</strong></div>
            </div>
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-emerald-50/70 border border-emerald-200/80 col-span-2 sm:col-span-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <div><span className="text-emerald-800 block">Egresos Hoy</span><strong className="text-sm text-emerald-950">{stats.finalizados_hoy} altas</strong></div>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-[1440px] w-full mx-auto px-4 py-6 flex-1">
        {vista === 'ADMISION' && <AdmisionView onSuccess={sincronizarDatos} />}
        {vista === 'TRIAGE' && <TriageView episodios={episodios} onSuccess={sincronizarDatos} />}
        {vista === 'MEDICO' && <MedicoView episodios={episodios} onSuccess={sincronizarDatos} />}
        {vista === 'MONITOR' && <MonitorSalaView episodios={episodios} />}
        {vista === 'HISTORIAL' && <HistorialView />}
      </main>
    </div>
  );
}
