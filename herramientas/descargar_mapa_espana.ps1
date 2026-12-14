# Descarga el mapa de España (unos 2,4 GB) para USB 72H desde los builds públicos de Protomaps.
# Solo pide las teselas de España (península, Baleares, Canarias, Ceuta y Melilla) con peticiones de rango.
# Uso: doble clic en DESCARGAR_MAPA.cmd, o bien
#   powershell -ExecutionPolicy Bypass -File descargar_mapa_espana.ps1 [-Destino carpeta] [-MaxZoom 15]
param(
  [string]$Destino = "",
  [ValidateRange(4, 15)][int]$MaxZoom = 15
)
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# Versión fija de la herramienta pmtiles y su huella SHA-256 (comprobada el 14/12/2026)
$PmtilesUrl = "https://github.com/protomaps/go-pmtiles/releases/download/v1.31.2/go-pmtiles_1.31.2_Windows_x86_64.zip"
$PmtilesSha = "A658BAA4D7E55020AEF6CA17BD9FF9FAA1582671266B36F58C52DB0AC8E785A1"
# El estilo del visor es para el esquema 4 de Protomaps; otro esquema mayor podría dibujarse mal.
$Esquema = 4

$region = Join-Path $PSScriptRoot "region_espana.geojson"
if (-not (Test-Path -LiteralPath $region)) { throw "No encuentro region_espana.geojson junto a este script." }

if (-not $Destino) {
  foreach ($c in @("USB_72H\mapas\espana", "..\USB_72H\mapas\espana", "..\..\USB_72H\mapas\espana")) {
    $p = Join-Path $PSScriptRoot $c
    if (Test-Path -LiteralPath $p) { $Destino = (Resolve-Path -LiteralPath $p).Path; break }
  }
  if (-not $Destino) { throw "No encuentro la carpeta USB_72H\mapas\espana. Indica -Destino." }
}
New-Item -ItemType Directory -Force -Path $Destino | Out-Null
$final = Join-Path $Destino "espana.pmtiles"
$parcial = Join-Path $Destino "espana.pmtiles.descarga"

if (Test-Path -LiteralPath $final) {
  $r = Read-Host "Ya existe $final. ¿Reemplazarlo? (s/n)"
  if ($r -notmatch '^[sS]') { Write-Host "No se ha cambiado nada."; exit 0 }
}

$unidad = (Get-Item -LiteralPath $Destino).PSDrive
if ($unidad -and $unidad.Free -lt 3GB) {
  throw ("Espacio libre insuficiente en {0}: hacen falta 3 GB y hay {1:N1} GB." -f $unidad.Name, ($unidad.Free / 1GB))
}

$tmp = Join-Path ([IO.Path]::GetTempPath()) ("usb72h_pmtiles_" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  Write-Host "1/3 Descargando la herramienta pmtiles v1.31.2 (17,8 MB)..."
  $zip = Join-Path $tmp "pmtiles.zip"
  Invoke-WebRequest -Uri $PmtilesUrl -OutFile $zip -UseBasicParsing
  if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $PmtilesSha) { throw "La huella de pmtiles no coincide. No se ejecuta." }
  Expand-Archive -LiteralPath $zip -DestinationPath $tmp
  $exe = Join-Path $tmp "pmtiles.exe"

  Write-Host "2/3 Buscando el build más reciente de Protomaps..."
  $builds = Invoke-RestMethod -Uri "https://build-metadata.protomaps.dev/builds.json" -UseBasicParsing
  $build = $builds | Where-Object { $_.version -and ([int]($_.version.Split(".")[0]) -eq $Esquema) } | Select-Object -Last 1
  if (-not $build) { throw "No hay ningún build con esquema $Esquema. Revisa el proyecto para una versión nueva." }
  $url = "https://build.protomaps.com/" + $build.key
  Write-Host ("   Build {0} (esquema {1})." -f $build.key, $build.version)

  Write-Host "3/3 Descargando España hasta zoom $MaxZoom (unos 2,4 GB con zoom 15; puede tardar más de una hora)..."
  $ok = $false
  for ($i = 1; $i -le 3 -and -not $ok; $i++) {
    if (Test-Path -LiteralPath $parcial) { Remove-Item -LiteralPath $parcial -Force }
    & $exe extract $url $parcial "--region=$region" "--maxzoom=$MaxZoom" "--download-threads=2"
    if ($LASTEXITCODE -eq 0) { & $exe verify $parcial; $ok = ($LASTEXITCODE -eq 0) }
    if (-not $ok -and $i -lt 3) { Write-Host "   Ha fallado. Reintento $($i + 1) de 3..." }
  }
  if (-not $ok) { throw "La descarga ha fallado 3 veces. Comprueba la conexión y vuelve a intentarlo." }

  Move-Item -LiteralPath $parcial -Destination $final -Force
  Write-Host ("Hecho: {0} ({1:N2} GB, build {2})." -f $final, ((Get-Item -LiteralPath $final).Length / 1e9), $build.key)
} finally {
  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $parcial) { Remove-Item -LiteralPath $parcial -Force -ErrorAction SilentlyContinue }
}
