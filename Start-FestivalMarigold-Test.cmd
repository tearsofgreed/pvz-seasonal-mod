@echo off
setlocal
call "%~dp0current\Start-FestivalMarigold-Test.cmd" %*
exit /b %ERRORLEVEL%
