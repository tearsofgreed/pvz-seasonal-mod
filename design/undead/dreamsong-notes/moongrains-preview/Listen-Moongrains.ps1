[CmdletBinding()]
param([ValidateSet('Play','Check')][string]$Mode = 'Play')

$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$active = (Get-Content -LiteralPath (Join-Path $workspace '.pvz-build/adventure-editor-project.txt') -Raw -Encoding UTF8).Trim()
$version = (Get-FileHash -LiteralPath (Join-Path $active 'easter-egg-pult.patch')).Hash.Substring(0,12)
$build = Join-Path $active ".pvz-build/mod-$version"
$source = @(Get-ChildItem -LiteralPath $build -Directory -Filter 'Stable-Decompile-*')
if ($source.Count -ne 1) { throw 'Could not identify the installed PVZ build.' }
$game = Join-Path $source[0].FullName 'build/ReleaseGOTY_Win32/bin'
Add-Type -Path (Join-Path $PSScriptRoot 'Player.cs')
[DreamsongMoongrains]::Run($game, (Join-Path $PSScriptRoot '../sounds'), $Mode)
