# Sets backend environment variables on Vercel (production) from the local .env
# Usage: .\scripts\set-vercel-env.ps1
# Secrets never appear in this script - they are read from .env at runtime.

$ErrorActionPreference = 'Continue'

# Parse .env: strip inline comments, trim values
$map = @{}
Get-Content .env | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith('#') -and $line -match '^([^=]+)=(.*)$') {
    $key = $Matches[1].Trim()
    $val = $Matches[2]
    # strip inline comment (space + #) and trim
    $hashIdx = $val.IndexOf(' #')
    if ($hashIdx -ge 0) { $val = $val.Substring(0, $hashIdx) }
    $map[$key] = $val.Trim()
  }
}

# Keys the backend needs in production
$keys = @(
  'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
  'JWT_SECRET',
  'GEMINI_API_KEY', 'GEMINI_MODEL',
  'GROQ_API_KEY', 'GROQ_MODEL',
  'EMAIL_SERVICE', 'EMAIL_USER', 'EMAIL_PASSWORD',
  'TRANSACTION_THRESHOLD'
)

foreach ($k in $keys) {
  $v = $map[$k]
  if (-not $v) { Write-Output "SKIP $k (not set in .env)"; continue }

  # Remove existing var first so re-running is idempotent
  cmd /c "vercel env rm $k production --yes 2>nul" | Out-Null

  # Add via stdin pipe (keeps value out of process args)
  $v | vercel env add $k production 2>&1 | Out-Null
  if ($LASTEXITCODE -eq 0) { Write-Output "OK   $k" } else { Write-Output "FAIL $k" }
}

Write-Output "`nDone. Run 'vercel env ls production' to verify."
