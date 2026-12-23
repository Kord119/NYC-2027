$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    & $compiler /nologo /target:winexe /optimize+ /codepage:65001 '/out:NYC 2027.exe' /reference:System.Windows.Forms.dll /resource:index.html,index.html /resource:style.css,style.css /resource:app.js,app.js /resource:wall.js,wall.js NYC.cs
    if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
} finally {
    Pop-Location
}
