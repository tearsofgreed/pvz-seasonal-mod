param([switch]$SunLily)

$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot, '..'))
$patch = [IO.Path]::Combine($root, 'easter-egg-pult.patch')
$stream = [IO.File]::OpenRead($patch)
$sha = [Security.Cryptography.SHA256]::Create()
try {
    $version = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').Substring(0, 12)
}
finally {
    $sha.Dispose()
    $stream.Dispose()
}

$build = [IO.Path]::Combine($root, '.pvz-build', "mod-$version")
$game = $null
if ([IO.Directory]::Exists($build)) {
    foreach ($source in [IO.Directory]::GetDirectories($build, 'Stable-Decompile-*')) {
        $candidate = [IO.Path]::Combine($source, 'build', 'ReleaseGOTY_Win32', 'bin', 'EasterEggPult.exe')
        if ([IO.File]::Exists($candidate)) {
            $game = $candidate
            break
        }
    }
}
if (!$game) {
    throw "No game build found for patch $version."
}
$levelName = if ($SunLily) { 'sun-lily-test-level.tsv' } else { 'easter-pool-test-level.tsv' }
$previewId = if ($SunLily) { '91003' } else { '91002' }
$level = [IO.Path]::Combine($PSScriptRoot, $levelName)
if (![IO.File]::Exists($level)) {
    throw "Preview level is missing: $level"
}

$info = New-Object Diagnostics.ProcessStartInfo
$info.FileName = $game
$info.WorkingDirectory = [IO.Path]::GetDirectoryName($game)
$info.UseShellExecute = $false
$info.EnvironmentVariables.Remove('PVZ_EASTER_EGG_TEST')
$info.EnvironmentVariables.Remove('PVZ_EASTER_EGG_ENDLESS')
$info.EnvironmentVariables['PVZ_ADVENTURE_FILE'] = $level
$info.EnvironmentVariables['PVZ_ADVENTURE_PREVIEW'] = $previewId
$process = [Diagnostics.Process]::Start($info)
$process.Dispose()
