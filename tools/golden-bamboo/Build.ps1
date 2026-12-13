$ErrorActionPreference='Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    $fx=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
    New-Item -ItemType Directory -Force -Path tmp | Out-Null
    & "$fx\csc.exe" /nologo /optimize+ /r:System.Drawing.dll /r:System.Web.Extensions.dll /out:tmp\BambooPack.exe tools\golden-bamboo\Pack.cs
    if($LASTEXITCODE){throw 'Pack compilation failed'}
    & .\tmp\BambooPack.exe
    if($LASTEXITCODE){throw 'Pack failed'}
    node tools/golden-bamboo/preview.cjs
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
