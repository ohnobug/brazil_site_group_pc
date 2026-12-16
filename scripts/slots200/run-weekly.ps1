param([Parameter(Mandatory)][string]$Data)
$ErrorActionPreference = 'Stop'
$env:SLOTS_DATA=$Data
$env:PYTHONUTF8='1'
$logFile=Join-Path $Data ('weekly-' + (Get-Date -Format 'yyyy-MM-dd') + '.log')
& python.exe (Join-Path $PSScriptRoot 'weekly.py') *>> $logFile
exit $LASTEXITCODE
