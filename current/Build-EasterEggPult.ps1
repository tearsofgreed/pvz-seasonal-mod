[CmdletBinding()]
param(
    [ValidateSet('Prepare', 'Build', 'Test', 'Play')]
    [string]$Action = 'Build',

    [string]$GameDir,

    [ValidateSet('Random', 'Ice', 'Butter', 'Blast', 'Hypno', 'Doom', 'Gift', 'Garlic')]
    [string]$Egg = 'Random',

    [switch]$Endless,

    [switch]$ChineseCampaign
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$revision = '6d24a221ad641dd9ae8ee8ddd635acd445eadd6f'
$repository = 'Frostwithasideofsalt/Stable-Decompile'
$buildRoot = Join-Path $PSScriptRoot '.pvz-build'
$patchFile = Join-Path $PSScriptRoot 'easter-egg-pult.patch'
$patchVersion = (Get-FileHash -LiteralPath $patchFile -Algorithm SHA256).Hash.Substring(0, 12)
$chinesePatch = Join-Path (Split-Path -Parent $PSScriptRoot) 'release-launcher/zh-CN/game.patch'
if ($ChineseCampaign) {
    if ($Action -in 'Play', 'Test') {
        throw 'Start the Chinese campaign using its packaged launcher, which supplies the localized campaign and font.'
    }
    $chineseVersion = (Get-FileHash -LiteralPath $chinesePatch -Algorithm SHA256).Hash.Substring(0, 12)
    $patchVersion = 'Z' + $patchVersion.Substring(0, 6) + $chineseVersion.Substring(0, 5)
}
$sourceParent = Join-Path $buildRoot "mod-$patchVersion"
$sourceDir = Join-Path $sourceParent "Stable-Decompile-$revision"
$binDir = Join-Path $sourceDir 'build/ReleaseGOTY_Win32/bin'
$exePath = Join-Path $binDir 'EasterEggPult.exe'
$localSdk = Join-Path $buildRoot 'nuget-sdk/kit'
$localSdkVersion = '10.0.26100.0'
$localSdkReady = @(
    "Include/$localSdkVersion/um/Windows.h"
    "Include/$localSdkVersion/ucrt/corecrt.h"
    "Lib/$localSdkVersion/um/x86/kernel32.lib"
    "Lib/$localSdkVersion/ucrt/x86/libucrt.lib"
    "bin/$localSdkVersion/x64/rc.exe"
    "DesignTime/CommonConfiguration/Neutral/UAP/$localSdkVersion/UAP.props"
) | ForEach-Object { Test-Path -LiteralPath (Join-Path $localSdk $_) }
$localSdkReady = $localSdkReady -notcontains $false

function Invoke-CurlDownload([string]$Url, [string]$Destination) {
    $partial = "$Destination.partial"
    & curl.exe --fail --location --silent --show-error --retry 2 --connect-timeout 30 --output $partial $Url
    if ($LASTEXITCODE -ne 0) { throw "Download failed: $Url" }
    Move-Item -LiteralPath $partial -Destination $Destination -Force
}

function Get-ModSource {
    $archive = Join-Path $buildRoot 'source-full.zip'
    $applied = Join-Path $sourceDir '.easter-egg-pult-applied'
    $solution = Join-Path $sourceDir 'PlantsVsZombies.sln'
    if ((Test-Path -LiteralPath $applied) -and (Test-Path -LiteralPath $solution)) { return }

    New-Item -ItemType Directory -Path $sourceParent -Force | Out-Null
    if (-not (Test-Path -LiteralPath $archive)) {
        Invoke-CurlDownload "https://codeload.github.com/$repository/zip/$revision" $archive
    }
    & tar.exe -xf $archive -C $sourceParent
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $solution)) {
        throw "Could not extract the source archive: $archive"
    }

    # A nested work tree keeps git apply from resolving paths against the mod repository.
    & git -C $sourceDir init --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Could not initialize the temporary source tree.' }
    & git -C $sourceDir -c core.autocrlf=false apply --whitespace=error --check $patchFile
    if ($LASTEXITCODE -ne 0) { throw 'The patch does not match the pinned source.' }
    & git -C $sourceDir -c core.autocrlf=false apply --whitespace=error $patchFile
    if ($LASTEXITCODE -ne 0) { throw 'Could not apply the Easter Egg Pult patch.' }
    if ($ChineseCampaign) {
        & git -C $sourceDir -c core.autocrlf=false apply --whitespace=error $chinesePatch
        if ($LASTEXITCODE -ne 0) { throw 'Could not apply the Chinese campaign patch.' }
    }
    Set-Content -LiteralPath $applied -Value $patchVersion -Encoding Ascii
}

function Find-MSBuild {
    $programFilesX86 = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
    $installer = Join-Path $programFilesX86 'Microsoft Visual Studio/Installer/vswhere.exe'
    if (Test-Path -LiteralPath $installer) {
        $found = @(& $installer -latest -products '*' -requires Microsoft.Component.MSBuild Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -find 'MSBuild\Current\Bin\MSBuild.exe')
        if ($found.Count -gt 0 -and (Test-Path -LiteralPath $found[0])) { return $found[0] }
        if ($localSdkReady) {
            foreach ($instance in @(& $installer -all -products '*' -property installationPath)) {
                $versionFile = Join-Path $instance 'VC/Auxiliary/Build/Microsoft.VCToolsVersion.v143.default.txt'
                $candidate = Join-Path $instance 'MSBuild/Current/Bin/MSBuild.exe'
                if (-not (Test-Path -LiteralPath $versionFile) -or -not (Test-Path -LiteralPath $candidate)) { continue }
                $version = (Get-Content -LiteralPath $versionFile -Raw).Trim()
                if (Test-Path -LiteralPath (Join-Path $instance "VC/Tools/MSVC/$version/bin/Hostx64/x86/cl.exe")) {
                    return $candidate
                }
            }
        }
    }
    $command = Get-Command MSBuild.exe -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    throw 'Install Visual Studio 2022 Build Tools with Desktop development with C++, the v143 toolset, and a Windows 10/11 SDK.'
}

function Get-GameDirectory {
    if ($GameDir) {
        $candidates = @($GameDir)
    } else {
        $uninstallKeys = @(
            'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
            'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
            'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
        )
        $candidates = @(
            Get-ItemProperty -Path $uninstallKeys -ErrorAction SilentlyContinue |
                Where-Object { $_.PSObject.Properties['DisplayName'] -and
                    $_.DisplayName -like 'Plants vs. Zombies*' -and $_.PSObject.Properties['InstallLocation'] } |
                ForEach-Object { $_.InstallLocation }
        )
    }
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath (Join-Path $candidate 'main.pak')) -and
            (Test-Path -LiteralPath (Join-Path $candidate 'properties') -PathType Container)) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    throw 'Pass -GameDir with the GOTY folder containing main.pak and properties.'
}

function Get-RuntimeLibraries {
    $dllDir = Join-Path $sourceDir 'bin/x86'
    foreach ($file in Get-ChildItem -LiteralPath $dllDir -File -Filter '*.dll') {
        if ($file.Length -gt 1024) { continue }
        $pointer = Get-Content -LiteralPath $file.FullName -Raw
        if ($pointer -notmatch '(?m)^oid sha256:([0-9a-f]{64})\s*$') {
            throw "Invalid Git LFS pointer: $($file.Name)"
        }
        $expected = $Matches[1]
        $cacheDir = Join-Path $buildRoot 'runtime-x86'
        New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null
        $cached = Join-Path $cacheDir "$expected.dll"
        if (-not (Test-Path -LiteralPath $cached) -or
            (Get-FileHash -LiteralPath $cached -Algorithm SHA256).Hash -ne $expected) {
            Invoke-CurlDownload "https://media.githubusercontent.com/media/$repository/$revision/bin/x86/$($file.Name)" $cached
        }
        if ((Get-FileHash -LiteralPath $cached -Algorithm SHA256).Hash -ne $expected) {
            throw "SHA-256 mismatch for $($file.Name)."
        }
        Copy-Item -LiteralPath $cached -Destination $file.FullName -Force
    }
}

function Get-ZlibRuntime([string]$MSBuildPath, [string[]]$SdkArguments) {
    $dir = Join-Path $buildRoot 'zlib'
    $dll = Join-Path $dir 'zlib1.dll'
    $importLib = Join-Path $dir 'zlib1.lib'
    if ((Test-Path -LiteralPath $dll) -and (Test-Path -LiteralPath $importLib)) { return $dll }

    New-Item -ItemType Directory -Path $dir -Force | Out-Null
    $archive = Join-Path $dir 'zlib-1.4.tar.gz'
    if (-not (Test-Path -LiteralPath $archive)) {
        Invoke-CurlDownload 'https://github.com/madler/zlib/releases/download/v1.4/zlib-1.4.tar.gz' $archive
    }
    $expected = '02dd159783677a749c04adbdd02b55b8a2bcc7e054f51b76b549199a916ad584'
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) {
        throw 'zlib 1.4 source checksum mismatch.'
    }
    $zlibSource = Join-Path $dir 'zlib-1.4'
    if (-not (Test-Path -LiteralPath (Join-Path $zlibSource 'zlib.h'))) {
        & tar.exe -xf $archive -C $dir
        if ($LASTEXITCODE -ne 0) { throw 'Could not extract zlib.' }
    }
    $project = Join-Path $PSScriptRoot 'ZlibRuntime.vcxproj'
    $argsZlib = @('/nologo', '/p:Configuration=Release', '/p:Platform=Win32', '/p:TargetName=zlib1',
        "/p:ZlibSource=$zlibSource", "/p:OutDir=$dir/", "/p:IntDir=$dir/obj/")
    & $MSBuildPath $project @argsZlib @SdkArguments | Out-Host
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $dll) -or -not (Test-Path -LiteralPath $importLib)) {
        throw 'Could not build zlib1.dll and its import library.'
    }
    return $dll
}

function Copy-OptionalArt {
    $artDir = Join-Path $PSScriptRoot 'art'
    $dest = Join-Path $binDir 'extension/images'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($image in Get-ChildItem -LiteralPath $artDir -File -Filter 'easter-egg-*.png') {
        Copy-Item -LiteralPath $image.FullName -Destination $dest -Force
    }
    $lanternLayers = @('halloween-lantern-body.png', 'halloween-lantern-wings.png')
    $redesignDir = Join-Path $artDir 'halloween-lantern-redesign'
    $lanternSources = @($lanternLayers | ForEach-Object { Join-Path $redesignDir $_ })
    if ((Test-Path -LiteralPath $lanternSources -PathType Leaf) -contains $false) {
        $lanternSources = @($lanternLayers | ForEach-Object { Join-Path $artDir $_ })
    }
    foreach ($image in $lanternSources + (Join-Path $artDir 'snow-fir.png')) {
        if (Test-Path -LiteralPath $image -PathType Leaf) {
            Copy-Item -LiteralPath $image -Destination $dest -Force
        }
    }
}

function Copy-PlantArt {
    $artDir = Join-Path $PSScriptRoot 'art'
    $dest = Join-Path $binDir 'extension/images'
    $layers = @(
        'christmas-tree-layer-body.png', 'christmas-tree-layer-ornaments.png', 'christmas-tree-layer-star.png',
        'trellis-front.png', 'trellis-back.png', 'thorn-trellis-front.png', 'thorn-trellis-back.png',
        'christmas-mistletoe-stems.png', 'christmas-mistletoe-leaves-fruitless.png', 'christmas-mistletoe-berries.png',
        'mistletoe-glow.png', 'triplaris.png',
        'icefield-moss/icefield-moss-body.png', 'icefield-moss/icefield-moss-eyes-open.png',
        'icefield-moss/icefield-moss-eyes-half.png', 'icefield-moss/icefield-moss-eyes-closed.png'
    )
    foreach ($layer in $layers) {
        $image = Join-Path $artDir $layer
        if (-not (Test-Path -LiteralPath $image -PathType Leaf)) {
            throw "Missing plant art: $image"
        }
        Copy-Item -LiteralPath $image -Destination $dest -Force
    }
}

function Copy-ReindeerArt {
    $art = Join-Path $PSScriptRoot 'art/reindeer-zombie/runtime'
    $dest = Join-Path $binDir 'extension/images/reindeer'
    if (!(Test-Path -LiteralPath $art -PathType Container)) {
        throw "Missing reindeer art: $art"
    }
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($image in Get-ChildItem -LiteralPath $art -File -Filter '*.png') {
        Copy-Item -LiteralPath $image.FullName -Destination $dest -Force
    }
}
function Copy-SunPitcherArt {
    $source = Join-Path $PSScriptRoot 'art/sun-pitcher'
    $dest = Join-Path $binDir 'extension/images/sun-pitcher'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($name in '01-stock-back-leaves','02-pitcher-back','03-pitcher-front','04-eyes','05-leaf-lid','06-stock-front-leaves','07-lid-keyframes') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-SunLilyArt {
    $source = Join-Path $PSScriptRoot 'art/sun-lily'
    $dest = Join-Path $binDir 'extension/images/sun-lily'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($name in '01-stem','02-eyes','03-leaf-left','04-leaf-right','05-crown',
        '01-top','02-upper-right','03-lower-right','04-lower-left','05-upper-left') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-SunBouquetArt {
    $source = Join-Path $PSScriptRoot 'art/sun-bouquet'
    $dest = Join-Path $binDir 'extension/images/sun-bouquet'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($name in '00-foliage','01-back-left','02-back-center','03-back-right',
        '04-front-left','05-front-right','06-eyes','07-mouth') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}

function Copy-SunCoronaArt {
    $source = Join-Path $PSScriptRoot 'art/sun-corona'
    $dest = Join-Path $binDir 'extension/images/sun-corona'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($name in 'idle','charge','volley','sun-ammo-frames','sun-trail-puff','portrait') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-SleepBeanArt {
    $source = Join-Path $PSScriptRoot 'art/sleep-bean'
    $dest = Join-Path $binDir 'extension/images/sleep-bean'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($layer in 'leaf','body','body-dim','body-dark','portrait') {
        Copy-Item -LiteralPath (Join-Path $source "$layer.png") -Destination $dest -Force
    }
}
function Copy-DreamsongArt {
    $source = Join-Path $PSScriptRoot 'art/dreamsong'
    $dest = Join-Path $binDir 'extension/images/dreamsong'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'awake','prone','spirit','sleep','wake','fire','spore') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
    $soundDest = Join-Path $binDir 'extension/sounds/dreamsong'
    [IO.Directory]::CreateDirectory($soundDest) | Out-Null
    foreach ($pitch in 'do','re','mi','fa','sol','la','si') {
        Copy-Item -LiteralPath (Join-Path $source "note-$pitch.png"),(Join-Path $source "note-$pitch-spore.png") -Destination $dest -Force
        Copy-Item -LiteralPath (Join-Path $source "sounds/$pitch.wav") -Destination $soundDest -Force
    }
}
function Copy-RabbitZombieArt {
    $source = Join-Path $PSScriptRoot 'art/rabbit-zombie/parts'
    $dest = Join-Path $binDir 'extension/images/rabbit-zombie'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    $parts = 'rabbit-hood','rabbit-torso','rabbit-tail','far-upper-arm','far-forearm','far-glove',
        'near-upper-arm','near-forearm','near-glove','far-thigh','far-shin','far-slipper',
        'near-thigh','near-shin','near-slipper'
    foreach ($part in $parts) {
        Copy-Item -LiteralPath (Join-Path $source "$part.png") -Destination $dest -Force
    }
}
function Copy-ChickZombieArt {
    $source = Join-Path $PSScriptRoot 'art/chick-zombie/runtime'
    $dest = Join-Path $binDir 'extension/images/chick-zombie'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($clip in 'flight','walk','fall','get-up','death','peck') {
        Copy-Item -LiteralPath (Join-Path $source "$clip.png") -Destination $dest -Force
    }
}
function Copy-SantaSleighArt {
    $source = Join-Path $PSScriptRoot 'art/santa-yeti/runtime'
    $dest = Join-Path $binDir 'extension/images/santa-yeti'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($clip in 'ride','break','walk','chew','death','throw','wreck-v3','stun-v3') {
        Copy-Item -LiteralPath (Join-Path $source "$clip.png") -Destination $dest -Force
    }
}
function Copy-CatrinaZombieArt {
    $source = Join-Path $PSScriptRoot 'art/catrina-zombie'
    $dest = Join-Path $binDir 'extension/images/catrina-zombie'
    $soundDest = Join-Path $binDir 'extension/sounds/catrina-zombie'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    [IO.Directory]::CreateDirectory($soundDest) | Out-Null
    foreach ($part in 'jacket','skirt','brooch','near-upper-sleeve','near-lower-sleeve',
        'hand','far-sleeve','near-shoe','far-shoe','note','petals') {
        Copy-Item -LiteralPath (Join-Path $source "parts/$part.png") -Destination $dest -Force
    }
    Copy-Item -LiteralPath (Join-Path $source 'runtime/hat.png') -Destination $dest -Force
    Copy-Item -LiteralPath (Join-Path $source 'runtime/boss-hat.png') -Destination $dest -Force
    Copy-Item -LiteralPath (Join-Path $source 'voice.wav') -Destination $soundDest -Force
}
function Copy-GiftImpArt {
    $source = Join-Path $PSScriptRoot 'art/christmas-imp'
    $dest = Join-Path $binDir 'extension/images/christmas-imp'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($part in 'gift-box','santa-hat','pointed-ear') {
        Copy-Item -LiteralPath (Join-Path $source "$part.png") -Destination $dest -Force
    }
}
function Copy-CanopyZombieArt {
    $source = Join-Path $PSScriptRoot 'art/marigold-canopy-zombie'
    $dest = Join-Path $binDir 'extension/images/marigold-canopy-zombie'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($part in 'gate-canopy','gate-canopy-damaged','support-pole','papel-picado','sugar-skull') {
        Copy-Item -LiteralPath (Join-Path $source "$part.png") -Destination $dest -Force
    }
}
function Copy-MusicianArt {
    $source = Join-Path $PSScriptRoot 'art/undead-musician'
    $dest = Join-Path $binDir 'extension/images/undead-musician'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($part in 1..11) {
        Copy-Item -LiteralPath (Join-Path $source "$part.png") -Destination $dest -Force
    }
}
function Copy-DragonDanceArt {
    $source = Join-Path $PSScriptRoot 'art/dragon-dance'
    $dest = Join-Path $binDir 'extension/images/dragon-dance'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    Copy-Item -Path (Join-Path $source '*.png') -Destination $dest -Force
}
function Copy-RabbitLordArt {
    $dest = Join-Path $binDir 'extension/images/rabbit-lord'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    Copy-Item -Path (Join-Path $PSScriptRoot 'art/rabbit-lord/*') -Destination $dest -Force
}
function Copy-SnowmobileArt {
    $dest = Join-Path $binDir 'extension/images/snowmobile'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    Copy-Item -Path (Join-Path $PSScriptRoot 'art/snowmobile/*.png') -Destination $dest -Force
}
function Copy-FirecrackerCartArt {
    $source = Join-Path $PSScriptRoot 'art/firecracker-cart'
    $dest = Join-Path $binDir 'extension/images/firecracker-cart'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    Copy-Item -Path (Join-Path $source '*.png') -Destination $dest -Force
}
function Copy-LionDanceArt {
    $source = Join-Path $PSScriptRoot 'art/lion-dance'
    $dest = Join-Path $binDir 'extension/images/lion-dance'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($part in 'head','chin','cloth','tail','dented','ear') {
        Copy-Item -LiteralPath (Join-Path $source "$part.png") -Destination $dest -Force
    }
}
function Copy-FestivalMarigoldArt {
    $source = Join-Path $PSScriptRoot 'art/festival-marigold'
    $sounds = Join-Path $binDir 'extension/sounds/festival-marigold'
    [IO.Directory]::CreateDirectory($sounds) | Out-Null
    Copy-Item -LiteralPath (Join-Path $source 'petal-chime.wav') -Destination $sounds -Force
    $dest = Join-Path $binDir 'extension/images/festival-marigold'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'idle-sheet','singing-sheet','singing-with-staff-and-notes-sheet','melody-projectile','card') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
    foreach ($pitch in 'do','re','mi','fa','sol','la','si') {
        Copy-Item -LiteralPath (Join-Path $source "melody-projectile-$pitch.png") -Destination $dest -Force
    }
}
function Copy-DreamLanternArt {
    $source = Join-Path $PSScriptRoot 'art/dream-lantern'
    $dest = Join-Path $binDir 'extension/images/dream-lantern'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'awake-idle-sheet','sleep-idle-sheet','sleep-sheet','wake-sheet','burst-wake-sheet') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-CandleKonjacArt {
    $source = Join-Path $PSScriptRoot 'art/candle-konjac'
    $dest = Join-Path $binDir 'extension/images/candle-konjac'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'idle','berry-red','berry-orange','berry-yellow','berry-green') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-RoyalWaterLilyArt {
    $source = Join-Path $PSScriptRoot 'art/royal-water-lily/leaf.png'
    $destination = Join-Path $binDir 'extension/images/royal-water-lily'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination -Force
}
function Copy-WispSaplingArt {
    $source = Join-Path $PSScriptRoot 'art/wisp-sapling/sapling.png'
    $destination = Join-Path $binDir 'extension/images/wisp-sapling'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination -Force
}
function Copy-DandelionArt {
    $source = Join-Path $PSScriptRoot 'art/dandelion'
    $destination = Join-Path $binDir 'extension/images/dandelion'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    foreach ($name in 'idle-full', 'idle-bald', 'trigger-left', 'trigger-right', 'seed', 'card') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $destination -Force
    }
}
function Copy-CottonArt {
    $source = Join-Path $PSScriptRoot 'art/cotton'
    $destination = Join-Path $binDir 'extension/images/cotton'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    foreach ($name in 'plant.png', 'projectile.png') {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $destination -Force
    }
}
function Copy-GhostfireArt {
    $source = Join-Path $PSScriptRoot 'art/ghostfire'
    $dest = Join-Path $binDir 'extension/images/ghostfire'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'idle-sheet','launch-sheet','flight-sheet') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-WaterGhostArt {
    $source = Join-Path $PSScriptRoot 'art/water-ghost'
    $destination = Join-Path $binDir 'extension/images/water-ghost'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    foreach ($name in 'unlit-sheet.png','lit-sheet.png','slow-leaf-atlas.png') {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $destination -Force
    }
}
function Copy-GoldenBambooArt {
    $source = Join-Path (Split-Path -Parent $PSScriptRoot) 'design/golden-bamboo/sprites'
    $dest = Join-Path $binDir 'extension/images/golden-bamboo'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'idle','aim','volley','reload','launch','up','down','card','card-imitater','tube-parts','firecracker-up','firecracker-down') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-BambooFirecrackerArt {
    $source = Join-Path $PSScriptRoot 'art/bamboo-firecracker'
    $destination = Join-Path $binDir 'extension/images/bamboo-firecracker'
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    foreach ($name in 'atlas-hd', 'card') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $destination -Force
    }
}
function Copy-AnthuriumArt {
    $source = Join-Path $PSScriptRoot 'art/anthurium-radar'
    $dest = Join-Path $binDir 'extension/images/anthurium-radar'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'idle.png', 'foliage.png', 'control.png') {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $dest -Force
    }
}
function Copy-CoconutArt {
    $dest = Join-Path $binDir 'extension/images/coconut'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'palm.png', 'palm-1.png', 'palm-2.png', 'palm-3.png', 'palm-4.png', 'motion.bin', 'roll.png', 'float.png', 'split.png') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/coconut/$name") -Destination $dest -Force
    }
}
function Copy-HoneydewArt {
    $dest = Join-Path $binDir 'extension/images/honeydew'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'vine.png', 'vine-1.png', 'vine-2.png', 'vine-3.png', 'motion.bin', 'roll.png', 'burst.png') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/honeydew/$name") -Destination $dest -Force
    }
}
function Copy-TrapAndArumArt {
    foreach ($plant in 'snap-trap', 'venus-flytrap', 'titan-arum', 'windmill-palm', 'caltrop', 'cocklebur') {
        $source = Join-Path $PSScriptRoot "art/$plant"
        $dest = Join-Path $binDir "extension/images/$plant"
        [IO.Directory]::CreateDirectory($dest) | Out-Null
        foreach ($name in 'card.png', 'atlas.png') {
            Copy-Item -LiteralPath (Join-Path $source $name) -Destination $dest -Force
        }
    }
}
function Copy-BeeOrchidArt {
    $source = Join-Path $PSScriptRoot 'art/bee-orchid'
    $dest = Join-Path $binDir 'extension/images/bee-orchid'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'base.png', 'flight.png', 'base-lilac.png', 'flight-lilac.png', 'base-white.png', 'flight-white.png') {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $dest -Force
    }
}
function Copy-ScarletWaxcapArt {
    $source = Join-Path $PSScriptRoot 'art/scarlet-waxcap'
    $dest = Join-Path $binDir 'extension/images/scarlet-waxcap'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($name in 'body','damaged','spirit','mist-charge','mist-flight','spirit-mist','card','star','transition-cloud') {
        Copy-Item -LiteralPath (Join-Path $source "$name.png") -Destination $dest -Force
    }
}
function Copy-EncounterArt {
    $source = Join-Path $PSScriptRoot 'art/first-encounter'
    $dest = Join-Path $binDir 'extension/images/first-encounter'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($group in @{w=6; p=29; z=12; b=4}.GetEnumerator()) {
        for ($i = 0; $i -lt $group.Value; $i++) {
            foreach ($suffix in '.png','-zh.png','.txt') {
                $name = "$($group.Key)$i$suffix"
                Copy-Item -LiteralPath (Join-Path $source $name) -Destination $dest -Force
            }
        }
    }
}

function Copy-WeatherHudArt {
    $source = Join-Path $PSScriptRoot 'art/weather-hud'
    $dest = Join-Path $binDir 'extension/images/weather-hud'
    [IO.Directory]::CreateDirectory($dest) | Out-Null
    foreach ($icon in 'snow','sun-rain','haze','undead','wind','fireworks') {
        Copy-Item -LiteralPath (Join-Path $source "$icon.png") -Destination $dest -Force
    }
    $sounds = Join-Path $binDir 'extension/sounds/roof-fireworks'
    [IO.Directory]::CreateDirectory($sounds) | Out-Null
    foreach ($variant in 0..2) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/roof-fireworks/fall-$variant.wav") -Destination $sounds -Force
    }
    $fireworks = Join-Path $binDir 'extension/images/roof-fireworks'
    [IO.Directory]::CreateDirectory($fireworks) | Out-Null
    foreach ($name in 'sky','sparks','glow') {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/roof-fireworks/$name.png") -Destination $fireworks -Force
    }
}

function Copy-FlyingUmbrellaArt {
    $source = Join-Path $PSScriptRoot 'art/umbrella-flight'
    $destination = Join-Path $binDir 'extension/images/umbrella-flight'
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    foreach ($name in @('base.png', 'hub.png', 'launch.png', 'rotor.png', 'idle.png', 'guard.png')) {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $destination -Force
    }
}
if ($Action -eq 'Prepare') {
    Get-ModSource
    Write-Host "Source ready: $sourceDir"
    return
}

if ($Action -eq 'Build') {
    $gamePath = Get-GameDirectory
    $msbuild = Find-MSBuild
    Get-ModSource

    # The pinned upstream widget has two Latin-1 wide character literals among UTF-8 sources.
    $widget = Join-Path $sourceDir 'SexyAppFramework/EditWidget.cpp'
    $latin1 = [Text.Encoding]::GetEncoding(28591)
    $widgetText = $latin1.GetString([IO.File]::ReadAllBytes($widget))
    $normalizedWidget = $widgetText.Replace("L'$([char]0xC0)'", "L'\u00C0'").Replace("L'$([char]0xFF)'", "L'\u00FF'")
    if ($normalizedWidget -cne $widgetText) {
        [IO.File]::WriteAllBytes($widget, $latin1.GetBytes($normalizedWidget))
    }

    $solution = Join-Path $sourceDir 'PlantsVsZombies.sln'
    $buildArgs = @('/nologo', '/m', '/p:Configuration=ReleaseGOTY', '/p:Platform=Win32',
        '/p:TargetName=EasterEggPult', '/p:PostBuildEventUseInBuild=false')
    $sdkArgs = @()
    if ($localSdkReady) {
        $sdkRoot = (Resolve-Path -LiteralPath $localSdk).Path + '/'
        $sdkArgs = @("/p:WindowsSdkDir_10=$sdkRoot", "/p:WindowsSdkDir=$sdkRoot",
            "/p:UniversalCRTSdkDir_10=$sdkRoot", "/p:UniversalCRTSdkDir=$sdkRoot",
            "/p:UCRTContentRoot=$sdkRoot",
            "/p:WindowsTargetPlatformVersion=$localSdkVersion", "/p:TargetUniversalCRTVersion=$localSdkVersion",
            '/p:PreferredToolArchitecture=x64')
    }
    $zlibRuntime = Get-ZlibRuntime $msbuild $sdkArgs
    $zlibImport = [IO.Path]::ChangeExtension($zlibRuntime, '.lib')
    $linkImport = Join-Path $sourceDir 'lib/zlibWin32/zlib.lib'
    # Link with the generated import library so the DLL's named exports match the executable.
    if ((Get-FileHash -LiteralPath $linkImport).Hash -ne (Get-FileHash -LiteralPath $zlibImport).Hash) {
        Copy-Item -LiteralPath $zlibImport -Destination $linkImport -Force
    }
    $previousClOptions = [Environment]::GetEnvironmentVariable('_CL_', 'Process')
    $clOptions = "$previousClOptions /utf-8"
    if ($localSdkReady) { $clOptions += ' /Z7' }
    try {
        # Upstream files use UTF-8. On a Chinese Windows locale, the default code page can consume C++ tokens after comments.
        [Environment]::SetEnvironmentVariable('_CL_', $clOptions, 'Process')
        & $msbuild $solution @buildArgs @sdkArgs
        $buildStatus = $LASTEXITCODE
    } finally {
        [Environment]::SetEnvironmentVariable('_CL_', $previousClOptions, 'Process')
    }
    if ($buildStatus -ne 0 -or -not (Test-Path -LiteralPath $exePath)) {
        throw 'The ReleaseGOTY Win32 build failed.'
    }

    Get-RuntimeLibraries
    foreach ($asset in Get-ChildItem -LiteralPath (Join-Path $sourceDir 'assets')) {
        Copy-Item -LiteralPath $asset.FullName -Destination $binDir -Recurse -Force
    }
    Copy-Item -LiteralPath (Join-Path $gamePath 'main.pak') -Destination $binDir -Force
    Copy-Item -LiteralPath (Join-Path $gamePath 'properties') -Destination $binDir -Recurse -Force
    foreach ($dll in Get-ChildItem -LiteralPath (Join-Path $sourceDir 'bin/x86') -File -Filter '*.dll') {
        Copy-Item -LiteralPath $dll.FullName -Destination $binDir -Force
    }
    Copy-Item -LiteralPath $zlibRuntime -Destination $binDir -Force
}

if (-not (Test-Path -LiteralPath $exePath) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'main.pak')) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'SDL3.dll')) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'zlib1.dll'))) {
    throw 'Run -Action Build successfully before launching.'
}
Copy-OptionalArt
Copy-PlantArt
Copy-ReindeerArt
Copy-SunPitcherArt
Copy-SunLilyArt
Copy-SunCoronaArt
Copy-SunBouquetArt
Copy-SleepBeanArt
Copy-DreamsongArt
Copy-DreamLanternArt
Copy-GhostfireArt
Copy-FlyingUmbrellaArt
Copy-WispSaplingArt
Copy-DandelionArt
Copy-CottonArt
Copy-CandleKonjacArt
Copy-RoyalWaterLilyArt
Copy-WaterGhostArt
Copy-FestivalMarigoldArt
Copy-ScarletWaxcapArt
Copy-BambooFirecrackerArt
Copy-GoldenBambooArt
Copy-AnthuriumArt
Copy-BeeOrchidArt
Copy-CoconutArt
Copy-HoneydewArt
Copy-TrapAndArumArt
Copy-CanopyZombieArt
Copy-MusicianArt
$sailDir = Join-Path $binDir 'extension/images/sail'
[IO.Directory]::CreateDirectory($sailDir) | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/sail/banner.png') -Destination $sailDir -Force
$shutterDir = Join-Path $binDir 'extension/images/shutter'
[IO.Directory]::CreateDirectory($shutterDir) | Out-Null
foreach ($part in Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'art/shutter') -Filter '*.png' -File) {
    Copy-Item -LiteralPath $part.FullName -Destination $shutterDir -Force
}
$umbrellaDir = Join-Path $binDir 'extension/images/umbrella'
[IO.Directory]::CreateDirectory($umbrellaDir) | Out-Null
foreach ($part in 1..4) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/umbrella/$part.png") -Destination $umbrellaDir -Force
}
$boatDir = Join-Path $binDir 'extension/images/eggboat'
[IO.Directory]::CreateDirectory($boatDir) | Out-Null
foreach ($part in 1..15) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot "art/eggboat/$part.png") -Destination $boatDir -Force
}
Copy-LionDanceArt
Copy-FirecrackerCartArt
Copy-RabbitLordArt
$halloween = Join-Path $binDir 'extension/images/halloween-count'
[IO.Directory]::CreateDirectory($halloween) | Out-Null
Copy-Item -Path (Join-Path $PSScriptRoot 'art/halloween-count/*') -Destination $halloween -Force
Copy-SnowmobileArt
Copy-DragonDanceArt
Copy-RabbitZombieArt
Copy-ChickZombieArt
Copy-SantaSleighArt
Copy-GiftImpArt
Copy-CatrinaZombieArt
Copy-EncounterArt
Copy-WeatherHudArt
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/trip-key.png') -Destination (Join-Path $binDir 'extension/images') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/trip-shop.png') -Destination (Join-Path $binDir 'extension/images') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/trip-relics.png') -Destination (Join-Path $binDir 'extension/images') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/large-pool-right-wing.png') -Destination (Join-Path $binDir 'extension/images') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/mod-seed-card-portraits.png') -Destination (Join-Path $binDir 'extension/images') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'art/gold-seed-foil.png') -Destination (Join-Path $binDir 'extension/images') -Force

if ($Action -eq 'Build') {
    Write-Host "Built: $exePath"
    return
}

$launch = New-Object System.Diagnostics.ProcessStartInfo
$launch.FileName = $exePath
$launch.WorkingDirectory = $binDir
$launch.UseShellExecute = $false
$launch.EnvironmentVariables.Remove('PVZ_EASTER_EGG_TEST')
$launch.EnvironmentVariables.Remove('PVZ_EASTER_EGG_ENDLESS')
if ($Action -eq 'Test') {
    $launch.EnvironmentVariables['PVZ_EASTER_EGG_TEST'] =
        [Globalization.CultureInfo]::InvariantCulture.TextInfo.ToTitleCase($Egg.ToLowerInvariant())
    if ($Endless) {
        $launch.EnvironmentVariables['PVZ_EASTER_EGG_ENDLESS'] = '1'
        Write-Host 'At the main menu, press F7 for Survival: Endless with 9000 starting sun.'
    } else {
        Write-Host 'At the main menu, select a profile and press F7 to open the test lawn.'
    }
    Write-Host 'F8 opens Invisighoul. F9 opens Survival: Fog with 9000 starting sun.'
}
[System.Diagnostics.Process]::Start($launch) | Out-Null
