# Starts or stops the local web map server (used by start-dev.bat and stop-dev.bat).
# The port is not fixed: it is the first free port from 5173 up. The running server is recorded in
# web\.dev-server.json (ignored by git) so that stop finds it again.
param([Parameter(Mandatory)][ValidateSet('start', 'stop')][string]$Action)

$web = Join-Path $PSScriptRoot 'web'
$state = Join-Path $web '.dev-server.json'

# Vite servers of this project that are running now, however they were started (this script, or `npm run dev` by hand):
# node processes whose command line points into this web folder, with the port each one listens on.
function Get-ProjectServers {
    $pattern = [regex]::Escape($web)
    foreach ($p in Get-CimInstance Win32_Process -Filter "Name = 'node.exe'") {
        if ($p.CommandLine -match $pattern -and $p.CommandLine -match 'vite') {
            $c = Get-NetTCPConnection -OwningProcess $p.ProcessId -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($c) { [pscustomobject]@{ pid = $p.ProcessId; port = $c.LocalPort } }
        }
    }
}

function Get-Running { Get-ProjectServers | Select-Object -First 1 }

if ($Action -eq 'start') {
    $running = Get-Running
    if ($running) {
        Write-Host "The dev server is already running: http://localhost:$($running.port)/"
        Start-Process "http://localhost:$($running.port)/"
        exit 0
    }
    if (-not (Test-Path (Join-Path $web 'node_modules'))) {
        Write-Host 'Installing packages (first run only)...'
        Push-Location $web; npm install; $code = $LASTEXITCODE; Pop-Location
        if ($code -ne 0) { Write-Host 'npm install failed.'; exit 1 }
    }
    $port = 5173
    while (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { $port++ }

    # a minimized window runs the server; closing it stops the server too
    $proc = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "npm run dev -- --port $port --strictPort" `
        -WorkingDirectory $web -WindowStyle Minimized -PassThru
    @{ pid = $proc.Id; port = $port } | ConvertTo-Json | Set-Content $state

    for ($i = 0; $i -lt 60; $i++) {
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { break }
        Start-Sleep -Milliseconds 500
    }
    if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) {
        Write-Host "The server did not start on port $port. Run 'npm run dev' in web\ to see the error."
        exit 1
    }
    Write-Host "Dev server running: http://localhost:$port/   (stop it with stop-dev.bat)"
    Start-Process "http://localhost:$port/"
}
else {
    $servers = @(Get-ProjectServers)
    $saved = if (Test-Path $state) { Get-Content $state -Raw | ConvertFrom-Json } else { $null }
    if (-not $servers -and -not $saved) { Write-Host 'No dev server of this project is running.'; exit 0 }
    foreach ($s in $servers) {
        # kill the server and the parents that started it (npm, the minimized window)
        & taskkill /PID $s.pid /T /F | Out-Null
        Write-Host "Stopped the dev server on port $($s.port)."
    }
    if ($saved) { & taskkill /PID $saved.pid /T /F 2>$null | Out-Null }
    Remove-Item $state -ErrorAction SilentlyContinue
}
