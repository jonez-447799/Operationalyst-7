Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Assert-CommandAvailable {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Name
    )

    if (-not (Get-Command -Name $Name -ErrorAction SilentlyContinue)) {
        throw "Required tool '$Name' was not found on PATH. Install Node.js (which provides node, npm, and npx) and retry."
    }
}

function Invoke-Step {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Title,
        [Parameter(Mandatory = $true)]
        [scriptblock]$Command
    )

    Write-Host ""
    Write-Host "==> $Title" -ForegroundColor Cyan
    $global:LASTEXITCODE = 0
    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "Step failed ($Title) with exit code $LASTEXITCODE."
    }
}

function Add-NpmGlobalPrefixToPath {
    $npmPrefix = ([string](& npm prefix -g 2>$null)).Trim()
    if ([string]::IsNullOrWhiteSpace($npmPrefix)) {
        return
    }

    $sep = [System.IO.Path]::PathSeparator
    $currentEntries = @($env:PATH -split [regex]::Escape($sep) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    $candidates = @($npmPrefix, (Join-Path $npmPrefix 'bin'))

    foreach ($candidate in $candidates) {
        if ((Test-Path -LiteralPath $candidate) -and ($currentEntries -notcontains $candidate)) {
            $env:PATH = "$candidate$sep$env:PATH"
            $currentEntries = @($candidate) + $currentEntries
        }
    }
}

Assert-CommandAvailable -Name 'node'
Assert-CommandAvailable -Name 'npm'
Assert-CommandAvailable -Name 'npx'

$env:npm_config_yes = 'true'

$pushedLocation = $false
if (-not [string]::IsNullOrWhiteSpace($PSScriptRoot)) {
    Push-Location -LiteralPath $PSScriptRoot
    $pushedLocation = $true
}

try {
    Invoke-Step -Title '1/6 Installing GSD (get-shit-done-cc)' -Command {
        & npx get-shit-done-cc --antigravity --local
    }

    Invoke-Step -Title '2/6 Installing Antigravity Awesome Skills' -Command {
        & npx antigravity-awesome-skills
    }

    Invoke-Step -Title '3/6 Installing SkillX (skillx-sh)' -Command {
        & npm install -g skillx-sh
    }

    Invoke-Step -Title '4/6 Installing UI UX Pro Max CLI & initializing Antigravity' -Command {
        & npm install -g ui-ux-pro-max-cli
        if ($LASTEXITCODE -ne 0) {
            return
        }
        Add-NpmGlobalPrefixToPath
        Assert-CommandAvailable -Name 'uipro'
        & uipro init --ai antigravity
    }

    Invoke-Step -Title '5/6 Installing ECC (ecc-universal)' -Command {
        & npx ecc-universal install --target antigravity
    }

    Invoke-Step -Title '6/6 Installing Caveman for Antigravity' -Command {
        $npxVersion = [string](& npx --version 2>$null)
        $npxMajor = 0
        if ($npxVersion -match '^(\d+)') {
            $npxMajor = [int]$Matches[1]
        }

        if ($npxMajor -ge 12) {
            & npx --allow-git=root -y github:JuliusBrussee/caveman '--' --only antigravity
        } else {
            & npx -y github:JuliusBrussee/caveman '--' --only antigravity
        }
    }

    Write-Host ""
    Write-Host "All Antigravity tools installed successfully." -ForegroundColor Green
}
finally {
    if ($pushedLocation) {
        Pop-Location
    }
}
