@echo off
setlocal
call "%~dp0current\Start-Mod.cmd"
exit /b %errorlevel%
