export type EstadoAtencion = 'EN_TRIAGE' | 'EN_ESPERA' | 'EN_ATENCION' | 'FINALIZADO';

export interface Paciente {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  telefono?: string;
  tipo_cobertura: string;
  nombre_cobertura?: string;
  numero_afiliado?: string;
}

export interface EpisodioGuardia {
  id: number;
  paciente_id: number;
  fecha_ingreso: string;
  estado: EstadoAtencion;
  prioridad?: number;
  motivo_consulta?: string;
  diagnostico_presuntivo?: string;
  presion_arterial?: string;
  frecuencia_cardiaca?: number;
  temperatura?: number;
  saturacion_o2?: number;
  fecha_triage?: string;
  consultorio?: string;
  fecha_llamado?: string;
  evolucion_medica?: string;
  indicaciones_alta?: string;
}

export interface EpisodioDetalle {
  episodio: EpisodioGuardia;
  paciente: Paciente;
}

export const PRIORIDADES_CONFIG: Record<number, { label: string; color: string; badge: string; tiempo: string }> = {
  1: { label: 'ROJO - Emergencia', color: 'border-red-600 bg-red-50', badge: 'bg-red-600 text-white', tiempo: 'Inmediato' },
  2: { label: 'NARANJA - Muy Urgente', color: 'border-orange-500 bg-orange-50', badge: 'bg-orange-500 text-white', tiempo: '15 min' },
  3: { label: 'AMARILLO - Urgente', color: 'border-yellow-400 bg-yellow-50', badge: 'bg-yellow-400 text-slate-900', tiempo: '60 min' },
  4: { label: 'VERDE - Menos Urgente', color: 'border-emerald-500 bg-emerald-50', badge: 'bg-emerald-500 text-white', tiempo: '120 min' },
  5: { label: 'AZUL - No Urgente', color: 'border-blue-500 bg-blue-50', badge: 'bg-blue-500 text-white', tiempo: '240 min' },
};
