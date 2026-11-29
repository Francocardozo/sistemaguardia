@echo off
cd backend
if not exist venv (
    echo Creando entorno virtual...
    python -m venv venv
)
call venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
pause
