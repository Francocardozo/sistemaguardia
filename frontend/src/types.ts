export type EstadoAtencion = 'EN_TRIAGE' | 'EN_ESPERA' | 'EN_ATENCION' | 'FINALIZADO';

export interface Paciente {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  sexo?: string;
  telefono?: string;
  alergias?: string;
  tipo_cobertura: string;
  nombre_cobertura?: string;
  numero_afiliado?: string;
}

export interface EpisodioGuardia {
  id: number;
  codigo_atencion: string;
  paciente_id: number;
  fecha_ingreso: string;
  estado: EstadoAtencion;
  modo_llegada: string;
  prioridad?: number;
  motivo_consulta?: string;
  diagnostico_presuntivo?: string;
  observaciones_enfermeria?: string;
  presion_arterial?: string;
  frecuencia_cardiaca?: number;
  frecuencia_respiratoria?: number;
  temperatura?: number;
  saturacion_o2?: number;
  glucemia?: number;
  escala_dolor?: number;
  fecha_triage?: string;
  consultorio?: string;
  medico_tratante?: string;
  fecha_llamado?: string;
  cantidad_llamados?: number;
  evolucion_medica?: string;
  diagnostico_definitivo?: string;
  indicaciones_alta?: string;
  tipo_egreso?: string;
  fecha_egreso?: string;
}

export interface EpisodioDetalle {
  episodio: EpisodioGuardia;
  paciente: Paciente;
}

export interface EstadisticasGuardia {
  total_activos: number;
  en_triage: number;
  en_espera: number;
  en_atencion: number;
  finalizados_hoy: number;
  tiempo_promedio_espera_min: number;
  por_prioridad: Record<number, number>;
  clientes_conectados_ws: number;
}

export const PRIORIDADES_CONFIG: Record<number, {
  nombre: string; categoria: string; border: string; bgSoft: string; badge: string; tiempoMaxMin: number; tiempoTexto: string;
}> = {
  1: { nombre: 'Nivel I • ROJO', categoria: 'Resucitación', border: 'border-rose-600', bgSoft: 'bg-rose-50', badge: 'bg-rose-600 text-white', tiempoMaxMin: 0, tiempoTexto: 'Inmediato' },
  2: { nombre: 'Nivel II • NARANJA', categoria: 'Emergencia', border: 'border-orange-500', bgSoft: 'bg-orange-50', badge: 'bg-orange-500 text-white', tiempoMaxMin: 15, tiempoTexto: '15 min' },
  3: { nombre: 'Nivel III • AMARILLO', categoria: 'Urgente', border: 'border-amber-400', bgSoft: 'bg-amber-50', badge: 'bg-amber-400 text-slate-950', tiempoMaxMin: 60, tiempoTexto: '60 min' },
  4: { nombre: 'Nivel IV • VERDE', categoria: 'Menos Urgente', border: 'border-emerald-500', bgSoft: 'bg-emerald-50', badge: 'bg-emerald-600 text-white', tiempoMaxMin: 120, tiempoTexto: '120 min' },
  5: { nombre: 'Nivel V • AZUL', categoria: 'No Urgente', border: 'border-sky-500', bgSoft: 'bg-sky-50', badge: 'bg-sky-600 text-white', tiempoMaxMin: 240, tiempoTexto: '240 min' },
};

export const calcularEdad = (fechaNac: string): string => {
  const parts = fechaNac.split('-').map(Number);
  const nac = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(fechaNac);
  if (Number.isNaN(nac.getTime())) return '-';
  const hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  if (hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())) edad--;
  return `${Math.max(0, edad)} años`;
};

export const minutosTranscurridos = (iso: string): number => {
  const hasTz = /([zZ]|[+-]\d{2}:\d{2})$/.test(iso);
  const parsed = new Date(hasTz ? iso : `${iso}Z`).getTime();
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((Date.now() - parsed) / 60000));
};

export const formatearHoraLocal = (iso?: string): string => {
  if (!iso) return '-';
  const hasTz = /([zZ]|[+-]\d{2}:\d{2})$/.test(iso);
  const d = new Date(hasTz ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
