@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag a course folder onto this file. You can drag several course folders together.
  pause
  exit /b
)
node hub-course.mjs %*
echo.
pause
