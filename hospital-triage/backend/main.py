from datetime import datetime
from enum import Enum
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Field, Session, SQLModel, create_engine, select

# --- CONFIGURACIÓN DB ---
DATABASE_URL = "sqlite:///./guardia_hospitalaria.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session

# --- ENUMS Y CONSTANTES ---
class EstadoAtencion(str, Enum):
    EN_TRIAGE = "EN_TRIAGE"       # Recién admitido, espera enfermería
    EN_ESPERA = "EN_ESPERA"       # Categorizado, espera médico
    EN_ATENCION = "EN_ATENCION"   # Llamado a consultorio
    FINALIZADO = "FINALIZADO"     # Alta / Derivación

class NivelPrioridad(int, Enum):
    ROJO = 1      # Resucitación / Emergencia vital (Inmediato)
    NARANJA = 2   # Muy urgente (10-15 min)
    AMARILLO = 3  # Urgente (30-60 min)
    VERDE = 4     # Menos urgente (60-120 min)
    AZUL = 5      # No urgente (hasta 240 min)

# --- MODELOS DE DATOS ---
class Paciente(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    dni: str = Field(index=True, unique=True)
    nombre: str
    apellido: str
    fecha_nacimiento: str
    telefono: Optional[str] = None
    tipo_cobertura: str  # Obra Social, Prepaga, Particular
    nombre_cobertura: Optional[str] = None
    numero_afiliado: Optional[str] = None

class EpisodioGuardia(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    paciente_id: int = Field(foreign_key="paciente.id")
    fecha_ingreso: datetime = Field(default_factory=datetime.now)
    estado: EstadoAtencion = Field(default=EstadoAtencion.EN_TRIAGE)
    
    # Datos de Triage (Enfermería)
    prioridad: Optional[NivelPrioridad] = None
    motivo_consulta: Optional[str] = None
    diagnostico_presuntivo: Optional[str] = None
    presion_arterial: Optional[str] = None
    frecuencia_cardiaca: Optional[int] = None
    temperatura: Optional[float] = None
    saturacion_o2: Optional[int] = None
    fecha_triage: Optional[datetime] = None

    # Datos de Atención Médica
    consultorio: Optional[str] = None
    fecha_llamado: Optional[datetime] = None
    evolucion_medica: Optional[str] = None
    indicaciones_alta: Optional[str] = None
    fecha_egreso: Optional[datetime] = None

# --- ESQUEMAS (DTOs) ---
class AdmisionCreate(SQLModel):
    dni: str
    nombre: str
    apellido: str
    fecha_nacimiento: str
    telefono: Optional[str] = None
    tipo_cobertura: str
    nombre_cobertura: Optional[str] = None
    numero_afiliado: Optional[str] = None

class TriageUpdate(SQLModel):
    prioridad: NivelPrioridad
    motivo_consulta: str
    diagnostico_presuntivo: str
    presion_arterial: str
    frecuencia_cardiaca: int
    temperatura: float
    saturacion_o2: int

class LlamadoRequest(SQLModel):
    consultorio: str

class EvolucionUpdate(SQLModel):
    evolucion_medica: str
    indicaciones_alta: str

class EpisodioDetalle(SQLModel):
    episodio: EpisodioGuardia
    paciente: Paciente

# --- APP FASTAPI ---
app = FastAPI(title="API Guardia Hospitalaria & Triage")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

# 1. Búsqueda de paciente por DNI (Mesa de entrada)
@app.get("/api/pacientes/{dni}", response_model=Paciente)
def buscar_paciente(dni: str, session: Session = Depends(get_session)):
    paciente = session.exec(select(Paciente).where(Paciente.dni == dni)).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    return paciente

# 2. Admisión e ingreso a guardia
@app.post("/api/admision", response_model=EpisodioDetalle)
def registrar_admision(data: AdmisionCreate, session: Session = Depends(get_session)):
    paciente = session.exec(select(Paciente).where(Paciente.dni == data.dni)).first()
    
    if paciente:
        paciente.nombre = data.nombre
        paciente.apellido = data.apellido
        paciente.fecha_nacimiento = data.fecha_nacimiento
        paciente.telefono = data.telefono
        paciente.tipo_cobertura = data.tipo_cobertura
        paciente.nombre_cobertura = data.nombre_cobertura
        paciente.numero_afiliado = data.numero_afiliado
    else:
        paciente = Paciente(**data.model_dump())
        session.add(paciente)
    
    session.commit()
    session.refresh(paciente)

    activo = session.exec(
        select(EpisodioGuardia).where(
            EpisodioGuardia.paciente_id == paciente.id,
            EpisodioGuardia.estado != EstadoAtencion.FINALIZADO
        )
    ).first()
    if activo:
        raise HTTPException(status_code=400, detail="El paciente ya posee un ingreso activo en guardia.")

    episodio = EpisodioGuardia(paciente_id=paciente.id)
    session.add(episodio)
    session.commit()
    session.refresh(episodio)

    return EpisodioDetalle(episodio=episodio, paciente=paciente)

# 3. Listar episodios activos
@app.get("/api/episodios/activos", response_model=List[EpisodioDetalle])
def listar_activos(session: Session = Depends(get_session)):
    statement = (
        select(EpisodioGuardia, Paciente)
        .join(Paciente)
        .where(EpisodioGuardia.estado != EstadoAtencion.FINALIZADO)
    )
    resultados = session.exec(statement).all()
    
    lista = [EpisodioDetalle(episodio=ep, paciente=pac) for ep, pac in resultados]
    lista.sort(key=lambda x: (x.episodio.prioridad if x.episodio.prioridad else 99, x.episodio.fecha_ingreso))
    return lista

# 4. Registrar evaluación de Triage (Enfermería)
@app.put("/api/triage/{episodio_id}", response_model=EpisodioGuardia)
def registrar_triage(episodio_id: int, data: TriageUpdate, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado")
    
    for key, value in data.model_dump().items():
        setattr(episodio, key, value)
    
    episodio.estado = EstadoAtencion.EN_ESPERA
    episodio.fecha_triage = datetime.now()
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    return episodio

# 5. Llamar paciente a consultorio (Médico)
@app.put("/api/atencion/{episodio_id}/llamar", response_model=EpisodioGuardia)
def llamar_paciente(episodio_id: int, req: LlamadoRequest, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado")
    
    episodio.estado = EstadoAtencion.EN_ATENCION
    episodio.consultorio = req.consultorio
    episodio.fecha_llamado = datetime.now()
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    return episodio

# 6. Finalizar atención y guardar evolución (Médico)
@app.put("/api/atencion/{episodio_id}/finalizar", response_model=EpisodioGuardia)
def finalizar_atencion(episodio_id: int, data: EvolucionUpdate, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado")
    
    episodio.evolucion_medica = data.evolucion_medica
    episodio.indicaciones_alta = data.indicaciones_alta
    episodio.estado = EstadoAtencion.FINALIZADO
    episodio.fecha_egreso = datetime.now()
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    return episodio
