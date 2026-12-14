@echo off
rem Descarga el mapa de España para USB 72H (unos 2,4 GB). Necesita internet.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0descargar_mapa_espana.ps1" %*
pause
