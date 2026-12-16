$ErrorActionPreference = 'Stop'
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_ORIGINS = 'https://study.coulson-finance.com,http://127.0.0.1:8787,http://localhost:8787'
if (-not $env:OLLAMA_MODELS -and (Test-Path 'D:\A\Environment\Ollama model')) {
    $env:OLLAMA_MODELS = 'D:\A\Environment\Ollama model'
}
if (-not (Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process -WindowStyle Hidden -FilePath (Get-Command ollama.exe).Source -ArgumentList 'serve'
    Start-Sleep -Seconds 3
}
ollama.exe show qwen3.5:4b
if ($LASTEXITCODE -ne 0) { throw '请先在本机安装 qwen3.5:4b 模型。' }
