import socket
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlmodel import Session, select

from config import settings
from database import create_db_and_tables, engine, get_session
from models import (
    AdmisionCreate,
    EpisodioDetalle,
    EpisodioGuardia,
    EstadisticasGuardia,
    EstadoAtencion,
    EvolucionUpdate,
    LlamadoRequest,
    NivelPrioridad,
    Paciente,
    TriageUpdate,
    utc_now,
)
from ws_manager import manager


def asegurar_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def generar_codigo_atencion() -> str:
    return f"GD-{utc_now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"


def obtener_ip_local() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def seed_initial_data() -> None:
    if not settings.SEED_DEMO_DATA:
        return
    with Session(engine) as session:
        if session.exec(select(Paciente)).first():
            return

        p1 = Paciente(
            dni="28456123", nombre="Martín", apellido="Gómez",
            fecha_nacimiento="1981-05-14", sexo="Masculino", telefono="343-4551234",
            alergias="Penicilina", tipo_cobertura="Obra Social",
            nombre_cobertura="OSDE 310", numero_afiliado="4512-8890-01",
        )
        p2 = Paciente(
            dni="35987654", nombre="Lucía", apellido="Fernández",
            fecha_nacimiento="1991-11-22", sexo="Femenino", telefono="343-4119876",
            alergias="Sin alergias conocidas", tipo_cobertura="Prepaga",
            nombre_cobertura="Swiss Medical", numero_afiliado="9901-3321-00",
        )
        p3 = Paciente(
            dni="16234890", nombre="Carlos Alberto", apellido="Rodríguez",
            fecha_nacimiento="1963-02-09", sexo="Masculino", telefono="343-5023411",
            alergias="AINEs / Ibuprofeno", tipo_cobertura="Obra Social",
            nombre_cobertura="PAMI", numero_afiliado="150987654300",
        )
        session.add_all([p1, p2, p3])
        session.commit()
        for p in (p1, p2, p3):
            session.refresh(p)

        now = utc_now()
        session.add_all([
            EpisodioGuardia(
                codigo_atencion=generar_codigo_atencion(), paciente_id=p3.id,
                fecha_ingreso=now, estado=EstadoAtencion.EN_ESPERA,
                modo_llegada="Ambulancia SAME/Privada", prioridad=NivelPrioridad.NARANJA,
                motivo_consulta="Dolor opresivo retroesternal irradiado a brazo izquierdo",
                diagnostico_presuntivo="Síndrome coronario agudo a descartar",
                observaciones_enfermeria="Paciente diaforético, vía periférica colocada.",
                presion_arterial="155/95", frecuencia_cardiaca=104, frecuencia_respiratoria=22,
                temperatura=36.5, saturacion_o2=94, glucemia=128, escala_dolor=8, fecha_triage=now,
            ),
            EpisodioGuardia(
                codigo_atencion=generar_codigo_atencion(), paciente_id=p2.id,
                fecha_ingreso=now, estado=EstadoAtencion.EN_ESPERA,
                modo_llegada="Ambulatorio", prioridad=NivelPrioridad.AMARILLO,
                motivo_consulta="Fiebre de 39.2°C de 48 hs y odinofagia intensa",
                diagnostico_presuntivo="Faringoamigdalitis aguda exudativa",
                presion_arterial="118/75", frecuencia_cardiaca=96, frecuencia_respiratoria=18,
                temperatura=38.9, saturacion_o2=98, glucemia=95, escala_dolor=6, fecha_triage=now,
            ),
            EpisodioGuardia(
                codigo_atencion=generar_codigo_atencion(), paciente_id=p1.id,
                fecha_ingreso=now, estado=EstadoAtencion.EN_TRIAGE, modo_llegada="Ambulatorio",
            ),
        ])
        session.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    seed_initial_data()
    ip_local = obtener_ip_local()
    print(f"\n[SISTEMA DE GUARDIA] Servidor activo en red local: http://{ip_local}:{settings.PORT}")
    print(f"[SISTEMA DE GUARDIA] Documentación OpenAPI:       http://{ip_local}:{settings.PORT}/docs\n")
    yield


app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION, lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "server_time": utc_now().isoformat(),
        "local_ip": obtener_ip_local(),
        "ws_clients": manager.count,
    }


@app.websocket("/ws/guardia")
async def websocket_guardia(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text('{"type":"pong"}')
    except (WebSocketDisconnect, Exception):
        manager.disconnect(websocket)


@app.get("/api/pacientes/{dni}", response_model=Paciente)
def buscar_paciente(dni: str, session: Session = Depends(get_session)):
    dni_limpio = dni.strip().replace(".", "").replace("-", "")
    paciente = session.exec(select(Paciente).where(Paciente.dni == dni_limpio)).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado en el padrón.")
    return paciente


@app.post("/api/admision", response_model=EpisodioDetalle)
async def registrar_admision(data: AdmisionCreate, session: Session = Depends(get_session)):
    paciente = session.exec(select(Paciente).where(Paciente.dni == data.dni)).first()
    if paciente:
        for field in (
            "nombre",
            "apellido",
            "fecha_nacimiento",
            "sexo",
            "telefono",
            "tipo_cobertura",
            "nombre_cobertura",
            "numero_afiliado",
        ):
            setattr(paciente, field, getattr(data, field))
        paciente.alergias = (data.alergias or "").strip() or "Sin alergias conocidas"
    else:
        payload = data.model_dump(exclude={"modo_llegada"})
        payload["alergias"] = (payload.get("alergias") or "").strip() or "Sin alergias conocidas"
        paciente = Paciente(**payload)
        session.add(paciente)

    session.commit()
    session.refresh(paciente)

    activo = session.exec(
        select(EpisodioGuardia).where(
            EpisodioGuardia.paciente_id == paciente.id,
            EpisodioGuardia.estado != EstadoAtencion.FINALIZADO,
        )
    ).first()
    if activo:
        raise HTTPException(
            status_code=400,
            detail=f"El paciente ya posee un ingreso activo ({activo.codigo_atencion}).",
        )

    episodio = EpisodioGuardia(
        codigo_atencion=generar_codigo_atencion(),
        paciente_id=paciente.id,
        modo_llegada=data.modo_llegada,
    )
    session.add(episodio)
    session.commit()
    session.refresh(episodio)

    await manager.broadcast("ADMISION_CREADA", {"episodio_id": episodio.id})
    return EpisodioDetalle(episodio=episodio, paciente=paciente)


@app.get("/api/episodios/activos", response_model=List[EpisodioDetalle])
def listar_activos(session: Session = Depends(get_session)):
    resultados = session.exec(
        select(EpisodioGuardia, Paciente)
        .join(Paciente)
        .where(EpisodioGuardia.estado != EstadoAtencion.FINALIZADO)
    ).all()
    lista = [EpisodioDetalle(episodio=ep, paciente=pac) for ep, pac in resultados]
    lista.sort(
        key=lambda x: (
            x.episodio.prioridad.value if x.episodio.prioridad else 99,
            asegurar_utc(x.episodio.fecha_ingreso) or datetime.max.replace(tzinfo=timezone.utc),
        )
    )
    return lista


@app.get("/api/episodios/historial", response_model=List[EpisodioDetalle])
def listar_historial(
    q: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    session: Session = Depends(get_session),
):
    resultados = session.exec(
        select(EpisodioGuardia, Paciente)
        .join(Paciente)
        .where(EpisodioGuardia.estado == EstadoAtencion.FINALIZADO)
        .order_by(EpisodioGuardia.fecha_egreso.desc())
    ).all()
    termino = q.strip().lower() if q else None
    lista: List[EpisodioDetalle] = []
    for ep, pac in resultados:
        campos = [
            pac.dni,
            pac.apellido,
            pac.nombre,
            ep.codigo_atencion,
            ep.diagnostico_definitivo or "",
            ep.medico_tratante or "",
        ]
        if termino and not any(termino in val.lower() for val in campos):
            continue
        lista.append(EpisodioDetalle(episodio=ep, paciente=pac))
        if len(lista) >= limit:
            break
    return lista


@app.get("/api/estadisticas", response_model=EstadisticasGuardia)
def obtener_estadisticas(session: Session = Depends(get_session)):
    activos = session.exec(
        select(EpisodioGuardia).where(EpisodioGuardia.estado != EstadoAtencion.FINALIZADO)
    ).all()
    now = utc_now()
    hoy_utc = now.date()
    finalizados = session.exec(
        select(EpisodioGuardia).where(EpisodioGuardia.estado == EstadoAtencion.FINALIZADO)
    ).all()
    finalizados_hoy = [
        e for e in finalizados
        if e.fecha_egreso and asegurar_utc(e.fecha_egreso).date() == hoy_utc
    ]

    esperas = []
    for e in activos:
        if e.estado in (EstadoAtencion.EN_TRIAGE, EstadoAtencion.EN_ESPERA):
            ingreso = asegurar_utc(e.fecha_ingreso)
            if ingreso:
                esperas.append(max(0.0, (now - ingreso).total_seconds() / 60.0))

    por_prio = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    for e in activos:
        if e.prioridad:
            por_prio[e.prioridad.value] = por_prio.get(e.prioridad.value, 0) + 1

    return EstadisticasGuardia(
        total_activos=len(activos),
        en_triage=sum(1 for e in activos if e.estado == EstadoAtencion.EN_TRIAGE),
        en_espera=sum(1 for e in activos if e.estado == EstadoAtencion.EN_ESPERA),
        en_atencion=sum(1 for e in activos if e.estado == EstadoAtencion.EN_ATENCION),
        finalizados_hoy=len(finalizados_hoy),
        tiempo_promedio_espera_min=round(sum(esperas) / len(esperas), 1) if esperas else 0.0,
        por_prioridad=por_prio,
        clientes_conectados_ws=manager.count,
    )


@app.put("/api/triage/{episodio_id}", response_model=EpisodioGuardia)
async def registrar_triage(episodio_id: int, data: TriageUpdate, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado.")
    if episodio.estado == EstadoAtencion.FINALIZADO:
        raise HTTPException(status_code=400, detail="No se puede modificar el triage de un episodio finalizado.")
    for key, value in data.model_dump().items():
        setattr(episodio, key, value)
    episodio.estado = EstadoAtencion.EN_ESPERA
    episodio.fecha_triage = utc_now()
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    await manager.broadcast("TRIAGE_COMPLETADO", {"episodio_id": episodio.id, "prioridad": episodio.prioridad})
    return episodio


@app.put("/api/atencion/{episodio_id}/llamar", response_model=EpisodioGuardia)
async def llamar_paciente(episodio_id: int, req: LlamadoRequest, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado.")
    if episodio.estado == EstadoAtencion.FINALIZADO:
        raise HTTPException(status_code=400, detail="El episodio ya fue finalizado.")
    paciente = session.get(Paciente, episodio.paciente_id)
    episodio.estado = EstadoAtencion.EN_ATENCION
    episodio.consultorio = req.consultorio
    if req.medico_tratante:
        episodio.medico_tratante = req.medico_tratante
    episodio.fecha_llamado = utc_now()
    episodio.cantidad_llamados = (episodio.cantidad_llamados or 0) + 1
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    await manager.broadcast("PACIENTE_LLAMADO", {
        "episodio_id": episodio.id,
        "consultorio": episodio.consultorio,
        "paciente": f"{paciente.apellido}, {paciente.nombre}" if paciente else "",
    })
    return episodio


@app.put("/api/atencion/{episodio_id}/finalizar", response_model=EpisodioGuardia)
async def finalizar_atencion(episodio_id: int, data: EvolucionUpdate, session: Session = Depends(get_session)):
    episodio = session.get(EpisodioGuardia, episodio_id)
    if not episodio:
        raise HTTPException(status_code=404, detail="Episodio no encontrado.")
    if episodio.estado == EstadoAtencion.FINALIZADO:
        raise HTTPException(status_code=400, detail="El episodio ya se encuentra finalizado.")
    for key, value in data.model_dump().items():
        if value is not None:
            setattr(episodio, key, value)
    episodio.estado = EstadoAtencion.FINALIZADO
    episodio.fecha_egreso = utc_now()
    session.add(episodio)
    session.commit()
    session.refresh(episodio)
    await manager.broadcast("ATENCION_FINALIZADA", {"episodio_id": episodio.id})
    return episodio


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
