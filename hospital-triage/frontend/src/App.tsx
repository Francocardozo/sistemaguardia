import React, { useEffect, useState } from 'react';
import { EpisodioDetalle } from './types';
import { AdmisionView } from './components/AdmisionView';
import { TriageView } from './components/TriageView';
import { MedicoView } from './components/MedicoView';
import { MonitorSalaView } from './components/MonitorSalaView';

const API_URL = 'http://localhost:8000';

type Vista = 'ADMISION' | 'TRIAGE' | 'MEDICO' | 'MONITOR';

export default function App() {
  const [vista, setVista] = useState<Vista>('ADMISION');
  const [episodios, setEpisodios] = useState<EpisodioDetalle[]>([]);

  const cargarEpisodios = async () => {
    try {
      const res = await fetch(`${API_URL}/api/episodios/activos`);
      if (res.ok) {
        const data = await res.json();
        setEpisodios(data);
      }
    } catch (err) {
      console.error('Error sincronizando guardia:', err);
    }
  };

  useEffect(() => {
    cargarEpisodios();
    const intervalo = setInterval(cargarEpisodios, 4000);
    return () => clearInterval(intervalo);
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
            <h1 className="font-extrabold text-lg tracking-tight text-slate-800">SIGHO • Guardia & Triage</h1>
          </div>

          <nav className="flex flex-wrap gap-2">
            <button onClick={() => setVista('ADMISION')} className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${vista === 'ADMISION' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              1. Mesa de Entrada
            </button>
            <button onClick={() => setVista('TRIAGE')} className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${vista === 'TRIAGE' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              2. Enfermería (Triage)
            </button>
            <button onClick={() => setVista('MEDICO')} className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${vista === 'MEDICO' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              3. Consultorio Médico
            </button>
            <button onClick={() => setVista('MONITOR')} className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer ${vista === 'MONITOR' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              4. Pantalla Sala de Espera
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {vista === 'ADMISION' && <AdmisionView apiUrl={API_URL} onSuccess={cargarEpisodios} />}
        {vista === 'TRIAGE' && <TriageView apiUrl={API_URL} episodios={episodios} onSuccess={cargarEpisodios} />}
        {vista === 'MEDICO' && <MedicoView apiUrl={API_URL} episodios={episodios} onSuccess={cargarEpisodios} />}
        {vista === 'MONITOR' && <MonitorSalaView episodios={episodios} />}
      </main>
    </div>
  );
}
