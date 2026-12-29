param(
    [switch]$WithPrisma,
    [switch]$WithDocker,
    [switch]$PushDb,
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$Results = New-Object System.Collections.Generic.List[object]

function Invoke-Step {
    param(
        [string]$Name,
        [scriptblock]$Action
    )
    Write-Host ""
    Write-Host "=== [$Name] ===" -ForegroundColor Cyan
    $global:LASTEXITCODE = 0
    try {
        & $Action
        if ($LASTEXITCODE -ne 0) {
            throw "Exited with code $LASTEXITCODE"
        }
        $Results.Add([PSCustomObject]@{ Step = $Name; Status = 'PASS' }) | Out-Null
        Write-Host "PASS: $Name" -ForegroundColor Green
    }
    catch {
        $Results.Add([PSCustomObject]@{ Step = $Name; Status = "FAIL ($($_.Exception.Message))" }) | Out-Null
        Write-Host "FAIL: $Name - $($_.Exception.Message)" -ForegroundColor Red
        Write-Host ""
        Write-Host "=== Summary ===" -ForegroundColor Yellow
        $Results | Format-Table -AutoSize
        exit 1
    }
}

Write-Host "Running Annapoorna Catering ERP verification in $RepoRoot" -ForegroundColor White

Invoke-Step 'Build Contracts' { npm run build:contracts }

Invoke-Step 'Sync Contracts Dist to API & Web node_modules' {
    $src = Join-Path $RepoRoot 'packages\contracts'
    $targets = @(
        (Join-Path $RepoRoot 'apps\api\node_modules\@catering-erp\contracts'),
        (Join-Path $RepoRoot 'apps\web\node_modules\@catering-erp\contracts')
    )
    foreach ($target in $targets) {
        if (-not (Test-Path $target)) {
            Write-Host "Skipping missing target: $target" -ForegroundColor Yellow
            continue
        }
        $item = Get-Item -LiteralPath $target -Force
        if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
            Write-Host "Symlink detected (already live): $target" -ForegroundColor DarkGray
            continue
        }
        $destDist = Join-Path $target 'dist'
        if (Test-Path $destDist) {
            Remove-Item -Path $destDist -Recurse -Force
        }
        Copy-Item -Path (Join-Path $src 'dist') -Destination $destDist -Recurse -Force
        Copy-Item -Path (Join-Path $src 'package.json') -Destination (Join-Path $target 'package.json') -Force
        Write-Host "Synced contracts dist -> $target" -ForegroundColor DarkGray
    }
}

if ($WithPrisma) {
    Invoke-Step 'Generate Prisma Client' { npm run db:generate }
}

Invoke-Step 'Typecheck All Workspaces' { npm run typecheck }
Invoke-Step 'Run API Unit Tests' { npm run test }

if (-not $SkipBuild) {
    Invoke-Step 'Production Build (Contracts + API + Web)' { npm run build }
}

if ($WithDocker) {
    Invoke-Step 'Docker Compose Up & Build' { docker compose up -d --build }

    if ($PushDb) {
        Invoke-Step 'Push Prisma Schema in API Container' { docker compose exec -T api npx prisma db push }
    }

    Invoke-Step 'Docker Container Status' { docker compose ps }

    Invoke-Step 'API Health Smoke Check (localhost:4000/healthz)' {
        $ok = $false
        for ($i = 1; $i -le 12; $i++) {
            try {
                $resp = Invoke-RestMethod -Uri 'http://localhost:4000/healthz' -TimeoutSec 5
                if ($resp.ok -eq $true) {
                    Write-Host "API healthy on attempt $i" -ForegroundColor Green
                    $ok = $true
                    break
                }
            }
            catch {
                Start-Sleep -Seconds 2
            }
        }
        if (-not $ok) {
            throw 'API did not respond healthy on http://localhost:4000/healthz'
        }
    }

    Invoke-Step 'Web Smoke Check (localhost:8080)' {
        $resp = Invoke-WebRequest -Uri 'http://localhost:8080' -UseBasicParsing -TimeoutSec 10
        if ($resp.StatusCode -lt 200 -or $resp.StatusCode -ge 400) {
            throw "Unexpected HTTP status $($resp.StatusCode)"
        }
        Write-Host "Web returned HTTP $($resp.StatusCode)" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "=== Verification Summary ===" -ForegroundColor Green
$Results | Format-Table -AutoSize
Write-Host "All requested checks completed successfully." -ForegroundColor Green
exit 0
