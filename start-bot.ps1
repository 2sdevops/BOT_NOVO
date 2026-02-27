# =============================================================================
# Script de Inicializacao do Bot 2S
# Automatiza: ngrok -> captura URL -> atualiza .env -> inicia bot
# =============================================================================

param(
    [switch]$SkipNgrok,      # Pula o ngrok (usa WebSocket direto)
    [int]$Port = 3001        # Porta do bot
)

$ErrorActionPreference = "Stop"
$Host.UI.RawUI.WindowTitle = "Bot 2S - Inicializacao"

# Cores para output
function Write-Status { param($msg) Write-Host "[*] $msg" -ForegroundColor Cyan }
function Write-Success { param($msg) Write-Host "[+] $msg" -ForegroundColor Green }
function Write-Error { param($msg) Write-Host "[!] $msg" -ForegroundColor Red }
function Write-Warning { param($msg) Write-Host "[!] $msg" -ForegroundColor Yellow }

# Banner
Write-Host ""
Write-Host "  ____        _     ____  ____  " -ForegroundColor Magenta
Write-Host " | __ )  ___ | |_  |___ \/ ___| " -ForegroundColor Magenta
Write-Host " |  _ \ / _ \| __|   __) \___ \ " -ForegroundColor Magenta
Write-Host " | |_) | (_) | |_   / __/ ___) |" -ForegroundColor Magenta
Write-Host " |____/ \___/ \__| |_____|____/ " -ForegroundColor Magenta
Write-Host ""
Write-Host " Inicializador Automatico" -ForegroundColor White
Write-Host " =========================" -ForegroundColor DarkGray
Write-Host ""

# Diretorio do script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

$EnvFile = Join-Path $ScriptDir ".env"

# Verifica se .env existe
if (-not (Test-Path $EnvFile)) {
    Write-Error "Arquivo .env nao encontrado em: $EnvFile"
    exit 1
}

# =============================================================================
# FUNCAO: Atualizar PUBLIC_URL no .env
# =============================================================================
function Update-EnvFile {
    param([string]$NewUrl)

    $content = Get-Content $EnvFile -Raw
    $pattern = '(?m)^PUBLIC_URL=.*$'

    if ($content -match $pattern) {
        $content = $content -replace $pattern, "PUBLIC_URL=$NewUrl"
    } else {
        $content += "`nPUBLIC_URL=$NewUrl"
    }

    Set-Content -Path $EnvFile -Value $content -NoNewline
    Write-Success "PUBLIC_URL atualizado para: $NewUrl"
}

# =============================================================================
# FUNCAO: Obter URL do ngrok via API local
# =============================================================================
function Get-NgrokUrl {
    $maxAttempts = 15
    $attempt = 0

    while ($attempt -lt $maxAttempts) {
        $attempt++
        Start-Sleep -Seconds 2

        try {
            $response = Invoke-RestMethod -Uri "http://127.0.0.1:4040/api/tunnels" -Method Get -TimeoutSec 5 -ErrorAction Stop
            $tunnel = $response.tunnels | Where-Object { $_.proto -eq "https" } | Select-Object -First 1

            if ($tunnel) {
                return $tunnel.public_url
            }
        } catch {
            Write-Host "." -NoNewline -ForegroundColor DarkGray
        }
    }

    return $null
}

# =============================================================================
# FUNCAO: Verificar se porta esta em uso
# =============================================================================
function Test-PortInUse {
    param([int]$Port)
    $connection = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    return $null -ne $connection
}

# =============================================================================
# PASSO 1: Verificar dependencias
# =============================================================================
Write-Status "Verificando dependencias..."

# Verifica Node.js
try {
    $nodeVersion = node --version
    Write-Success "Node.js encontrado: $nodeVersion"
} catch {
    Write-Error "Node.js nao encontrado! Instale em: https://nodejs.org/"
    exit 1
}

# Verifica se node_modules existe
if (-not (Test-Path (Join-Path $ScriptDir "node_modules"))) {
    Write-Warning "node_modules nao encontrado. Executando npm install..."
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Falha ao instalar dependencias!"
        exit 1
    }
}

# =============================================================================
# PASSO 2: Encerrar processos anteriores
# =============================================================================
Write-Status "Encerrando processos anteriores..."

# Mata ngrok anterior
$ngrokProcesses = Get-Process -Name "ngrok" -ErrorAction SilentlyContinue
if ($ngrokProcesses) {
    $ngrokProcesses | Stop-Process -Force
    Write-Success "Processo ngrok anterior encerrado"
    Start-Sleep -Seconds 1
}

# Verifica se a porta do bot esta em uso
if (Test-PortInUse -Port $Port) {
    Write-Host ""
    Write-Host "  [!] ATENCAO: A porta $Port esta em uso!" -ForegroundColor Red
    Write-Host ""

    # Lista os processos que estao usando a porta
    $connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($procPid in $pids) {
        $proc = Get-Process -Id $procPid -ErrorAction SilentlyContinue
        $procName = if ($proc) { $proc.Name } else { "Desconhecido" }
        Write-Host "      Processo : $procName" -ForegroundColor Yellow
        Write-Host "      PID      : $procPid" -ForegroundColor Yellow
    }

    Write-Host ""
    $resposta = Read-Host "  Deseja encerrar esse(s) processo(s) e continuar? (s/N)"

    if ($resposta -notmatch '^[sS]$') {
        Write-Host ""
        Write-Host "  [!] Inicializacao abortada." -ForegroundColor Red
        Write-Host "      A porta $Port esta ocupada. Encerre o processo manualmente ou" -ForegroundColor White
        Write-Host "      inicie o bot em outra porta: .\start-bot.ps1 -Port OUTRA_PORTA" -ForegroundColor White
        Write-Host ""
        exit 1
    }

    foreach ($procPid in $pids) {
        Stop-Process -Id $procPid -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 1
    Write-Success "Processo(s) encerrado(s). Continuando..."
}

# =============================================================================
# PASSO 3: Iniciar ngrok (se necessario)
# =============================================================================
if (-not $SkipNgrok) {
    Write-Status "Verificando ngrok..."

    # Verifica se ngrok existe
    $ngrokPath = Get-Command ngrok -ErrorAction SilentlyContinue
    $useNpx = $false

    if (-not $ngrokPath) {
        Write-Warning "ngrok nao encontrado no PATH"
        Write-Status "Verificando se ngrok esta instalado via npm..."

        # Verifica se existe como dependencia local
        $localNgrok = Join-Path $ScriptDir "node_modules\.bin\ngrok.cmd"
        if (Test-Path $localNgrok) {
            $ngrokPath = $localNgrok
            Write-Success "ngrok encontrado em node_modules"
        } else {
            Write-Warning "ngrok nao instalado. Instalando via npm..."
            npm install ngrok --save-dev
            if ($LASTEXITCODE -eq 0) {
                $ngrokPath = $localNgrok
                Write-Success "ngrok instalado com sucesso"
            } else {
                Write-Error "Falha ao instalar ngrok"
                Write-Host ""
                Write-Host "Opcoes para resolver:" -ForegroundColor Yellow
                Write-Host "  1. Instalar manualmente: npm install ngrok --save-dev" -ForegroundColor White
                Write-Host "  2. Baixar ngrok: https://ngrok.com/download" -ForegroundColor White
                Write-Host "  3. Usar modo WebSocket: .\start-bot.ps1 -SkipNgrok" -ForegroundColor White
                Write-Host ""
                Write-Warning "Continuando sem ngrok (modo WebSocket)..."
                $SkipNgrok = $true
            }
        }
    } else {
        Write-Success "ngrok encontrado: $($ngrokPath.Source)"
    }

    if (-not $SkipNgrok) {
        Write-Status "Iniciando ngrok na porta $Port..."

        # Inicia ngrok usando cmd para garantir compatibilidade
        $ngrokCmd = "ngrok http $Port"
        Start-Process cmd -ArgumentList "/c", $ngrokCmd -WindowStyle Minimized

        Write-Status "Aguardando ngrok inicializar"
        $ngrokUrl = Get-NgrokUrl
        Write-Host ""

        if ($ngrokUrl) {
            Write-Success "ngrok iniciado com sucesso!"
            Write-Host ""
            Write-Host "  URL Publica: " -NoNewline
            Write-Host $ngrokUrl -ForegroundColor Yellow
            Write-Host "  Dashboard:   " -NoNewline
            Write-Host "http://127.0.0.1:4040" -ForegroundColor Yellow
            Write-Host ""

            # Atualiza .env
            Update-EnvFile -NewUrl $ngrokUrl
        } else {
            Write-Error "Falha ao obter URL do ngrok!"
            Write-Host ""
            Write-Host "Possiveis causas:" -ForegroundColor Yellow
            Write-Host "  1. ngrok precisa de autenticacao (authtoken)" -ForegroundColor White
            Write-Host "     -> Crie conta em https://ngrok.com e execute:" -ForegroundColor DarkGray
            Write-Host "        ngrok config add-authtoken SEU_TOKEN" -ForegroundColor Cyan
            Write-Host "  2. Porta $Port ja esta em uso" -ForegroundColor White
            Write-Host "  3. Firewall bloqueando ngrok" -ForegroundColor White
            Write-Host ""

            # Tenta mostrar log do ngrok se existir
            $ngrokLog = "$env:USERPROFILE\AppData\Local\ngrok\ngrok.log"
            if (Test-Path $ngrokLog) {
                Write-Host "Ultimas linhas do log ngrok:" -ForegroundColor Yellow
                Get-Content $ngrokLog -Tail 5 | ForEach-Object { Write-Host "  $_" -ForegroundColor DarkGray }
            }

            Write-Host ""
            Write-Warning "Continuando com WebSocket (WEBSOCKET_EVENTS=True)..."
        }
    }
} else {
    Write-Warning "ngrok ignorado (-SkipNgrok). Usando WebSocket."
}

# =============================================================================
# PASSO 4: Iniciar o Bot
# =============================================================================
Write-Host ""
Write-Host "=========================================" -ForegroundColor DarkGray
Write-Status "Iniciando Bot 2S..."
Write-Host "=========================================" -ForegroundColor DarkGray
Write-Host ""
Write-Host "Pressione Ctrl+C para encerrar" -ForegroundColor DarkGray
Write-Host ""

# Inicia o bot
try {
    npm start
} finally {
    # Cleanup: mata ngrok ao sair
    Write-Host ""
    Write-Status "Encerrando servicos..."
    Get-Process -Name "ngrok" -ErrorAction SilentlyContinue | Stop-Process -Force
    Write-Success "Bot encerrado."
}
