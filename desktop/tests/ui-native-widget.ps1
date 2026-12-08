param([string]$Exe='src-tauri/target/release/offwork-widget.exe',[int]$Port=15436)
$ErrorActionPreference='Stop'
$root=Join-Path (Get-Location) 'build/test-artifacts/ui-desktop/tauri'
New-Item -ItemType Directory -Force $root | Out-Null
$config=Join-Path $env:APPDATA 'com.offwork.desktop.widget'
if(Test-Path $config){throw 'Use a clean test account/profile. Existing widget config is present.'}
$profile=Join-Path $root ('webview-'+[Guid]::NewGuid().ToString('N'))
$env:WEBVIEW2_USER_DATA_FOLDER=$profile
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS="--remote-debugging-port=$Port --remote-debugging-address=127.0.0.1"
$env:UI_CDP="http://127.0.0.1:$Port"
$p=Start-Process (Resolve-Path $Exe) -PassThru
try {
    $env:UI_WIDGET_PID=[string]$p.Id
    node tests/ui-desktop.mjs
    $rc=$LASTEXITCODE
} finally {
    Stop-Process -Id $p.Id -ErrorAction SilentlyContinue
    if(Test-Path $config){Move-Item $config (Join-Path $root ('app-config-'+$p.Id))}
    if(Test-Path $profile){Remove-Item -Recurse -Force -LiteralPath $profile -ErrorAction SilentlyContinue}
}
exit $rc
