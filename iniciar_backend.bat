@echo off
cd /d "%~dp0backend"
if not exist venv (
    echo [SISTEMA DE GUARDIA] Creando entorno virtual Python...
    python -m venv venv
)
call venv\Scripts\activate
echo [SISTEMA DE GUARDIA] Instalando/verificando dependencias...
python -m pip install --upgrade pip >nul 2>&1
python -m pip install -r requirements.txt
echo [SISTEMA DE GUARDIA] Iniciando servidor FastAPI en red local (0.0.0.0:8000)...
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
