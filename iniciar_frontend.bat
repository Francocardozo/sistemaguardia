@echo off
cd /d "%~dp0frontend"
if not exist node_modules (
    echo [SISTEMA DE GUARDIA] Instalando dependencias de Node.js...
    npm install
)
echo [SISTEMA DE GUARDIA] Iniciando servidor Frontend React en red local (0.0.0.0:5173)...
npm run dev
pause
