[CmdletBinding()]
param(
    [ValidateSet('Prepare', 'Build', 'Test', 'Play')]
    [string]$Action = 'Build',

    [string]$GameDir,

    [ValidateSet('Random', 'Ice', 'Butter', 'Blast', 'Hypno')]
    [string]$Egg = 'Random',

    [switch]$Endless,

    [switch]$AdventureEditor
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$revision = '6d24a221ad641dd9ae8ee8ddd635acd445eadd6f'
$repository = 'Frostwithasideofsalt/Stable-Decompile'
$buildRoot = Join-Path $PSScriptRoot '.pvz-build'
$patchFile = Join-Path $PSScriptRoot 'easter-egg-pult.patch'
$adventureDir = Join-Path $PSScriptRoot 'adventure-editor'
if ($AdventureEditor) {
    $patchFile = Join-Path $adventureDir 'base-E52FB9DFD04F.patch'
    $editorPatch = Join-Path $adventureDir 'game.patch'
}
$patchVersion = (Get-FileHash -LiteralPath $patchFile -Algorithm SHA256).Hash.Substring(0, 12)
if ($AdventureEditor) {
    $patchVersion += '-' + (Get-FileHash -LiteralPath $editorPatch -Algorithm SHA256).Hash.Substring(0, 12)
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
    if ($AdventureEditor) {
        & git -C $sourceDir -c core.autocrlf=false -c core.whitespace=cr-at-eol apply --whitespace=error $editorPatch
        if ($LASTEXITCODE -ne 0) { throw 'Could not apply the Adventure Editor patch.' }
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

function Copy-OptionalArt([string]$ReferenceDir) {
    $artDir = Join-Path $PSScriptRoot 'art'
    $dest = Join-Path $binDir 'extension/images'
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    $sources = @($artDir)
    $namedArt = @('halloween-lantern-body.png', 'halloween-lantern-wings.png', 'trellis-front.png', 'trellis-back.png')
    if ($AdventureEditor) {
        $namedArt += 'snow-fir.png', 'christmas-tree.png', 'christmas-ornaments.png'
    }
    if ($ReferenceDir) {
        $referenceArt = Join-Path $ReferenceDir 'extension/images'
        if (Test-Path -LiteralPath $referenceArt -PathType Container) { $sources += $referenceArt }
    }
    foreach ($sourceArt in $sources) {
        foreach ($image in Get-ChildItem -LiteralPath $sourceArt -File -Filter 'easter-egg-*.png') {
            Copy-Item -LiteralPath $image.FullName -Destination $dest -Force
        }
        foreach ($asset in $namedArt) {
            $image = Join-Path $sourceArt $asset
            if (Test-Path -LiteralPath $image -PathType Leaf) {
                Copy-Item -LiteralPath $image -Destination $dest -Force
            }
        }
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
    if ($AdventureEditor) {
        Copy-OptionalArt $gamePath
        [IO.File]::WriteAllText((Join-Path $buildRoot 'adventure-editor-exe.txt'), $exePath)
    } else {
        Copy-OptionalArt
    }
    Write-Host "Built: $exePath"
    return
}

if (-not (Test-Path -LiteralPath $exePath) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'main.pak')) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'SDL3.dll')) -or
    -not (Test-Path -LiteralPath (Join-Path $binDir 'zlib1.dll'))) {
    throw 'Run -Action Build successfully before launching.'
}
if (!$AdventureEditor) { Copy-OptionalArt }

$launch = New-Object System.Diagnostics.ProcessStartInfo
$launch.FileName = $exePath
$launch.WorkingDirectory = $binDir
$launch.UseShellExecute = $false
$launch.EnvironmentVariables.Remove('PVZ_EASTER_EGG_TEST')
$launch.EnvironmentVariables.Remove('PVZ_EASTER_EGG_ENDLESS')
$launch.EnvironmentVariables.Remove('PVZ_ADVENTURE_FILE')
$launch.EnvironmentVariables.Remove('PVZ_ADVENTURE_PREVIEW')
if ($AdventureEditor) {
    $launch.EnvironmentVariables['PVZ_ADVENTURE_FILE'] = Join-Path $adventureDir 'adventure-levels.tsv'
}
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
