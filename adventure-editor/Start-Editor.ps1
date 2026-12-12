[CmdletBinding()]
param([switch]$BuildOnly)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$currentLauncher = Join-Path $root 'current/adventure-editor/Start-Editor.ps1'
if (Test-Path -LiteralPath $currentLauncher -PathType Leaf) {
    & $currentLauncher -BuildOnly:$BuildOnly
    return
}

$outputDir = Join-Path $root '.pvz-build'
$projectLink = Join-Path $outputDir 'adventure-editor-project.txt'
if (Test-Path -LiteralPath $projectLink -PathType Leaf) {
    $projectRoot = (Get-Content -LiteralPath $projectLink -Raw -Encoding UTF8).Trim()
    $launcher = Join-Path $projectRoot 'adventure-editor/Start-Editor.ps1'
    if (!(Test-Path -LiteralPath $launcher -PathType Leaf)) {
        throw "The configured Adventure Editor project is missing: $projectRoot"
    }
    & $launcher -BuildOnly:$BuildOnly
    return
}
$sources = 'AdventureProject.cs', 'AdventureEditorForm.cs', 'NativeAdventureReference.cs', 'AdventureGridDialog.cs' | ForEach-Object {
    Get-Item -LiteralPath (Join-Path $PSScriptRoot $_)
}
$version = ($sources | ForEach-Object { (Get-FileHash -LiteralPath $_.FullName).Hash.Substring(0, 8) }) -join '-'
$editor = Join-Path $outputDir "AdventureLevelEditor-$version.exe"

if (!(Test-Path -LiteralPath $editor -PathType Leaf)) {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (!(Test-Path -LiteralPath $compiler)) {
        $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
    }
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
    $outputArg = '/out:' + $editor
    $sourcePaths = @($sources | ForEach-Object FullName)
    & $compiler /nologo /codepage:65001 /target:winexe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll $outputArg @sourcePaths
    if ($LASTEXITCODE -ne 0) { throw 'Could not build AdventureLevelEditor.exe.' }
}

if (!$BuildOnly) {
    Start-Process -FilePath $editor -WorkingDirectory $root
} else {
    Write-Output $editor
}
