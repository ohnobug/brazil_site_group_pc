param([string]$Data = 'E:\brazil_site_group\reports\slots-200-20261216',[switch]$Enable)
$ErrorActionPreference = 'Stop'
$python = (Get-Command python.exe).Source
$scriptFile = Join-Path $PSScriptRoot 'weekly.py'
$taskName = 'Slots200-Editorial-Drafts'
if (-not (Test-Path -LiteralPath (Join-Path $Data 'ready.json'))) {throw 'Missing ready.json'}
if (!$Enable) {
    $env:SLOTS_DATA=$Data
    & $python $scriptFile --plan-only
    exit $LASTEXITCODE
}
$arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "' + (Join-Path $PSScriptRoot 'run-weekly.ps1') + '" -Data "' + $Data + '"'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arguments -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At '09:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 3)
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description 'Create local review drafts only. No publishing.'
