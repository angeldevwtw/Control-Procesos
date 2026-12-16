@echo off
rem Se ejecuta EN EL SERVIDOR, desde el escritorio remoto con Unidades activadas:
rem   Windows + R  ->  \\tsclient\C\Users\Ramosaf\Documents\ControlProcesos\servidor\despliegue\ACTUALIZAR.bat
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ActualizarControlProcesos.ps1"
pause
