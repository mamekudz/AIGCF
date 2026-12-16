param(
    [ValidateSet('Install', 'Verify', 'Repair', 'Rollback', 'Uninstall')][string]$Action = 'Install',
    [string]$ExtensionId,
    [string]$InstallRoot = (Join-Path $env:LOCALAPPDATA 'AIGCF\NativeService'),
    [string]$RegistryKey = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\org.aigcf.bolo_pilot'
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if (-not ('AigcfNativePath' -as [type])) {
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
public static class AigcfNativePath {
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern uint GetFinalPathNameByHandle(SafeFileHandle file, StringBuilder path, uint length, uint flags);
}
'@
}
function Resolve-HostFile([string]$File) {
    $stream = [IO.File]::Open($File, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try {
        $buffer = [Text.StringBuilder]::new(32768)
        $length = [AigcfNativePath]::GetFinalPathNameByHandle($stream.SafeFileHandle, $buffer, $buffer.Capacity, 0)
        if ($length -eq 0 -or $length -ge $buffer.Capacity) { throw 'Cannot resolve the native host file location.' }
        $resolved = $buffer.ToString()
        if ($resolved.StartsWith('\\?\UNC\')) { return '\\' + $resolved.Substring(8) }
        if ($resolved.StartsWith('\\?\')) { return $resolved.Substring(4) }
        return $resolved
    } finally { $stream.Dispose() }
}
if ($RegistryKey -ne 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\org.aigcf.bolo_pilot' -and
    $RegistryKey -notmatch '^HKCU:\\Software\\AIGCF\\InstallerTests\\[a-zA-Z0-9-]+$') { throw 'Unsupported registry destination.' }
$InstallRoot = [IO.Path]::GetFullPath($InstallRoot)
if ($InstallRoot -eq [IO.Path]::GetPathRoot($InstallRoot)) { throw 'Use a dedicated installation directory.' }
$statePath = Join-Path $InstallRoot 'install-state.json'
$hostPath = Join-Path $InstallRoot 'host.json'
$launcherPath = Join-Path $InstallRoot 'host.cmd'
$state = $null
if (Test-Path -LiteralPath $statePath) {
    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    if ($state.product -ne 'AIGCF.NativeService' -or
        (Resolve-HostFile (Join-Path $state.root 'install-state.json')) -ne (Resolve-HostFile $statePath)) { throw 'Installation ownership mismatch.' }
} elseif ((Test-Path -LiteralPath $InstallRoot) -and @(Get-ChildItem -LiteralPath $InstallRoot -Force).Count) {
    throw 'The target directory is not an AIGCF installation.'
}
if ((Test-Path -LiteralPath $InstallRoot) -and ((Get-Item -LiteralPath $InstallRoot).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Installation links are not supported.' }
$registeredPath = if (Test-Path -LiteralPath $hostPath) { Resolve-HostFile $hostPath } else { $hostPath }
if (Test-Path $RegistryKey) {
    $existingPath = (Get-Item $RegistryKey).GetValue('')
    if ($existingPath -ne $registeredPath -and $existingPath -ne $hostPath) { throw 'Another native host is registered. Reconfigure that registration explicitly before installing.' }
}

function Get-OwnedPath([string]$Base, [string]$Relative) {
    if ($Relative -notmatch '^[a-zA-Z0-9._/-]+$' -or $Relative.Split('/') -contains '..') { throw 'Invalid package path.' }
    $target = [IO.Path]::GetFullPath((Join-Path $Base $Relative))
    if (-not $target.StartsWith($Base.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Package path escapes its root.' }
    $part = $target
    while ($part.Length -ge $Base.Length) {
        if ((Test-Path -LiteralPath $part) -and ((Get-Item -LiteralPath $part).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Package links are not supported.' }
        $part = Split-Path -Parent $part
    }
    return $target
}
function Assert-Payload([string]$Base, $Files) {
    foreach ($file in $Files) {
        $target = Get-OwnedPath $Base $file.path
        if ((Get-PayloadHash $target) -ne $file.sha256) { throw "Checksum mismatch: $($file.path)" }
    }
}
function Get-PayloadHash([string]$File) {
    $stream = [IO.File]::OpenRead($File)
    $algorithm = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
    finally { $stream.Dispose(); $algorithm.Dispose() }
}
function Set-Active($Record) {
    if ($Record.version -notmatch '^\d+\.\d+\.\d+$' -or $Record.extensionId -notmatch '^[a-p]{32}$') { throw 'Invalid installed version or extension ID.' }
    $versionRoot = Get-OwnedPath $InstallRoot ('versions/' + $Record.version)
    Assert-Payload $versionRoot $Record.files
    $node = Resolve-HostFile (Join-Path $versionRoot 'runtime\node.exe')
    $hostScript = Resolve-HostFile (Join-Path $versionRoot 'dev\pilots\bolo-native\host.mjs')
    if (($node + $hostScript + $InstallRoot) -match '[%!\r\n"]') { throw 'Unsupported launcher path characters.' }
    $origin = 'chrome-extension://' + $Record.extensionId + '/'
    $launcher = '@echo off' + [Environment]::NewLine + 'set "AIGCF_NATIVE_ORIGIN=' + $origin + '"' + [Environment]::NewLine + '"' + $node + '" "' + $hostScript + '" %*' + [Environment]::NewLine
    [IO.File]::WriteAllText($launcherPath, $launcher, [Text.UTF8Encoding]::new($false))
    $hostManifest = @{ name = 'org.aigcf.bolo_pilot'; description = 'AIGCF local Bolo AI service'; path = (Resolve-HostFile $launcherPath); type = 'stdio'; allowed_origins = @($origin) }
    [IO.File]::WriteAllText($hostPath, ($hostManifest | ConvertTo-Json), [Text.UTF8Encoding]::new($false))
    New-Item -Path $RegistryKey -Force | Out-Null
    Set-Item -Path $RegistryKey -Value (Resolve-HostFile $hostPath)
}
switch ($Action) {
    'Install' {
        if (-not $ExtensionId) { $ExtensionId = Read-Host 'Chrome extension ID' }
        if ($ExtensionId -notmatch '^[a-p]{32}$') { throw 'Provide the extension ID shown by Chrome (32 letters a-p).' }
        $package = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'bundle-manifest.json') -Raw | ConvertFrom-Json
        if ($package.product -ne 'AIGCF.NativeService' -or $package.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid native service package.' }
        $source = Join-Path $PSScriptRoot 'payload'
        Assert-Payload $source $package.files
        $record = @{ version = $package.version; extensionId = $ExtensionId; files = $package.files }
        $versionRoot = Get-OwnedPath $InstallRoot ('versions/' + $package.version)
        if (Test-Path -LiteralPath $versionRoot) { Assert-Payload $versionRoot $package.files }
        else {
            foreach ($file in $package.files) {
                $target = Get-OwnedPath $versionRoot $file.path
                New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
                Copy-Item -LiteralPath (Get-OwnedPath $source $file.path) -Destination $target
            }
        }
        $previous = if ($state) { $state.current } else { $null }
        try { Set-Active $record } catch { if ($previous) { Set-Active $previous }; throw }
        $records = if ($state) { @($state.installed) + @($record) } else { @($record) }
        $next = @{ product = 'AIGCF.NativeService'; root = [IO.Path]::GetDirectoryName((Resolve-HostFile $hostPath)); current = $record; previous = $previous; installed = $records }
        [IO.File]::WriteAllText($statePath, ($next | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))
        Write-Output "Installed AIGCF $($record.version). Use Check local service in the Chrome extension."
    }
    'Verify' {
        if (-not $state) { throw 'No installation found.' }
        Assert-Payload (Get-OwnedPath $InstallRoot ('versions/' + $state.current.version)) $state.current.files
        if (-not (Test-Path $RegistryKey)) { throw 'Native host registration is missing.' }
        if ((Get-Item $RegistryKey).GetValue('') -ne $registeredPath) { throw 'Native host registration uses an unresolved path. Run -Action Repair.' }
        $manifest = Get-Content -LiteralPath $hostPath -Raw | ConvertFrom-Json
        $origin = 'chrome-extension://' + $state.current.extensionId + '/'
        if ($manifest.name -ne 'org.aigcf.bolo_pilot' -or $manifest.type -ne 'stdio' -or
            $manifest.path -ne (Resolve-HostFile $launcherPath) -or @($manifest.allowed_origins).Count -ne 1 -or
            $manifest.allowed_origins[0] -cne $origin) { throw 'Native host manifest does not match the installed extension ID. Run -Action Repair.' }
        if (-not (Test-Path -LiteralPath $launcherPath -PathType Leaf)) { throw 'Native host launcher is missing. Run -Action Repair.' }
        Write-Output "AIGCF $($state.current.version): files and registration verified."
    }
    'Repair' {
        if (-not $state) { throw 'No owned installation found.' }
        Set-Active $state.current
        $state.root = [IO.Path]::GetDirectoryName((Resolve-HostFile $hostPath))
        [IO.File]::WriteAllText($statePath, ($state | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))
        Write-Output "Repaired the native host manifest, launcher and registration for extension $($state.current.extensionId)."
    }
    'Rollback' {
        if (-not $state -or -not $state.previous) { throw 'No previous installation is available.' }
        Set-Active $state.previous
        $previous = $state.current
        $state.current = $state.previous
        $state.previous = $previous
        [IO.File]::WriteAllText($statePath, ($state | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))
        Write-Output "Restored AIGCF $($state.current.version)."
    }
    'Uninstall' {
        if (-not $state) { throw 'No owned installation found.' }
        if (Test-Path $RegistryKey) { Remove-Item -LiteralPath $RegistryKey }
        foreach ($record in $state.installed) {
            if ($record.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid installed version.' }
            $versionRoot = Get-OwnedPath $InstallRoot ('versions/' + $record.version)
            foreach ($file in $record.files) {
                $target = Get-OwnedPath $versionRoot $file.path
                if ((Test-Path -LiteralPath $target) -and (Get-PayloadHash $target) -eq $file.sha256) { Remove-Item -LiteralPath $target }
            }
        }
        foreach ($target in @($launcherPath, $hostPath, $statePath)) { if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target } }
        # Remove only empty directories that belonged to recorded package paths.
        foreach ($record in $state.installed) {
            $versionRoot = Get-OwnedPath $InstallRoot ('versions/' + $record.version)
            foreach ($file in $record.files) {
                $directory = Split-Path -Parent (Get-OwnedPath $versionRoot $file.path)
                while ($directory.Length -gt $InstallRoot.Length) {
                    if ((Test-Path -LiteralPath $directory) -and @(Get-ChildItem -LiteralPath $directory -Force).Count -eq 0) {
                        Remove-Item -LiteralPath $directory
                    }
                    $directory = Split-Path -Parent $directory
                }
            }
        }
        Write-Output 'Unregistered AIGCF and removed unchanged owned files. Additional or modified files were preserved.'
    }
}
