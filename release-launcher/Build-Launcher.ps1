[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cache = Join-Path $root '.pvz-build'
$pinned = Join-Path $cache 'mod-9C174CF0A4EE/Stable-Decompile-6d24a221ad641dd9ae8ee8ddd635acd445eadd6f'
$build = Join-Path $cache 'chapter-8-3-launcher'
$source = Join-Path $build ('source-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
$patch = Join-Path $PSScriptRoot 'Adventure-8-3.patch'

if (!(Test-Path -LiteralPath (Join-Path $pinned 'PlantsVsZombies.sln'))) {
    throw 'The extracted 9C174CF0A4EE release source is missing from .pvz-build.'
}
& robocopy.exe $pinned $source /E /XD .git build /NFL /NDL /NJH /NJS /NP
if ($LASTEXITCODE -ge 8) { throw 'Could not stage the release source.' }
$relative = $source.Substring($root.Length + 1).Replace('\', '/')
& git -C $root apply --ignore-space-change --whitespace=nowarn "--directory=$relative" $patch
if ($LASTEXITCODE -ne 0) { throw 'Could not apply the 8-3 changes to the release source.' }
Copy-Item -LiteralPath (Join-Path $cache 'zlib/zlib1.lib') -Destination (Join-Path $source 'lib/zlibWin32/zlib.lib') -Force

# Match the main build script's normalization of these two Latin-1 character literals.
$widget = Join-Path $source 'SexyAppFramework/EditWidget.cpp'
$latin1 = [Text.Encoding]::GetEncoding(28591)
$widgetText = $latin1.GetString([IO.File]::ReadAllBytes($widget))
$normalized = $widgetText.Replace("L'$([char]0xC0)'", "L'\u00C0'").Replace("L'$([char]0xFF)'", "L'\u00FF'")
if ($normalized -cne $widgetText) {
    [IO.File]::WriteAllBytes($widget, $latin1.GetBytes($normalized))
}

$programFiles = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
$vswhere = Join-Path $programFiles 'Microsoft Visual Studio/Installer/vswhere.exe'
$msbuild = & $vswhere -latest -products '*' -requires Microsoft.Component.MSBuild -find 'MSBuild\Current\Bin\MSBuild.exe' |
    Select-Object -First 1
if (!$msbuild) { throw 'Visual Studio MSBuild and the v143 C++ tools are required.' }
$sdk = (Join-Path $cache 'nuget-sdk/kit') + '/'
$sdkVersion = '10.0.26100.0'
$buildArgs = @(
    '/nologo', '/v:minimal', '/m', '/p:Configuration=ReleaseGOTY', '/p:Platform=Win32',
    '/p:TargetName=EasterEggPult-8-3', '/p:PostBuildEventUseInBuild=false',
    '/p:LinkIncremental=false', '/p:PreferredToolArchitecture=x64',
    "/p:WindowsSdkDir_10=$sdk", "/p:WindowsSdkDir=$sdk", "/p:UniversalCRTSdkDir_10=$sdk",
    "/p:UniversalCRTSdkDir=$sdk", "/p:UCRTContentRoot=$sdk",
    "/p:WindowsTargetPlatformVersion=$sdkVersion", "/p:TargetUniversalCRTVersion=$sdkVersion"
)
$previousClOptions = $env:_CL_
try {
    $env:_CL_ = "$previousClOptions /utf-8 /Z7 /MP4"
    & $msbuild (Join-Path $source 'PlantsVsZombies.sln') @buildArgs
    if ($LASTEXITCODE -ne 0) { throw 'The 8-3 game build failed.' }
} finally {
    $env:_CL_ = $previousClOptions
}

$game = Join-Path $source 'build/ReleaseGOTY_Win32/bin/EasterEggPult-8-3.exe'
$gameHash = (Get-FileHash -LiteralPath $game -Algorithm SHA256).Hash
$metadata = Join-Path $source 'EmbeddedGame.cs'
[IO.File]::WriteAllText($metadata, ('internal static class EmbeddedGame { internal const string Hash = "' + $gameHash + '"; }'))
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$output = Join-Path $root 'release/Start-PvZ-Seasonal-Mod-8-3.exe'
$launcherArgs = @(
    '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
    '/reference:System.Windows.Forms.dll', "/win32icon:$(Join-Path $source 'main_icon.ico')",
    "/out:$output", "/resource:$game,SeasonalMod.Chapter83.exe",
    (Join-Path $PSScriptRoot 'Launcher.cs'), $metadata
)
& $csc @launcherArgs
if ($LASTEXITCODE -ne 0) { throw 'The 8-3 launcher build failed.' }
Get-Item -LiteralPath $output
