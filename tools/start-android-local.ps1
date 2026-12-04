param([string]$LanIp = '192.168.1.21')

$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $PSScriptRoot
$certificatePath = Join-Path $env:TEMP 'samurai-zen-tls'

$env:PORT = '8766'
$env:SAMURAI_TLS_HOST = $LanIp
$env:SAMURAI_TLS_CERT = Join-Path $certificatePath 'server.pem'
$env:SAMURAI_TLS_KEY = Join-Path $certificatePath 'server.key'

if (!(Test-Path -LiteralPath $env:SAMURAI_TLS_CERT) -or !(Test-Path -LiteralPath $env:SAMURAI_TLS_KEY)) {
    throw 'Os arquivos do certificado HTTPS local não foram encontrados.'
}

node (Join-Path $projectPath 'server.js')
