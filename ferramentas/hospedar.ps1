# Liga o Project Evolution no seu PC e abre para os amigos pela internet (túnel da Cloudflare).
# Uso: clique com o botão direito > "Executar com o PowerShell", ou no terminal:
#   powershell -ExecutionPolicy Bypass -File ferramentas\hospedar.ps1
# Para desligar: feche esta janela (ou Ctrl+C).
#
# Precisa de: Node.js, o cloudflared (winget install Cloudflare.cloudflared) e o arquivo
# site\.env.production.local (senha do grupo, segredo da sessão, BANCO_LOCAL=1).

$ErrorActionPreference = "Stop"
$site = Join-Path $PSScriptRoot "..\site" | Resolve-Path
$porta = 3000
Set-Location $site

if (-not (Test-Path ".env.production.local")) {
  Write-Host "Falta site\.env.production.local (veja docs\hospedar-no-pc.md)." -ForegroundColor Red
  exit 1
}

$cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cloudflared) { $cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe" }
if (-not (Test-Path $cloudflared)) {
  Write-Host "Instale o cloudflared:  winget install Cloudflare.cloudflared" -ForegroundColor Red
  exit 1
}

Write-Host "1/3 Preparando o site (build)..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "O build falhou." -ForegroundColor Red; exit 1 }

Write-Host "2/3 Ligando o servidor na porta $porta..." -ForegroundColor Cyan
$servidor = Start-Process -FilePath "npx.cmd" -ArgumentList "next", "start", "-p", "$porta" -PassThru -WindowStyle Minimized

try {
  Start-Sleep -Seconds 4
  Write-Host "3/3 Abrindo o túnel. O endereço para os amigos aparece abaixo (https://....trycloudflare.com)." -ForegroundColor Cyan
  Write-Host "    Ele muda cada vez que você liga. Mande o novo endereço no grupo." -ForegroundColor Yellow
  & $cloudflared tunnel --no-autoupdate --url "http://localhost:$porta"
}
finally {
  # Ao fechar o túnel, desliga o servidor também.
  if ($servidor -and -not $servidor.HasExited) { Stop-Process -Id $servidor.Id -Force; Get-CimInstance Win32_Process -Filter "ParentProcessId=$($servidor.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue } }
}
