[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$work = Join-Path (Split-Path -Parent $PSScriptRoot) '.pvz-build/play-record-tests'
[void][IO.Directory]::CreateDirectory($work)
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$program = Join-Path $work 'PlayRecordTests.exe'
$arguments = @('/nologo', '/codepage:65001', '/reference:System.IO.Compression.dll',
    '/reference:System.Web.Extensions.dll', "/out:$program",
    (Join-Path $PSScriptRoot 'PlayRecordArchive.cs'), (Join-Path $PSScriptRoot 'PlayRecordSettings.cs'),
    (Join-Path $PSScriptRoot 'tests/PlayRecordTests.cs'))
& $compiler @arguments
if ($LASTEXITCODE) { throw 'Could not compile play record tests.' }
Push-Location -LiteralPath $work
try {
    & $program
    if ($LASTEXITCODE) { throw 'Play record tests failed.' }
} finally { Pop-Location }
