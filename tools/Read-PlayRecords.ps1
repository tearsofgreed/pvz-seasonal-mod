<#
.SYNOPSIS
Lists the 15 most recent local play sessions by default.
.EXAMPLE
.\tools\Read-PlayRecords.ps1 -Limit 5
.EXAMPLE
.\tools\Read-PlayRecords.ps1 -Root 'D:\PlayRecords' -OpenFolder
.DESCRIPTION
Use an absolute path to the folder containing the monthly subfolders.
The default is PVZ_PLAY_RECORD_DIR or the developer build's local records folder.
OpenFolder creates the folder if needed and opens it in Explorer.
#>
[CmdletBinding()]
param(
    [string]$Root = $env:PVZ_PLAY_RECORD_DIR,
    [ValidateRange(1,100000)][int]$Limit = 15,
    [switch]$OpenFolder
)
$ErrorActionPreference = 'Stop'
if (-not $Root) { $Root = Join-Path $env:LOCALAPPDATA 'PvZ-Seasonal-Mod\PlayRecords' }
if (-not [IO.Path]::IsPathRooted($Root)) { throw 'Use an absolute play record directory.' }
if ($OpenFolder) {
    [void][IO.Directory]::CreateDirectory($Root)
    Invoke-Item -LiteralPath $Root
}
Write-Host "Play records: $Root"
if ($env:PVZ_PLAY_RECORD -eq '0' -or (Test-Path -LiteralPath (Join-Path $Root 'disabled'))) {
    Write-Warning 'Recording is disabled for new games.'
}
if (-not (Test-Path -LiteralPath $Root -PathType Container)) { Write-Host 'No sessions yet.'; return }

# Read-only, including when the game still has a file open. Only parse the
# first and last JSON objects. An incomplete tail never counts as a defeat.
$files = @(Get-ChildItem -LiteralPath $Root -Directory |
    Where-Object { $_.Name -match '^\d{4}-\d{2}$' } |
    ForEach-Object { Get-ChildItem -LiteralPath $_.FullName -File -Filter '*.jsonl' } |
    Sort-Object Name -Descending | Select-Object -First $Limit)
if (-not $files.Count) { Write-Host 'No sessions yet.'; return }
foreach ($file in $files) {
    $reader = $null
    try {
        $stream = [IO.File]::Open($file.FullName, 'Open', 'Read', 'ReadWrite')
        $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::UTF8)
        $first = $reader.ReadLine() | ConvertFrom-Json
        if ($first.event -ne 'begin' -or $first.schema -ne 1) { throw 'Missing header or unknown schema.' }
        $last = $first
        $tail = $null
        while ($null -ne ($line = $reader.ReadLine())) { $tail = $line }
        if ($tail) {
            try { $last = $tail | ConvertFrom-Json }
            catch { $last = $null }
        }
        $result = if ($last.event -eq 'end') { $last.result } else { 'open/partial' }
        $level = if ($first.chapter) { "$($first.chapter)-$($first.stage)" }
                 elseif ($first.map) { "map $($first.map)" } else { $first.level }
        $entry = if ($first.loaded) { 'resume' } elseif ($first.preview) { 'preview' } else { 'game' }
        [pscustomobject]@{
            SessionUTC = $first.id
            Level = $level
            Entry = $entry
            Result = $result
            Events = $last.seq
            KiB = [Math]::Ceiling($file.Length / 1024)
        }
    } catch {
        Write-Warning "$($file.Name) - $($_.Exception.Message)"
    } finally {
        if ($reader) { $reader.Dispose() }
    }
}
