@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag your UPLOAD folder onto this file.
  pause
  exit /b
)
echo Checking: %~1
node hub-ingest.mjs "%~1"
echo.
set /p GO=Type YES and press Enter to upload now, or just press Enter to stop: 
if /i "%GO%"=="YES" node hub-ingest.mjs "%~1" --go
echo.
echo Finished. Read the lines above, then press a key.
pause
