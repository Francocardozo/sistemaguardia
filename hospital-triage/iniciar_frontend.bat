@echo off
cd frontend
if not exist node_modules (
    echo Instalando dependencias de Node...
    npm install
)
npm run dev
pause
