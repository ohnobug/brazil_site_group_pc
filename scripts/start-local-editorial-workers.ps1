param([switch]$RetryHeld)
$ErrorActionPreference = 'Stop'
$taskReportRoot = 'E:/brazil_site_group/reports/local-model-editorial-2026-12-09'
$taskWorkspace = Split-Path -Parent $PSScriptRoot
$taskNode = (Get-Command node.exe).Source
$taskStamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$taskModelState = Invoke-RestMethod -Uri 'http://192.168.204.206:30000/v1/models' -TimeoutSec 10
if (-not ($taskModelState.data | Where-Object { $_.id -eq 'Qwen4-35B-A3B' })) { throw 'Expected local model is not ready; existing queues were preserved' }
$taskReviewArguments = @('--watch')
if ($RetryHeld) { $taskReviewArguments += '--retry-held' }
$taskWorkers = @(
    @{ Name = 'draft'; Script = 'draft-local-editorial.cjs'; Arguments = @(); Concurrency = 6 },
    @{ Name = 'review'; Script = 'review-local-editorial.cjs'; Arguments = $taskReviewArguments; Concurrency = 6 }
)
$taskPrevious = @()
$taskWorkersFile = Join-Path $taskReportRoot 'workers.json'
if (Test-Path -LiteralPath $taskWorkersFile) { $taskPrevious = @(Get-Content -LiteralPath $taskWorkersFile -Raw | ConvertFrom-Json) }
$taskRecords = @()
foreach ($taskWorker in $taskWorkers) {
    $taskLock = Join-Path $taskReportRoot ($taskWorker.Name + '.lock')
    if (Test-Path -LiteralPath $taskLock) {
        $taskExisting = Get-Content -LiteralPath $taskLock -Raw | ConvertFrom-Json
        if (Get-Process -Id $taskExisting.pid -ErrorAction SilentlyContinue) {
            $taskPrior = $taskPrevious | Where-Object { $_.name -eq $taskWorker.Name -and $_.pid -eq $taskExisting.pid } | Select-Object -First 1
            $taskRecords += @{ name = $taskWorker.Name; pid = $taskExisting.pid; concurrency = $taskWorker.Concurrency; state = 'already-running'; output = $taskPrior.output; errors = $taskPrior.errors }
            continue
        }
        Remove-Item -LiteralPath $taskLock
    }
    $env:LOCAL_EDITORIAL_CONCURRENCY = '6'
    $env:LOCAL_REVIEW_CONCURRENCY = '6'
    $taskOutput = Join-Path $taskReportRoot ($taskWorker.Name + '-' + $taskStamp + '.log')
    $taskError = Join-Path $taskReportRoot ($taskWorker.Name + '-' + $taskStamp + '.error.log')
    $taskProcess = Start-Process -FilePath $taskNode -ArgumentList (@('scripts/' + $taskWorker.Script) + $taskWorker.Arguments) -WorkingDirectory $taskWorkspace -WindowStyle Hidden -RedirectStandardOutput $taskOutput -RedirectStandardError $taskError -PassThru
    $taskRecords += @{ name = $taskWorker.Name; pid = $taskProcess.Id; concurrency = $taskWorker.Concurrency; state = 'started'; output = $taskOutput; errors = $taskError }
}
$taskRecords | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $taskReportRoot 'workers.json') -Encoding utf8
$taskRecords | ConvertTo-Json -Depth 4
