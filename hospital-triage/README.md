# SIGHO - Sistema de Gestión Hospitalaria, Admisión y Triage

Proyecto completo desarrollado con **Python (FastAPI + SQLModel + SQLite)** y **React (TypeScript + Vite + Tailwind CSS v4)**.

## Requisitos previos
- Python 3.10 o superior
- Node.js 18 o superior

---

## 1. Ejecutar el Backend (Python)

Abre una terminal en la carpeta `backend`:

```bash
cd backend
python -m venv venv

# Activar entorno virtual en Windows:
venv\Scripts\activate
# Activar entorno virtual en Linux/Mac:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

La API quedará corriendo en `http://localhost:8000` (documentación Swagger en `http://localhost:8000/docs`).

---

## 2. Ejecutar el Frontend (React)

Abre otra terminal en la carpeta `frontend`:

```bash
cd frontend
npm install
npm run dev
```

Abre el navegador en `http://localhost:5173`.
