@echo off
rem Corre todas las pruebas automaticas: las del servidor (base propia en LocalDB que se crea y se borra) y las de las reglas de la pantalla (Node).
set "DOTNET_ROOT=%LOCALAPPDATA%\Microsoft\dotnet10"
set "PATH=%DOTNET_ROOT%;%PATH%"
set "DOTNET_CLI_TELEMETRY_OPTOUT=1"
cd /d "%~dp0"
call :probar || goto :error
echo.
echo Todas las pruebas pasaron.
if "%~1"=="" pause
exit /b 0

:probar
echo == Servidor
dotnet test ControlProcesos.Pruebas --nologo --logger "console;verbosity=minimal" || exit /b 1
echo == Reglas de la pantalla
where node >nul 2>nul || (echo Sin Node en este equipo: no se probaron las reglas de la pantalla.& exit /b 0)
node --test "%~dp0..\pruebas" || exit /b 1
exit /b 0

:error
echo.
echo Hay pruebas que fallaron. Revisa el mensaje de arriba.
if "%~1"=="" pause
exit /b 1
