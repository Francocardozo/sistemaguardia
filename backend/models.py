from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from pydantic import field_validator
from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class EstadoAtencion(str, Enum):
    EN_TRIAGE = "EN_TRIAGE"
    EN_ESPERA = "EN_ESPERA"
    EN_ATENCION = "EN_ATENCION"
    FINALIZADO = "FINALIZADO"


class NivelPrioridad(int, Enum):
    ROJO = 1
    NARANJA = 2
    AMARILLO = 3
    VERDE = 4
    AZUL = 5


class Paciente(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    dni: str = Field(index=True, unique=True)
    nombre: str
    apellido: str
    fecha_nacimiento: str
    sexo: Optional[str] = Field(default="No especificado")
    telefono: Optional[str] = None
    alergias: Optional[str] = Field(default="Sin alergias conocidas")
    tipo_cobertura: str
    nombre_cobertura: Optional[str] = None
    numero_afiliado: Optional[str] = None
    creado_en: datetime = Field(default_factory=utc_now)


class EpisodioGuardia(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    codigo_atencion: str = Field(index=True, unique=True)
    paciente_id: int = Field(foreign_key="paciente.id", index=True)
    fecha_ingreso: datetime = Field(default_factory=utc_now, index=True)
    estado: EstadoAtencion = Field(default=EstadoAtencion.EN_TRIAGE, index=True)
    modo_llegada: str = Field(default="Ambulatorio")

    prioridad: Optional[NivelPrioridad] = Field(default=None, index=True)
    motivo_consulta: Optional[str] = None
    diagnostico_presuntivo: Optional[str] = None
    observaciones_enfermeria: Optional[str] = None
    presion_arterial: Optional[str] = None
    frecuencia_cardiaca: Optional[int] = None
    frecuencia_respiratoria: Optional[int] = None
    temperatura: Optional[float] = None
    saturacion_o2: Optional[int] = None
    glucemia: Optional[int] = None
    escala_dolor: Optional[int] = None
    fecha_triage: Optional[datetime] = None

    consultorio: Optional[str] = None
    medico_tratante: Optional[str] = None
    fecha_llamado: Optional[datetime] = None
    cantidad_llamados: int = Field(default=0)
    evolucion_medica: Optional[str] = None
    diagnostico_definitivo: Optional[str] = None
    indicaciones_alta: Optional[str] = None
    tipo_egreso: Optional[str] = None
    fecha_egreso: Optional[datetime] = None


class AdmisionCreate(SQLModel):
    dni: str
    nombre: str
    apellido: str
    fecha_nacimiento: str
    sexo: Optional[str] = "No especificado"
    telefono: Optional[str] = None
    alergias: Optional[str] = "Sin alergias conocidas"
    tipo_cobertura: str
    nombre_cobertura: Optional[str] = None
    numero_afiliado: Optional[str] = None
    modo_llegada: str = "Ambulatorio"

    @field_validator("dni")
    @classmethod
    def limpiar_dni(cls, v: str) -> str:
        clean = v.strip().replace(".", "").replace("-", "")
        if len(clean) < 5:
            raise ValueError("El DNI debe contener al menos 5 caracteres.")
        return clean

    @field_validator("nombre", "apellido")
    @classmethod
    def limpiar_nombre(cls, v: str) -> str:
        clean = " ".join(v.strip().split())
        if not clean:
            raise ValueError("Nombre y apellido son obligatorios.")
        return clean


class TriageUpdate(SQLModel):
    prioridad: NivelPrioridad
    motivo_consulta: str
    diagnostico_presuntivo: str
    observaciones_enfermeria: Optional[str] = None
    presion_arterial: str
    frecuencia_cardiaca: int = Field(ge=20, le=260)
    frecuencia_respiratoria: Optional[int] = Field(default=16, ge=5, le=80)
    temperatura: float = Field(ge=30.0, le=44.0)
    saturacion_o2: int = Field(ge=40, le=100)
    glucemia: Optional[int] = Field(default=None, ge=15, le=900)
    escala_dolor: Optional[int] = Field(default=0, ge=0, le=10)


class LlamadoRequest(SQLModel):
    consultorio: str
    medico_tratante: Optional[str] = None


class EvolucionUpdate(SQLModel):
    diagnostico_definitivo: str
    evolucion_medica: str
    indicaciones_alta: str
    tipo_egreso: str = "Alta Médica"
    medico_tratante: Optional[str] = None


class EpisodioDetalle(SQLModel):
    episodio: EpisodioGuardia
    paciente: Paciente


class EstadisticasGuardia(SQLModel):
    total_activos: int
    en_triage: int
    en_espera: int
    en_atencion: int
    finalizados_hoy: int
    tiempo_promedio_espera_min: float
    por_prioridad: dict[int, int]
    clientes_conectados_ws: int
