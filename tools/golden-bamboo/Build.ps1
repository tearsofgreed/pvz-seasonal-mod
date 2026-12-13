param([string]$GameDir)
$ErrorActionPreference='Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    $fx=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
    New-Item -ItemType Directory -Force -Path tmp | Out-Null
    & "$fx\csc.exe" /nologo /codepage:65001 /optimize+ /r:System.Drawing.dll /r:System.Web.Extensions.dll /out:tmp\BambooPack.exe tools\golden-bamboo\Pack.cs tools\golden-bamboo\AssemblySheet.cs
    if($LASTEXITCODE){throw 'Pack compilation failed'}
    & .\tmp\BambooPack.exe
    if($LASTEXITCODE){throw 'Pack failed'}
    if (!$GameDir) {
        $cached = Get-ChildItem 'current/.pvz-build/mod-*/Stable-Decompile-*/build/ReleaseGOTY_Win32/bin/main.pak' -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if ($cached) { $GameDir = $cached.DirectoryName }
    }
    if (!$GameDir) {
        throw 'Pass -GameDir with the GOTY installation containing main.pak to use its Cob Cannon targeting art.'
    }
    node tools/golden-bamboo/preview.cjs (Join-Path $GameDir 'main.pak')
    if($LASTEXITCODE){throw 'Preview verification failed'}
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $root=(Resolve-Path design).Path
    $stream=[IO.File]::Create((Join-Path $PWD 'output/GoldenBamboo.zip'))
    try {
        $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
        try {
            foreach($file in Get-ChildItem -Path design/golden-bamboo -File -Recurse) {
                $name=$file.FullName.Substring($root.Length+1).Replace('\','/')
                [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$name) | Out-Null
            }
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Resolve-Path output/GoldenBamboo.html).Path,'GoldenBamboo.html') | Out-Null
        } finally { $zip.Dispose() }
    } finally { $stream.Dispose() }
} finally {
    Pop-Location
}
