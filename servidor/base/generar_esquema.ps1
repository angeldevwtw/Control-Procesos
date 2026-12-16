# Regenera esquema.sql desde las migraciones y le antepone una verificacion: si en SSMS esta elegida
# una base que no es la de las automatizaciones (master u otra de otro equipo), el script no ejecuta nada.
$ErrorActionPreference = "Stop"
$env:DOTNET_ROOT = "$env:LOCALAPPDATA\Microsoft\dotnet10"; $env:PATH = "$env:DOTNET_ROOT;$env:PATH"
$proyecto = Join-Path $PSScriptRoot "..\ControlProcesos"
$salida = Join-Path $PSScriptRoot "esquema.sql"
Push-Location $proyecto
try { dotnet ef migrations script --idempotent -o $salida; if ($LASTEXITCODE) { throw "dotnet ef fallo" } }
finally { Pop-Location }
$verificacion = @"
IF DB_NAME() NOT LIKE N'Automatizaciones%'
BEGIN
    RAISERROR(N'Base equivocada: elige Automatizaciones_Banco arriba en SSMS. No se ejecuto nada.', 16, 1);
    SET NOEXEC ON;
END;
GO
-- el indice filtrado de Usuarios las exige; SSMS ya las trae activas, sqlcmd no
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

"@
$sql = Get-Content $salida -Raw -Encoding UTF8
[IO.File]::WriteAllText($salida, $verificacion + $sql + "`r`nSET NOEXEC OFF;`r`n", (New-Object Text.UTF8Encoding $true))
Write-Host "Listo: $salida"
