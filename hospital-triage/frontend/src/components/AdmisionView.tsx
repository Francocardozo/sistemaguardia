import React, { useState } from 'react';

interface Props {
  apiUrl: string;
  onSuccess: () => void;
}

export const AdmisionView: React.FC<Props> = ({ apiUrl, onSuccess }) => {
  const [dniBuscar, setDniBuscar] = useState('');
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [form, setForm] = useState({
    dni: '',
    nombre: '',
    apellido: '',
    fecha_nacimiento: '',
    telefono: '',
    tipo_cobertura: 'Obra Social',
    nombre_cobertura: '',
    numero_afiliado: '',
  });

  const buscarPorDni = async () => {
    if (!dniBuscar.trim()) return;
    setMensaje(null);
    try {
      const res = await fetch(`${apiUrl}/api/pacientes/${dniBuscar.trim()}`);
      if (res.ok) {
        const data = await res.json();
        setForm({
          dni: data.dni,
          nombre: data.nombre,
          apellido: data.apellido,
          fecha_nacimiento: data.fecha_nacimiento,
          telefono: data.telefono || '',
          tipo_cobertura: data.tipo_cobertura,
          nombre_cobertura: data.nombre_cobertura || '',
          numero_afiliado: data.numero_afiliado || '',
        });
        setMensaje({ tipo: 'ok', texto: 'Paciente encontrado. Verifique cobertura y confirme ingreso.' });
      } else {
        setForm({ ...form, dni: dniBuscar.trim(), nombre: '', apellido: '', fecha_nacimiento: '', telefono: '', nombre_cobertura: '', numero_afiliado: '' });
        setMensaje({ tipo: 'err', texto: 'Paciente nuevo. Complete los datos filiatorios.' });
      }
    } catch {
      setMensaje({ tipo: 'err', texto: 'Error de conexión con el servidor.' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    try {
      const res = await fetch(`${apiUrl}/api/admision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMensaje({ tipo: 'err', texto: data.detail || 'Error al registrar admisión' });
        return;
      }
      setMensaje({ tipo: 'ok', texto: `Ingreso registrado para ${form.apellido}, ${form.nombre}. Derivado a Triage.` });
      setForm({ dni: '', nombre: '', apellido: '', fecha_nacimiento: '', telefono: '', tipo_cobertura: 'Obra Social', nombre_cobertura: '', numero_afiliado: '' });
      setDniBuscar('');
      onSuccess();
    } catch {
      setMensaje({ tipo: 'err', texto: 'Error de red al guardar.' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <h2 className="text-xl font-bold text-slate-800 mb-4">Admisión de Pacientes - Mesa de Entrada</h2>
      
      <div className="flex gap-2 mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
        <input
          type="text"
          placeholder="Ingrese DNI para buscar..."
          className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          value={dniBuscar}
          onChange={(e) => setDniBuscar(e.target.value)}
        />
        <button
          type="button"
          onClick={buscarPorDni}
          className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 font-medium cursor-pointer"
        >
          Buscar DNI
        </button>
      </div>

      {mensaje && (
        <div className={`p-3 mb-4 rounded-lg text-sm font-medium ${mensaje.tipo === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {mensaje.texto}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">DNI *</label>
          <input required type="text" className="w-full p-2 border rounded-lg" value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Fecha de Nacimiento *</label>
          <input required type="date" className="w-full p-2 border rounded-lg" value={form.fecha_nacimiento} onChange={(e) => setForm({ ...form, fecha_nacimiento: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Apellido *</label>
          <input required type="text" className="w-full p-2 border rounded-lg" value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre *</label>
          <input required type="text" className="w-full p-2 border rounded-lg" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
          <input type="text" className="w-full p-2 border rounded-lg" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de Cobertura *</label>
          <select className="w-full p-2 border rounded-lg bg-white" value={form.tipo_cobertura} onChange={(e) => setForm({ ...form, tipo_cobertura: e.target.value })}>
            <option value="Obra Social">Obra Social</option>
            <option value="Prepaga">Prepaga</option>
            <option value="Particular">Particular</option>
          </select>
        </div>
        {form.tipo_cobertura !== 'Particular' && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Obra Social / Prepaga *</label>
              <input required type="text" placeholder="Ej: OSDE, IOSPER, Swiss Medical" className="w-full p-2 border rounded-lg" value={form.nombre_cobertura} onChange={(e) => setForm({ ...form, nombre_cobertura: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">N° de Afiliado *</label>
              <input required type="text" className="w-full p-2 border rounded-lg" value={form.numero_afiliado} onChange={(e) => setForm({ ...form, numero_afiliado: e.target.value })} />
            </div>
          </>
        )}
        <div className="md:col-span-2 mt-2">
          <button type="submit" className="w-full py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 cursor-pointer">
            Confirmar Admisión y Enviar a Triage
          </button>
        </div>
      </form>
    </div>
  );
};
