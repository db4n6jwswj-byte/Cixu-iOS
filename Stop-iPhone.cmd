@echo off
setlocal
set "CIXU_IPHONE_ENTRY=%~dp0start-iphone.cjs"
powershell.exe -NoLogo -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($env:CIXU_IPHONE_ENTRY) } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction Stop; Write-Host 'Cixu preview stopped.' }"
if errorlevel 1 pause
