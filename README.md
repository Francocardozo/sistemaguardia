# Sistema de Guardia • Guardia y Triage Hospitalario

Sistema hospitalario integral desarrollado con **Python (FastAPI + SQLModel + WebSockets)** y **React 19 (TypeScript + Vite + Tailwind CSS v4)**, optimizado para operar en red local hospitalaria (LAN) con sincronización en tiempo real entre terminales.

## Características Principales
- **Tiempo Real (WebSockets):** Actualización instantánea entre Mesa de Entrada, Enfermería (Triage), Consultorios Médicos y Pantalla de Sala de Espera sin recargas ni polling constante.
- **Red Local (LAN):** Configuración automática de hosts (`0.0.0.0`) y proxy inverso en Vite (`/api` y `/ws`) para conectar múltiples estaciones y pantallas desde cualquier IP de la red interna.
- **Alta Concurrencia SQLite:** Modo `WAL` activado para lectura/escritura simultánea sin bloqueos y fechas estandarizadas en UTC con compatibilidad total para Python 3.12–3.15+.
- **Triage Clínico Completo:** Escala Manchester/ESI (5 niveles con metas de tiempo y alerta automática por signos vitales críticos), signos vitales completos (TA, FC, FR, Temp, SatO2, Glucemia, Escala EVA de dolor) y alertas de alergias medicamentosas.
- **Consultorio Médico Completo:** Pre-carga de evolución al seleccionar pacientes en atención, registro de signos vitales en consulta, validación de datos, historia clínica imprimible/exportable y resumen clínico completo en Historial.
- **Monitor de Sala con Voz:** Anuncio sonoro y síntesis de voz (`Web Speech API`) en español para llamado a consultorios con indicador de tiempo en espera.

## Ejecución Rápida (Windows)
1. Ejecutar `iniciar_backend.bat` (crea el entorno virtual si no existe, instala dependencias y levanta el servidor Python en el puerto `8000`).
2. Ejecutar `iniciar_frontend.bat` (instala dependencias de Node si faltan y levanta la interfaz React en el puerto `5173`).

## Ejecución Manual (Linux / Mac / Windows)
### 1. Backend
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Acceso local: `http://localhost:5173`  
Acceso desde otras PCs / Smart TV de la red: `http://<IP_DEL_SERVIDOR>:5173`
