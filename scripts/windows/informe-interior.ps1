# Aviso mensual del informe de llegadas irregulares (Ministerio del Interior). Guía 06.
# Lo abre cada mañana el Programador de tareas de Windows; si no hay nada que hacer, se cierra sin mostrar nada.
# No entra en la web del Ministerio: abre la página en el navegador y el propietario descarga el PDF.
param([string]$Hoy = '', [string]$Descargas = '', [switch]$SoloCargar)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$Raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Pagina = 'https://www.interior.gob.es/opencms/es/prensa/balances-e-informes/'
if (-not $Descargas) { $Descargas = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path }

function Invoke-Informe([string]$Orden) {
  $a = @((Join-Path $Raiz 'packages\connectors\scripts\interior-pc.ts'), $Orden, '--descargas', $Descargas)
  if ($Hoy) { $a += @('--hoy', $Hoy) }
  $linea = & node.exe $a | Select-Object -Last 1
  if (-not $linea) { return [pscustomobject]@{ ok = $false; corte = ''; error = 'El programa no ha respondido' } }
  return $linea | ConvertFrom-Json
}

function Format-Dia([string]$Corte) { if ($Corte) { ([datetime]$Corte).ToString('dd-MM-yyyy') } else { '' } }

# Ventana sencilla: título, texto y botones. El último botón es siempre el de «no hacer nada» (también Esc y la X).
function New-Ventana([string]$Titulo, [string]$Texto, [string[]]$Botones) {
  $f = New-Object System.Windows.Forms.Form
  $f.Text = 'Revisando Promesas'; $f.StartPosition = 'CenterScreen'; $f.TopMost = $true
  $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false; $f.MinimizeBox = $false
  $f.Font = New-Object System.Drawing.Font('Segoe UI', 11); $f.BackColor = [System.Drawing.Color]::White
  $f.AutoSize = $true; $f.AutoSizeMode = 'GrowAndShrink'
  $p = New-Object System.Windows.Forms.TableLayoutPanel
  $p.ColumnCount = 1; $p.AutoSize = $true; $p.Padding = New-Object System.Windows.Forms.Padding(22)
  $t = New-Object System.Windows.Forms.Label
  $t.Text = $Titulo; $t.AutoSize = $true; $t.UseMnemonic = $false
  $t.MaximumSize = New-Object System.Drawing.Size(560, 0)
  $t.Font = New-Object System.Drawing.Font('Segoe UI', 15, [System.Drawing.FontStyle]::Bold)
  $c = New-Object System.Windows.Forms.Label
  $c.Text = $Texto; $c.AutoSize = $true; $c.UseMnemonic = $false
  $c.MaximumSize = New-Object System.Drawing.Size(560, 0)
  $c.Margin = New-Object System.Windows.Forms.Padding(3, 12, 3, 18)
  $b = New-Object System.Windows.Forms.FlowLayoutPanel
  $b.AutoSize = $true; $b.WrapContents = $false
  foreach ($n in $Botones) {
    $x = New-Object System.Windows.Forms.Button
    $x.Text = $n; $x.AutoSize = $true; $x.Tag = $n
    $x.Padding = New-Object System.Windows.Forms.Padding(12, 6, 12, 6)
    $x.Add_Click({ param($s, $e) $v = $s.FindForm(); $v.Tag = $s.Tag; $v.Close() })
    $b.Controls.Add($x)
    if ($n -eq $Botones[-1]) { $f.CancelButton = $x; $ultimo = $x }
  }
  $p.Controls.Add($t); $p.Controls.Add($c); $p.Controls.Add($b); $f.Controls.Add($p)
  # El botón marcado al abrir es el de «no hacer nada»: pulsar Intro sin querer nunca publica.
  $f.Add_Shown({ [void]$ultimo.Focus() }.GetNewClosure())
  $f.Tag = $Botones[-1]
  return $f
}
function Show-Ventana([string]$Titulo, [string]$Texto, [string[]]$Botones) {
  $f = New-Ventana $Titulo $Texto $Botones
  [void]$f.ShowDialog(); $r = [string]$f.Tag; $f.Dispose(); return $r
}

# Espera (máximo 45 minutos) a que el PDF aparezca en Descargas. Solo mira los nombres de los archivos.
function Wait-Descarga([string]$Corte) {
  $dia = Format-Dia $Corte
  $f = New-Ventana 'Esperando la descarga…' "1. Busque el informe de inmigración irregular con datos hasta el $dia.`n2. Descárguelo sin cambiarle el nombre.`n`nEsta ventana se cerrará sola cuando llegue a Descargas. Si el informe todavía no está, pulse «Mañana»." @('Mañana')
  $f.StartPosition = 'Manual'
  $zona = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
  $f.Add_Shown({ param($s, $e) $s.Location = New-Object System.Drawing.Point(($zona.Right - $s.Width - 20), ($zona.Bottom - $s.Height - 20)) }.GetNewClosure())
  $fin = (Get-Date).AddMinutes(45); $carpeta = $Descargas
  $reloj = New-Object System.Windows.Forms.Timer; $reloj.Interval = 2000
  $reloj.Add_Tick({
    $hay = @(Get-ChildItem -LiteralPath $carpeta -Filter "*informe*quincenal*$dia*.pdf" -File -ErrorAction SilentlyContinue).Count -gt 0
    if ($hay) { $f.Tag = 'llegado'; $f.Close() } elseif ((Get-Date) -gt $fin) { $f.Close() }
  }.GetNewClosure())
  $reloj.Start(); [void]$f.ShowDialog(); $reloj.Stop()
  $r = [string]$f.Tag; $f.Dispose(); return ($r -eq 'llegado')
}

function Get-TextoCifras($r) {
  $c = $r.cifras; $anio = [int]$r.corte.Substring(0, 4); $ant = $anio - 1
  $t = "Compare estas cifras con el PDF (columna $anio, del 1 de enero al $(Format-Dia $r.corte)):`n`n" +
    "•  Total: $($c.total[0])   ($ant`: $($c.total[1]))`n" +
    "•  Por mar: $($c.maritima[0])   ($ant`: $($c.maritima[1]))`n" +
    "•  Por tierra: $($c.terrestre[0])   ($ant`: $($c.terrestre[1]))`n" +
    "•  Canarias: $($c.canarias[0])   ($ant`: $($c.canarias[1]))"
  if ($c.doce_meses) { $t += "`n`nEn la web saldrá: $($c.doce_meses) llegadas en los últimos 12 meses." }
  foreach ($n in @($c.notas)) { if ($n) { $t += "`n`nNota del Ministerio: $n" } }
  foreach ($n in @($c.avisos)) { if ($n) { $t += "`n`nAtención: $n" } }
  return $t + "`n`nLas sumas del informe cuadran. Si pulsa «Publicar», las cifras se suben a GitHub y pasan a la web en la siguiente actualización diaria (hacia las 11:20)."
}

# ¿Hay algo a pantalla completa (un juego, un vídeo, una presentación)? Se lo pregunta a Windows.
function Test-Ocupado {
  if (-not ('Aviso.Pantalla' -as [type])) {
    Add-Type -Namespace Aviso -Name Pantalla -MemberDefinition '[DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int estado);'
  }
  $e = 0
  [void][Aviso.Pantalla]::SHQueryUserNotificationState([ref]$e)
  return $e -in 2, 3, 4
}

# Mientras esté ocupado, espera sin mostrar nada (máximo 3 horas; si no, se deja para el día siguiente).
function Wait-Libre([int]$Segundos = 120, [int]$Minutos = 180) {
  $fin = (Get-Date).AddMinutes($Minutos)
  while (Test-Ocupado) {
    if ((Get-Date) -ge $fin) { return $false }
    Start-Sleep -Seconds $Segundos
  }
  return $true
}

function Start-Informe {
  $r = Invoke-Informe 'estado'
  if ($r.ok -and $r.estado -in @('al_dia', 'pronto')) { return }
  if (-not (Wait-Libre)) { return }
  if ($r.ok -and $r.estado -eq 'falta') {
    $q = Show-Ventana 'Toca el informe de Interior' "Falta el informe de llegadas irregulares con datos hasta el $(Format-Dia $r.corte).`n`nPulse «Abrir la página» y descárguelo. Del resto se encarga este programa." @('Abrir la página', 'Mañana')
    if ($q -ne 'Abrir la página') { return }
    Start-Process $Pagina
    if (-not (Wait-Descarga $r.corte)) { return }
    Start-Sleep -Seconds 2
    $r = Invoke-Informe 'estado'
  }
  if ($r.ok -and $r.estado -eq 'en_descargas') { $r = Invoke-Informe 'recoger' }
  while ($r.ok -and $r.estado -eq 'por_publicar') {
    $q = Show-Ventana "Informe de Interior hasta el $(Format-Dia $r.corte)" (Get-TextoCifras $r) @('Ver el PDF', 'Publicar', 'Ahora no')
    if ($q -eq 'Ver el PDF') { Start-Process -FilePath $r.cifras.pdf; continue }
    if ($q -ne 'Publicar') { return }
    $r = Invoke-Informe 'publicar'
    if ($r.ok) { [void](Show-Ventana 'Publicado' 'Las cifras ya están en GitHub y pasarán a la web en la siguiente actualización diaria (hacia las 11:20). No tiene que hacer nada más.' @('Cerrar')); return }
  }
  if (-not $r.ok) {
    [void](Show-Ventana 'No se ha podido terminar' "$($r.error)`n`nNo se ha publicado nada. Si se repite, escriba a Claude: «Ha fallado el aviso de Interior» y copie este mensaje." @('Cerrar'))
  }
}

if (-not $SoloCargar) {
  try { Start-Informe } catch {
    if (-not (Wait-Libre)) { return }
    [void](Show-Ventana 'No se ha podido terminar' "$($_.Exception.Message)`n`nEscriba a Claude: «Ha fallado el aviso de Interior» y copie este mensaje." @('Cerrar'))
  }
}
