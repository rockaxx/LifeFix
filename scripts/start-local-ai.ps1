[CmdletBinding()]
param(
    [string] $Model,
    [string] $LlamaDevice,
    [switch] $ServerOnly
)

$ErrorActionPreference = 'Stop'
$runtimeRoot = Join-Path $env:LOCALAPPDATA 'LifeFix-AI'
$llama = Get-ChildItem -LiteralPath $runtimeRoot -Directory -Filter 'llama-b*' -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    ForEach-Object { Join-Path $_.FullName 'llama-server.exe' } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1

function Start-LifeFix {
    Push-Location (Join-Path $PSScriptRoot '..')
    try { npm.cmd run dev }
    finally { Pop-Location }
}

if (!$Model) {
    Push-Location (Join-Path $PSScriptRoot '..')
    try {
        $Model = @'
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd(), true);
console.log(process.env.LLAMACPP_MODEL?.trim() || process.env.OLLAMA_MODEL?.trim() || "qwen3.5:4b");
'@ | node.exe -
        if ($LASTEXITCODE -ne 0 -or !$Model) { throw 'Could not read the LifeFix AI model configuration.' }
    }
    finally { Pop-Location }
}
$localFiles = @{
    'qwen3.5:4b' = @('Qwen3.5-4B-Q4_K_M.gguf', 'Qwen3.5-4B-mmproj.gguf')
    'qwen3.5:9b' = @('Qwen3.5-9B-Q3_K_M.gguf', 'Qwen3.5-9B-mmproj.gguf')
}

if ($Model -match '(?i)(^|[:/-])cloud($|[:/-])') { throw 'Select a downloaded model for local AI.' }
$modelFiles = $localFiles[$Model]
$weights = if ($modelFiles) { Join-Path $runtimeRoot "models/$($modelFiles[0])" }
$projector = if ($modelFiles) { Join-Path $runtimeRoot "models/$($modelFiles[1])" }

if ($llama -and $weights -and (Test-Path -LiteralPath $weights) -and (Test-Path -LiteralPath $projector)) {
    $api = 'http://127.0.0.1:8081'
    $keyFile = Join-Path $runtimeRoot 'llama.key'
    if (!(Test-Path -LiteralPath $keyFile)) {
        $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $bytes = New-Object byte[] 32
            $random.GetBytes($bytes)
            [IO.File]::WriteAllText($keyFile, [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant())
        } finally { $random.Dispose() }
    }
    function Test-LlamaReady {
        try { (Invoke-RestMethod -Uri "$api/health" -TimeoutSec 2).status -eq 'ok' }
        catch { $false }
    }
    if (!(Test-LlamaReady)) {
        # The 9B vision projector needs GPU memory beyond the text model's fit estimate.
        $gpuMargin = if ($Model -eq 'qwen3.5:9b') { '1450' } else { '320' }
        $arguments = @('-m', ('"{0}"' -f $weights), '--mmproj', ('"{0}"' -f $projector),
            '--host', '127.0.0.1', '--port', '8081', '--alias', $Model,
            '--ctx-size', '6144', '--parallel', '1', '--batch-size', '256', '--ubatch-size', '128',
            '--n-gpu-layers', 'auto', '--fit-target', $gpuMargin, '--offline', '--no-ui',
            '--api-key-file', ('"{0}"' -f $keyFile))
        if ($LlamaDevice) { $arguments += @('--device', $LlamaDevice) }
        $service = Start-Process -PassThru -FilePath $llama -ArgumentList $arguments -WindowStyle Hidden `
            -RedirectStandardOutput (Join-Path $runtimeRoot 'llama.out.log') `
            -RedirectStandardError (Join-Path $runtimeRoot 'llama.err.log')
        $ready = $false
        $deadline = [DateTime]::UtcNow.AddMinutes(3)
        while ([DateTime]::UtcNow -lt $deadline) {
            if (Test-LlamaReady) { $ready = $true; break }
            if ($service.HasExited) { break }
            Start-Sleep -Seconds 1
        }
        if (!$ready) { throw "llama.cpp did not start. See the logs in $runtimeRoot." }
    }
    $headers = @{ Authorization = 'Bearer ' + [IO.File]::ReadAllText($keyFile).Trim() }
    $loadedModels = (Invoke-RestMethod -Uri "$api/v1/models" -Headers $headers -TimeoutSec 10).data
    if ($Model -notin $loadedModels.id) {
        throw "Port 8081 is serving a different model. Stop its llama.cpp process before starting $Model."
    }
    Write-Output "Local AI ready: $Model on llama.cpp"
    if (!$ServerOnly) {
        $env:LIFEFIX_AI_PROVIDER = 'llamacpp'
        $env:LLAMACPP_BASE_URL = $api
        $env:LLAMACPP_MODEL = $Model
        $env:LLAMACPP_API_KEY_FILE = $keyFile
        Start-LifeFix
    }
    return
}

$installed = Get-Command ollama -ErrorAction SilentlyContinue
$userInstall = Join-Path $env:LOCALAPPDATA 'Programs/Ollama/ollama.exe'
$portable = Get-ChildItem -LiteralPath $runtimeRoot -Directory -Filter 'ollama-v*' -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    ForEach-Object { Join-Path $_.FullName 'ollama.exe' } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1

$executable = if ($installed) { $installed.Source }
    elseif (Test-Path -LiteralPath $userInstall -PathType Leaf) { $userInstall }
    else { $portable }
if (!$executable) { throw 'Install Ollama for Windows before starting LifeFix local AI.' }

$api = 'http://127.0.0.1:11434'
function Get-OllamaVersion {
    try { (Invoke-RestMethod -Uri "$api/api/version" -TimeoutSec 2).version }
    catch { $null }
}

if (!(Get-OllamaVersion)) {
    New-Item -ItemType Directory -Force -Path $runtimeRoot | Out-Null
    $env:OLLAMA_HOST = '127.0.0.1:11434'
    $env:OLLAMA_NO_CLOUD = '1'
    $env:OLLAMA_NUM_PARALLEL = '1'
    $env:OLLAMA_MAX_LOADED_MODELS = '1'
    $env:OLLAMA_MAX_QUEUE = '4'
    if ($executable -eq $portable) { $env:OLLAMA_MODELS = Join-Path $runtimeRoot 'models' }
    $service = Start-Process -PassThru -FilePath $executable -ArgumentList 'serve' -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $runtimeRoot 'ollama.out.log') `
        -RedirectStandardError (Join-Path $runtimeRoot 'ollama.err.log')
    $ready = $false
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        if (Get-OllamaVersion) { $ready = $true; break }
        if ($service.HasExited) { break }
        Start-Sleep -Milliseconds 500
    }
    if (!$ready) { throw "Ollama did not start. See the logs in $runtimeRoot." }
}

$available = (Invoke-RestMethod -Uri "$api/api/tags" -TimeoutSec 10).models
if ($Model -notin $available.name) {
    & $executable pull $Model
    if ($LASTEXITCODE -ne 0) { throw "Ollama could not download $Model." }
}

Write-Output "Local AI ready: $Model"
if ($ServerOnly) { return }

$env:LIFEFIX_AI_PROVIDER = 'ollama'
$env:OLLAMA_BASE_URL = $api
$env:OLLAMA_MODEL = $Model
Start-LifeFix
