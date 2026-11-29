@echo off
title Omnia Suite - Lanzador de Desarrollo
echo ========================================================
echo             INICIANDO OMNIA PLATFORM
echo ========================================================
echo.

cd /d "%~dp0"

echo [1/3] Levantando Frontend Next.js (http://localhost:3000)...
start "Omnia 1 - Frontend (3000)" cmd /k "npm run dev"

echo [2/3] Levantando Worker Fastify & WebSockets (Puerto 4000)...
start "Omnia 2 - Worker Engine (4000)" cmd /k "npm run worker:dev"

echo [3/3] Conectando Tunel Ngrok Permanente...
start "Omnia 3 - Ngrok Tunnel" cmd /k "npx ngrok http 4000 --url=https://exerciser-negligent-handgrip.ngrok-free.dev"

echo.
echo ========================================================
echo   Omnia esta listo!
echo   Abre tu navegador en: http://localhost:3000/inbox
echo ========================================================
