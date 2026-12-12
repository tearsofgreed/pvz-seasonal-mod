#Requires -Version 7.4

[CmdletBinding(DefaultParameterSetName = 'Task')]
param(
    [Parameter(Mandatory, ParameterSetName = 'Task')]
    [ValidateScript({ -not [string]::IsNullOrWhiteSpace($_) })]
    [string]$Task,

    [Parameter(Mandatory, ParameterSetName = 'Verify')]
    [switch]$Verify,

    [Parameter(ParameterSetName = 'Task')]
    [string]$WorkingDirectory = $PSScriptRoot,

    [Parameter(ParameterSetName = 'Task')]
    [switch]$AllowWrite,

    [Parameter(ParameterSetName = 'Task')]
    [switch]$Json,

    [ValidateSet('Desktop', 'ApiKey')]
    [string]$Auth = 'Desktop',

    [string]$DshPath = 'C:\zr\software\dsh\resources\runtime\cli\bin\dsh.cmd'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$DshPath = (Get-Item -LiteralPath $DshPath).FullName

$cliHome = Join-Path $PSScriptRoot '.pvz-build/dsh-cli'
New-Item -ItemType Directory -Path $cliHome -Force | Out-Null
$arguments = @('headless')
$desktopCredentials = $null
if ($Auth -eq 'Desktop') {
    $desktopHome = $env:DSH_HOME
    if ([string]::IsNullOrWhiteSpace($desktopHome)) {
        $desktopHome = Join-Path $env:USERPROFILE '.dsh'
    }
    $desktopCredentials = Join-Path $desktopHome '.credentials.yaml'
    if (-not (Test-Path -LiteralPath $desktopCredentials -PathType Leaf)) {
        throw 'DSH desktop credentials were not found. Use -Auth ApiKey with DEEPSEEK_API_KEY set in the current process.'
    }

} elseif ([string]::IsNullOrWhiteSpace($env:DEEPSEEK_API_KEY)) {
    throw 'Set DEEPSEEK_API_KEY in the current process before using -Auth ApiKey.'
}

$previousHome = $env:DSH_HOME
$previousCredentials = $env:PVZ_DSH_DESKTOP_CREDENTIALS
$previousOutputEncoding = $OutputEncoding
$overlay = $null
$probeDirectory = $null
try {
    if ($Auth -eq 'Desktop') {
        $overlay = Join-Path $cliHome "desktop-auth-$([guid]::NewGuid().ToString('N')).yml"
        @'
- id: credentials
  disabled: false
  config:
    path: !!js process.env.PVZ_DSH_DESKTOP_CREDENTIALS
    watch: false
- id: authorization
  disabled: false
- id: deepseek-account
  disabled: false
- id: agent-default-model
  config:
    provider: deepseek-account
    model: deepseek-flash
'@ | Set-Content -LiteralPath $overlay -Encoding utf8
        $arguments += @('--patch', $overlay)
    }

    $permission = if ($AllowWrite) { 'workspace-write' } else { 'read-only' }
    $arguments += @('--permission-mode', $permission, '--approval-policy', 'never')
    if ($Json) {
        $arguments += '--json'
    }
    $arguments += '-'
    if ($Verify) {
        $probeDirectory = [System.IO.Directory]::CreateTempSubdirectory('pvz-dsh-verify-')
        $WorkingDirectory = $probeDirectory.FullName
        $probeFile = Join-Path $WorkingDirectory 'probe.txt'
        $expected = [guid]::NewGuid().ToString('N')
        Set-Content -LiteralPath $probeFile -Value $expected -Encoding utf8
        $Task = 'Read probe.txt from the current directory with a local file tool. Return just the text in the file, without formatting.'
    }

    $env:DSH_HOME = $cliHome
    $env:PVZ_DSH_DESKTOP_CREDENTIALS = $desktopCredentials
    $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    Push-Location -LiteralPath $WorkingDirectory
    try {
        if ($Verify) {
            $reply = @($Task | & $DshPath @arguments)
        } else {
            $Task | & $DshPath @arguments
        }
        $exitCode = $LASTEXITCODE
    } finally {
        Pop-Location
    }

    if ($exitCode -ne 0) {
        throw "DSH failed with exit code $exitCode (authentication: $Auth)."
    }
    if ($Verify) {
        if (($reply -join "`n").Trim() -cne $expected) {
            throw 'DSH did not return the contents of the read-only probe.'
        }
        if ((Get-Content -LiteralPath $probeFile -Raw).Trim() -cne $expected) {
            throw 'The verification file changed during the run.'
        }
        "DSH read-only verification passed (authentication: $Auth)."
    }
} finally {
    $env:DSH_HOME = $previousHome
    $env:PVZ_DSH_DESKTOP_CREDENTIALS = $previousCredentials
    $OutputEncoding = $previousOutputEncoding
    if ($overlay) {
        Remove-Item -LiteralPath $overlay -ErrorAction SilentlyContinue
    }
    if ($probeDirectory) {
        Remove-Item -LiteralPath $probeFile -ErrorAction SilentlyContinue
        # Nonrecursive deletion leaves any unexpected output available for inspection.
        try { $probeDirectory.Delete() } catch [System.IO.IOException] { }
    }
}
