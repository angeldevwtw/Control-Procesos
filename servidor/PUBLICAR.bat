@echo off
rem Compila la aplicacion y arma ControlProcesos.zip (archivos en la raiz) para ACTUALIZAR.bat en el servidor.
set "DOTNET_ROOT=%LOCALAPPDATA%\Microsoft\dotnet10"
set "PATH=%DOTNET_ROOT%;%PATH%"
set "DOTNET_CLI_TELEMETRY_OPTOUT=1"
cd /d "%~dp0"
rem primero las pruebas: si alguna falla, no se arma el paquete
call "%~dp0PROBAR.bat" sin-pausa || goto :error
if exist publicado rmdir /s /q publicado
if exist ControlProcesos.zip del ControlProcesos.zip
dotnet publish ControlProcesos -c Release -o publicado || goto :error
powershell -NoProfile -Command "Compress-Archive -Path 'publicado\*' -DestinationPath 'ControlProcesos.zip' -Force" || goto :error
echo.
echo Listo: %~dp0ControlProcesos.zip
echo Ahora en el servidor ejecuta ACTUALIZAR.bat (escritorio remoto con Unidades activadas).
pause
goto :eof
:error
echo.
echo No se pudo publicar. Revisa el mensaje de arriba.
pause
