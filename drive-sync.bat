@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag your drive-links.csv file(s) onto this file. You can drag several at once.
  pause
  exit /b
)
node hub-drive-sync.mjs %*
echo.
set /p GO=Type YES and press Enter to add these links to the website, or just press Enter to stop: 
if /i "%GO%"=="YES" node hub-drive-sync.mjs %* --go
echo.
pause
