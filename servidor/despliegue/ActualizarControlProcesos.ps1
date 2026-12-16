# Actualiza Control de Procesos en el IIS de IAT con el zip que arma PUBLICAR.bat en el PC.
# Solo toca la carpeta de la aplicacion y la de respaldos en Documentos: nunca IIS, el sitio ni otras aplicaciones.
# Para apagar la aplicacion usa app_offline.htm (el modulo de ASP.NET Core la detiene y suelta los archivos), asi que
# no hace falta el IIS Manager. Si despues de copiar la aplicacion no responde, vuelve sola a la version anterior.
param(
    [string]$Zip = (Join-Path (Split-Path $PSScriptRoot) "ControlProcesos.zip"),
    [string]$Destino = "E:\wwwroot\ControlProcesos",
    [string]$Prueba = "https://CB-WSEAZCOLB03I.int.dir.willis.com/ControlProcesos/api/configuracion-inicial"
)
$ErrorActionPreference = "Stop"
# en el servidor, no junto al script (que corre desde el PC por \\tsclient)
$respaldos = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "ControlProcesos_respaldos"
$nuevo = Join-Path $env:TEMP "ControlProcesos_nuevo"
$apagado = Join-Path $Destino "app_offline.htm"

function Paso($texto) { Write-Host "`n== $texto" -ForegroundColor Cyan }

function Copiar($desde, $hacia) {
    # /MIR deja la carpeta igual a la de origen (borra lo que ya no viene); app_offline.htm y logs no se tocan
    robocopy $desde $hacia /MIR /XF app_offline.htm /XD logs /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy fallo copiando $desde a $hacia (codigo $LASTEXITCODE)" }
}

function Apagar {
    Set-Content -Path $apagado -Value "<!doctype html><meta charset=utf-8><p>Control de Procesos se esta actualizando. Vuelve a intentar en un minuto.</p>" -Encoding UTF8
    # espera a que la aplicacion suelte su dll
    $dll = Join-Path $Destino "ControlProcesos.dll"
    for ($i = 0; $i -lt 30; $i++) {
        try { [IO.File]::Open($dll, "Open", "ReadWrite", "None").Close(); return } catch { Start-Sleep -Seconds 1 }
    }
    throw "La aplicacion no se detuvo en 30 segundos"
}

function Encender { Remove-Item $apagado -ErrorAction SilentlyContinue }

function Responde {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    for ($i = 0; $i -lt 12; $i++) {
        try {
            if ((Invoke-WebRequest $Prueba -UseBasicParsing -TimeoutSec 20).StatusCode -eq 200) { return $true }
        } catch { Start-Sleep -Seconds 5 }
    }
    return $false
}

Paso "Revisando"
if (-not (Test-Path (Join-Path $Destino "ControlProcesos.dll"))) { throw "$Destino no tiene la aplicacion: no se toca nada" }
if (-not (Test-Path $Zip)) { throw "No encuentro $Zip. En el PC corre PUBLICAR.bat." }
$zipInfo = Get-Item $Zip
Write-Host ("Zip: {0} ({1:N1} MB, armado {2})" -f $zipInfo.FullName, ($zipInfo.Length / 1MB), $zipInfo.LastWriteTime)

Paso "Abriendo el zip"
Remove-Item $nuevo -Recurse -Force -ErrorAction SilentlyContinue
Expand-Archive -Path $Zip -DestinationPath $nuevo
foreach ($f in "ControlProcesos.dll", "web.config", "wwwroot\index.html") {
    if (-not (Test-Path (Join-Path $nuevo $f))) { throw "Al zip le falta ${f}: no se toca nada" }
}

Paso "Respaldo de la version actual"
$respaldo = Join-Path $respaldos (Get-Date -Format "yyyyMMdd_HHmmss")
Copiar $Destino $respaldo
Get-ChildItem $respaldos -Directory | Sort-Object Name -Descending | Select-Object -Skip 3 | Remove-Item -Recurse -Force
Write-Host "Respaldo: $respaldo"

Paso "Actualizando"
Apagar
try { Copiar $nuevo $Destino } finally { Encender }

Paso "Probando"
if (Responde) {
    Write-Host "`nListo: la aplicacion actualizada responde." -ForegroundColor Green
} else {
    Write-Host "`nLa aplicacion no responde: vuelvo a la version anterior." -ForegroundColor Yellow
    Apagar
    try { Copiar $respaldo $Destino } finally { Encender }
    if (Responde) { Write-Host "Quedo la version anterior funcionando. Revisa la nueva antes de volver a intentar." -ForegroundColor Yellow }
    else { Write-Host "Tampoco responde la anterior: puede ser la conexion a la base (variable ConnectionStrings__Control del grupo de aplicaciones)." -ForegroundColor Red }
    exit 1
}
Remove-Item $nuevo -Recurse -Force -ErrorAction SilentlyContinue
