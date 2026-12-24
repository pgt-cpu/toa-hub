@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag your resources folder ^(for example CoE RESOURCES^) onto this file.
  pause
  exit /b
)
echo Checking: %~1
node hub-arrange.mjs "%~1"
echo.
set /p GO=Type YES and press Enter to copy everything into your UPLOAD folder, or just press Enter to stop: 
if /i "%GO%"=="YES" node hub-arrange.mjs "%~1" --go
echo.
echo Finished. Read the lines above, then press a key.
pause
