import React, { useEffect, useState } from 'react';
import { Search, FileText, X } from 'lucide-react';
import { apiFetch } from '../services/network';
import { EpisodioDetalle, calcularEdad, formatearHoraLocal } from '../types';

export const HistorialView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<EpisodioDetalle[]>([]);
  const [detalle, setDetalle] = useState<EpisodioDetalle | null>(null);

  const buscar = async (q = '') => {
    const data = await apiFetch<EpisodioDetalle[]>(`/api/episodios/historial?q=${encodeURIComponent(q)}`);
    setItems(data);
  };

  useEffect(() => { buscar(); }, []);

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-lg font-bold text-slate-900">Historial de Episodios Finalizados</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Filtrar por DNI, apellido, diagnóstico o código..."
            className="px-3 py-1.5 border rounded-lg text-sm w-64"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && buscar(query)}
          />
          <button onClick={() => buscar(query)} className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-sm font-semibold cursor-pointer">
            <Search className="w-4 h-4" /> Filtrar
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase">
              <th className="p-3">Código</th>
              <th className="p-3">Paciente</th>
              <th className="p-3">Diagnóstico Definitivo</th>
              <th className="p-3">Egreso</th>
              <th className="p-3">Médico</th>
              <th className="p-3 text-right">Ficha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">No hay atenciones finalizadas registradas.</td></tr>
            )}
            {items.map((item) => (
              <tr key={item.episodio.id} className="hover:bg-slate-50">
                <td className="p-3 font-mono font-semibold">{item.episodio.codigo_atencion}</td>
                <td className="p-3 font-bold text-slate-900">{item.paciente.apellido}, {item.paciente.nombre} <span className="font-normal text-slate-500">({item.paciente.dni})</span></td>
                <td className="p-3">{item.episodio.diagnostico_definitivo || item.episodio.diagnostico_presuntivo}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">{item.episodio.tipo_egreso}</span></td>
                <td className="p-3 text-slate-600">{item.episodio.medico_tratante || '-'}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => setDetalle(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Ver
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detalle && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-mono text-slate-500">{detalle.episodio.codigo_atencion}</span>
                <h3 className="text-lg font-extrabold text-slate-900">{detalle.paciente.apellido}, {detalle.paciente.nombre}</h3>
                <p className="text-xs text-slate-500">
                  DNI {detalle.paciente.dni} • {calcularEdad(detalle.paciente.fecha_nacimiento)} • Ingreso {formatearHoraLocal(detalle.episodio.fecha_ingreso)} — Egreso {formatearHoraLocal(detalle.episodio.fecha_egreso)}
                </p>
              </div>
              <button onClick={() => setDetalle(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div><strong>Motivo de Consulta:</strong> {detalle.episodio.motivo_consulta || '-'}</div>
              <div><strong>Condición de Egreso:</strong> {detalle.episodio.tipo_egreso || '-'}</div>
              <div><strong>Diagnóstico Definitivo:</strong> {detalle.episodio.diagnostico_definitivo || '-'}</div>
              <div><strong>Médico Tratante:</strong> {detalle.episodio.medico_tratante || '-'}</div>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div>
                <strong className="block text-slate-900 uppercase mb-1">Evolución Médica</strong>
                <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 whitespace-pre-wrap">{detalle.episodio.evolucion_medica || '-'}</p>
              </div>
              <div>
                <strong className="block text-slate-900 uppercase mb-1">Indicaciones al Alta</strong>
                <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 whitespace-pre-wrap">{detalle.episodio.indicaciones_alta || '-'}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
