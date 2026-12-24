# Activa (o quita, con -Quitar) el aviso mensual del informe de Interior en el Programador de tareas de Windows.
# Solo para el usuario actual, sin permisos de administrador. Guía 06.
param([switch]$Quitar)
$ErrorActionPreference = 'Stop'
$Nombre = 'Revisando Promesas - informe de Interior'
if ($Quitar) {
  Unregister-ScheduledTask -TaskName $Nombre -Confirm:$false
  Write-Host 'Aviso quitado.'
  return
}
$guion = (Resolve-Path (Join-Path $PSScriptRoot 'informe-interior.ps1')).Path
# Con «conhost --headless» no aparece la ventana negra ni un instante («-WindowStyle Hidden» la deja parpadear).
$accion = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" -Argument "--headless $env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File `"$guion`""
$cuando = New-ScheduledTaskTrigger -Daily -At '11:00'
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 4)
$quien = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $Nombre -Action $accion -Trigger $cuando -Settings $opciones -Principal $quien -Force `
  -Description 'Avisa a primeros de mes de que falta el informe de llegadas irregulares, lo recoge de Descargas y lo deja para aprobar. No publica nada sin pulsar «Publicar».' | Out-Null
Write-Host 'Aviso activado: cada día a las 11:00 mira si toca el informe.'
