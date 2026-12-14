import React, { useState } from 'react';
import { Search, UserPlus, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../services/network';
import { Paciente, EpisodioDetalle } from '../types';

export const AdmisionView: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const [dniBuscar, setDniBuscar] = useState('');
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [form, setForm] = useState({
    dni: '', nombre: '', apellido: '', fecha_nacimiento: '', sexo: 'No especificado',
    telefono: '', alergias: 'Sin alergias conocidas', tipo_cobertura: 'Obra Social',
    nombre_cobertura: '', numero_afiliado: '', modo_llegada: 'Ambulatorio',
  });

  const buscarPorDni = async () => {
    const limpio = dniBuscar.trim().replace(/[.-]/g, '');
    if (!limpio) return;
    setMensaje(null);
    setLoading(true);
    try {
      const p = await apiFetch<Paciente>(`/api/pacientes/${limpio}`);
      setForm({
        ...form,
        dni: p.dni, nombre: p.nombre, apellido: p.apellido,
        fecha_nacimiento: p.fecha_nacimiento, sexo: p.sexo || 'No especificado',
        telefono: p.telefono || '', alergias: p.alergias || 'Sin alergias conocidas',
        tipo_cobertura: p.tipo_cobertura, nombre_cobertura: p.nombre_cobertura || '',
        numero_afiliado: p.numero_afiliado || '',
      });
      setMensaje({ tipo: 'ok', texto: 'Paciente registrado en padrón. Verifique cobertura y alergias.' });
    } catch {
      setForm({ ...form, dni: limpio, nombre: '', apellido: '', fecha_nacimiento: '', telefono: '', nombre_cobertura: '', numero_afiliado: '' });
      setMensaje({ tipo: 'err', texto: 'Paciente nuevo en el sistema. Complete ficha filiatoria.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    setLoading(true);
    try {
      const res = await apiFetch<EpisodioDetalle>('/api/admision', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMensaje({ tipo: 'ok', texto: `Ingreso ${res.episodio.codigo_atencion} generado para ${form.apellido}, ${form.nombre}.` });
      setForm({
        dni: '', nombre: '', apellido: '', fecha_nacimiento: '', sexo: 'No especificado',
        telefono: '', alergias: 'Sin alergias conocidas', tipo_cobertura: 'Obra Social',
        nombre_cobertura: '', numero_afiliado: '', modo_llegada: 'Ambulatorio',
      });
      setDniBuscar('');
      onSuccess();
    } catch (err: any) {
      setMensaje({ tipo: 'err', texto: err.message || 'Error al registrar admisión.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
        <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700"><UserPlus className="w-6 h-6" /></div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Admisión y Recepción de Guardia</h2>
          <p className="text-xs text-slate-500">Búsqueda rápida por DNI e ingreso inmediato a cola de Triage</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
        <input
          type="text"
          placeholder="Ingrese DNI del paciente (sin puntos)..."
          className="flex-1 px-3.5 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-sm"
          value={dniBuscar}
          onChange={(e) => setDniBuscar(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPorDni())}
        />
        <button type="button" onClick={buscarPorDni} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 text-sm font-semibold cursor-pointer disabled:opacity-50">
          <Search className="w-4 h-4" /> Buscar Padrón
        </button>
      </div>

      {mensaje && (
        <div className={`flex items-center gap-2 p-3.5 mb-5 rounded-xl text-sm font-medium border ${
          mensaje.tipo === 'ok' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {mensaje.tipo === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{mensaje.texto}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">DNI *</label>
          <input required type="text" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Apellido *</label>
          <input required type="text" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Nombre *</label>
          <input required type="text" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Fecha Nacimiento *</label>
          <input required type="date" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.fecha_nacimiento} onChange={(e) => setForm({ ...form, fecha_nacimiento: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Sexo Biológico</label>
          <select className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-sm" value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value })}>
            <option>No especificado</option>
            <option>Femenino</option>
            <option>Masculino</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Teléfono Contacto</label>
          <input type="text" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Modo de Arribo *</label>
          <select className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-sm" value={form.modo_llegada} onChange={(e) => setForm({ ...form, modo_llegada: e.target.value })}>
            <option>Ambulatorio</option>
            <option>Ambulancia SAME/Privada</option>
            <option>Derivado de Otro Centro</option>
            <option>Vía Pública / Policial</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="flex items-center gap-1 text-xs font-bold uppercase text-rose-700 mb-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Alergias Conocidas
          </label>
          <input type="text" className="w-full p-2.5 border border-rose-200 bg-rose-50/40 rounded-lg text-sm" value={form.alergias} onChange={(e) => setForm({ ...form, alergias: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Cobertura *</label>
          <select className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-sm" value={form.tipo_cobertura} onChange={(e) => setForm({ ...form, tipo_cobertura: e.target.value })}>
            <option value="Obra Social">Obra Social</option>
            <option value="Prepaga">Prepaga</option>
            <option value="ART">ART / Accidente Laboral</option>
            <option value="Particular">Particular / Sin Cobertura</option>
          </select>
        </div>
        {form.tipo_cobertura !== 'Particular' && (
          <>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Entidad *</label>
              <input required type="text" placeholder="Ej: OSDE, PAMI, IOSPER..." className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.nombre_cobertura} onChange={(e) => setForm({ ...form, nombre_cobertura: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">N° Afiliado *</label>
              <input required type="text" className="w-full p-2.5 border border-slate-300 rounded-lg text-sm" value={form.numero_afiliado} onChange={(e) => setForm({ ...form, numero_afiliado: e.target.value })} />
            </div>
          </>
        )}
        <div className="md:col-span-3 pt-2">
          <button type="submit" disabled={loading} className="w-full py-3 bg-teal-600 text-white font-bold rounded-xl hover:bg-teal-700 transition shadow-sm cursor-pointer disabled:opacity-50">
            {loading ? 'Registrando...' : 'Registrar Ingreso y Derivar a Enfermería (Triage)'}
          </button>
        </div>
      </form>
    </div>
  );
};
