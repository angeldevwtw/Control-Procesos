@echo off
rem Levanta la aplicacion en este equipo con la base local (LocalDB) en http://localhost:5092
rem Usa el SDK de .NET 10 instalado en la carpeta del usuario.
set "DOTNET_ROOT=%LOCALAPPDATA%\Microsoft\dotnet10"
set "PATH=%DOTNET_ROOT%;%PATH%"
set "DOTNET_CLI_TELEMETRY_OPTOUT=1"
cd /d "%~dp0ControlProcesos"
dotnet tool restore >nul
dotnet ef database update || goto :error
dotnet run -- importar-catalogo || goto :error
start "" http://localhost:5092
dotnet run --launch-profile http --no-build
goto :eof
:error
echo.
echo No se pudo preparar la base local. Revisa el mensaje de arriba.
pause
