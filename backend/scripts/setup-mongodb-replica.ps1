# MongoDB Replica Set Setup Script for Development (Windows PowerShell)
# This script helps set up a single-node MongoDB replica set for local development

Write-Host "🔧 MongoDB Replica Set Setup for Development" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Check if MongoDB is installed
$mongodPath = Get-Command mongod -ErrorAction SilentlyContinue
if (-not $mongodPath) {
    Write-Host "❌ MongoDB is not installed or not in PATH" -ForegroundColor Red
    Write-Host "   Please install MongoDB first: https://www.mongodb.com/docs/manual/installation/" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ MongoDB is installed" -ForegroundColor Green
Write-Host ""

# Check if MongoDB is already running
$mongoProcess = Get-Process mongod -ErrorAction SilentlyContinue
if ($mongoProcess) {
    Write-Host "⚠️  MongoDB is already running (PID: $($mongoProcess.Id))" -ForegroundColor Yellow
    Write-Host "   Please stop it first using Task Manager or: Stop-Process -Name mongod" -ForegroundColor Yellow
    exit 1
}

Write-Host "📁 Creating data directory..." -ForegroundColor Cyan
$dataDir = Join-Path $PSScriptRoot "..\mongodb-data"
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

Write-Host "🚀 Starting MongoDB as a replica set..." -ForegroundColor Cyan
Write-Host "   Data directory: $dataDir" -ForegroundColor Gray
Write-Host "   Replica set name: rs0" -ForegroundColor Gray
Write-Host ""

# Start MongoDB in the background
$mongoArgs = @(
    "--replSet", "rs0",
    "--dbpath", $dataDir,
    "--port", "27017",
    "--bind_ip", "localhost"
)

$mongoProcess = Start-Process -FilePath "mongod" -ArgumentList $mongoArgs -PassThru -WindowStyle Hidden

Write-Host "⏳ Waiting for MongoDB to start..." -ForegroundColor Cyan
Start-Sleep -Seconds 5

# Initialize the replica set
Write-Host "🔧 Initializing replica set..." -ForegroundColor Cyan
$initResult = & mongosh --eval "rs.initiate()" --quiet 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ MongoDB replica set initialized successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Connection string:" -ForegroundColor Cyan
    Write-Host "   mongodb://localhost:27017/cineplus?replicaSet=rs0" -ForegroundColor White
    Write-Host ""
    Write-Host "💡 Update your .env file:" -ForegroundColor Cyan
    Write-Host "   DATABASE_URL=`"mongodb://localhost:27017/cineplus?replicaSet=rs0`"" -ForegroundColor White
    Write-Host ""
    Write-Host "🛑 To stop MongoDB:" -ForegroundColor Cyan
    Write-Host "   Stop-Process -Id $($mongoProcess.Id)" -ForegroundColor White
    Write-Host ""
    Write-Host "📊 To check replica set status:" -ForegroundColor Cyan
    Write-Host "   mongosh --eval 'rs.status()'" -ForegroundColor White
    Write-Host ""
    Write-Host "MongoDB is running in the background (PID: $($mongoProcess.Id))" -ForegroundColor Gray
} else {
    Write-Host ""
    Write-Host "❌ Failed to initialize replica set" -ForegroundColor Red
    Stop-Process -Id $mongoProcess.Id -Force
    exit 1
}
