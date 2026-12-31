[CmdletBinding()]
param([switch]$ChineseCampaign, [string]$OutputDirectory)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = Join-Path $root 'current'
$hash = (Get-FileHash -LiteralPath (Join-Path $project 'easter-egg-pult.patch')).Hash.Substring(0, 12)
$locale = Join-Path $PSScriptRoot 'zh-CN'
if ($ChineseCampaign) {
    $localeHash = (Get-FileHash -LiteralPath (Join-Path $locale 'game.patch')).Hash.Substring(0, 12)
    $hash = 'Z' + $hash.Substring(0, 6) + $localeHash.Substring(0, 5)
}
$build = Join-Path $project ".pvz-build/mod-$hash"
if (!(Test-Path -LiteralPath $build -PathType Container)) { throw "Build current successfully first: $build" }
$source = Get-ChildItem -LiteralPath $build -Directory -Filter 'Stable-Decompile-*' | Select-Object -First 1
if (!$source) { throw "Build current successfully first: $build" }
$bin = Join-Path $source.FullName 'build/ReleaseGOTY_Win32/bin'
$campaign = Join-Path $project 'adventure-editor/adventure-levels.tsv'
$editorSource = Join-Path $project 'adventure-editor/AdventureProject.cs'
$stageName = if ($ChineseCampaign) { '.pvz-build/complete-game-zh-CN' } else { '.pvz-build/complete-game' }
$stage = Join-Path $root $stageName
New-Item -ItemType Directory -Path $stage -Force | Out-Null

$files = [ordered]@{}
foreach ($name in 'EasterEggPult.exe', 'main.pak', 'dependency.pak', 'properties/default.xml', 'SDL3.dll', 'zlib1.dll') {
    if (!(Test-Path -LiteralPath (Join-Path $bin $name) -PathType Leaf)) {
        throw "Build current successfully first. Missing: $name"
    }
}
foreach ($name in 'EasterEggPult.exe', 'main.pak', 'dependency.pak') {
    $files[$name] = Join-Path $bin $name
}
foreach ($dll in Get-ChildItem -LiteralPath $bin -File -Filter '*.dll' | Sort-Object Name) {
    $files[$dll.Name] = $dll.FullName
}
foreach ($folder in 'extension', 'properties', 'videos') {
    foreach ($item in Get-ChildItem -LiteralPath (Join-Path $bin $folder) -Recurse -File | Sort-Object FullName) {
        $relativePath = $item.FullName.Substring($bin.Length + 1).Replace('\', '/')
        $files[$relativePath] = $item.FullName
    }
}
if ($ChineseCampaign) {
    $names = @{}
    foreach ($line in [IO.File]::ReadAllLines((Join-Path $locale 'level-names.tsv'))) {
        if (!$line.Trim()) { continue }
        $id, $title = $line.Split("`t", 2)
        $names.Add($id, $title)
    }
    $seen = @{}
    $keep = $true
    $localized = foreach ($line in [IO.File]::ReadAllLines($campaign)) {
        $columns = $line.Split("`t")
        if ($columns[0] -in 'level', 'mod') {
            $id = $columns[1]
            $keep = $names.ContainsKey($id)
            if ($keep) {
                $seen.Add($id, $true)
                $columns[$columns.Length - 1] = $names[$id]
            }
        }
        if ($keep) { $columns -join "`t" }
    }
    if ($seen.Count -ne 25 -or $seen.Count -ne $names.Count) { throw 'The Chinese release requires all 25 festival levels from 6-1 to 10-5.' }
    $campaign = Join-Path $stage 'adventure-levels.tsv'
    [IO.File]::WriteAllLines($campaign, [string[]]$localized, [Text.UTF8Encoding]::new($false))
    $files['zh-CN/strings.tsv'] = Join-Path $locale 'strings.tsv'
    $fontCache = Join-Path $project '.pvz-build/chinese-campaign'
    $files['zh-CN/NotoSansSC.ttf'] = Join-Path $fontCache 'NotoSansSC.ttf'
    $files['zh-CN/NotoSansSC-OFL.txt'] = Join-Path $fontCache 'NotoSansSC-OFL.txt'
}
$files['adventure-levels.tsv'] = $campaign
# The extracted game also requires explicit opt-in if run without the launcher.
$marker = Join-Path $stage 'playtest-opt-in'
[IO.File]::WriteAllText($marker, 'v1', [Text.Encoding]::ASCII)
$files['playtest-opt-in'] = $marker
$files['Stable-Decompile-LICENSE.txt'] = Join-Path $source.FullName 'LICENSE.txt'

$payload = Join-Path $stage 'payload.zip'
$manifest = Join-Path $stage 'payload-manifest.tsv'
$versionSource = Join-Path $stage 'BuildVersion.cs'

Add-Type -AssemblyName System.IO.Compression
$zipStream = [IO.File]::Create($payload)
try {
    $zip = [IO.Compression.ZipArchive]::new($zipStream, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        $entries = foreach ($file in $files.GetEnumerator()) {
            $entry = $zip.CreateEntry($file.Key, [IO.Compression.CompressionLevel]::Optimal)
            $entry.LastWriteTime = [DateTimeOffset]::new(2000, 1, 1, 0, 0, 0, [TimeSpan]::Zero)
            $inputStream = [IO.File]::OpenRead($file.Value)
            try {
                $destination = $entry.Open()
                try { $inputStream.CopyTo($destination) }
                finally { $destination.Dispose() }
                $inputStream.Position = 0
                $digest = (Get-FileHash -InputStream $inputStream).Hash
                "$digest`t$($file.Key)"
            }
            finally { $inputStream.Dispose() }
        }
    }
    finally { $zip.Dispose() }
}
finally { $zipStream.Dispose() }

$utf8 = [Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllLines($manifest, [string[]]$entries, $utf8)
$version = (Get-FileHash -LiteralPath $manifest).Hash.Substring(0, 16)
[IO.File]::WriteAllText($versionSource, ('internal static class BuildVersion { internal const string Id = "' + $version + '"; }'), $utf8)

$framework = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319'
$csc = Join-Path $framework 'csc.exe'
$name = if ($ChineseCampaign) { 'PvZ-Seasonal-Mod-zh-CN-1-4-to-10-5.exe' } else { 'PvZ-Seasonal-Mod-6-1-to-11-5.exe' }
$stagedLauncher = Join-Path $stage $name
$arguments = @(
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
    '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
    '/reference:System.IO.Compression.dll', '/reference:System.IO.Compression.FileSystem.dll',
    '/reference:System.Web.Extensions.dll',
    '/main:CompleteGameLauncher', "/win32icon:$(Join-Path $source.FullName 'main_icon.ico')",
    "/out:$stagedLauncher", "/resource:$payload,SeasonalMod.payload.zip", "/resource:$manifest,SeasonalMod.manifest.tsv",
    (Join-Path $PSScriptRoot 'CompleteGameLauncher.cs'), (Join-Path $PSScriptRoot 'PlayRecordSettings.cs'),
    (Join-Path $PSScriptRoot 'PlayRecordArchive.cs'), (Join-Path $PSScriptRoot 'PlayRecordDialogs.cs'),
    $editorSource, $versionSource
)
if ($ChineseCampaign) { $arguments = @('/define:CHINESE_CAMPAIGN') + $arguments }
& $csc @arguments
if ($LASTEXITCODE -ne 0) { throw 'Could not compile the game launcher.' }

if (!$OutputDirectory) { $OutputDirectory = Join-Path $root 'release' }
[void][IO.Directory]::CreateDirectory($OutputDirectory)
$launcher = Join-Path $OutputDirectory $name
Copy-Item -LiteralPath $stagedLauncher -Destination $launcher -Force
Get-Item -LiteralPath $launcher | Select-Object FullName, Length
Get-FileHash -LiteralPath $launcher
