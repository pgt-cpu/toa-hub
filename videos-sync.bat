@echo off
cd /d "%~dp0"
node hub-videos-sync.mjs
echo.
set /p GO=Type YES and press Enter to put these videos on the website, or just press Enter to stop: 
if /i "%GO%"=="YES" node hub-videos-sync.mjs --go
echo.
pause
