@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag a programme folder ^(for example TELECOMMUNICATION^) onto this file. You can drag several folders together.
  pause
  exit /b
)
node hub-programme.mjs %*
echo.
pause
