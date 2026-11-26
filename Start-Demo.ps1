$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$taskNode = Get-Command node -ErrorAction SilentlyContinue
if (-not $taskNode) {
    throw 'Install Node.js 20 or later, then run this launcher again.'
}
& $taskNode.Source (Join-Path $PSScriptRoot 'scripts\demo-server.mjs')
