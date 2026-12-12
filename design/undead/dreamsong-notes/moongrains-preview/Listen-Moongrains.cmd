@echo off
setlocal
"%SystemRoot%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Listen-Moongrains.ps1"
if errorlevel 1 pause
