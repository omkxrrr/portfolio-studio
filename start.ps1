$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "1. Compiling Java 21 backend..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path "$root\backend\out" | Out-Null
javac -d "$root\backend\out" "$root\backend\src\com\studio\PortfolioServer.java"

Write-Host "2. Building React frontend..." -ForegroundColor Cyan
Push-Location "$root\frontend"
npm run build
Pop-Location

Write-Host "3. Starting Portfolio Studio on http://localhost:8080 ..." -ForegroundColor Green
java -cp "$root\backend\out" com.studio.PortfolioServer
