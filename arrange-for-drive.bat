@echo off
cd /d "%~dp0"
if "%~1"=="" (
  echo Drag ONE programme folder ^(or your whole CoE RESOURCES folder^) onto this file.
  pause
  exit /b
)
echo Checking: %~1
node hub-arrange.mjs "%~1" --for-drive --out "%USERPROFILE%\UPLOAD-DRIVE"
echo.
set /p GO=Type YES and press Enter to copy into UPLOAD-DRIVE, or just press Enter to stop: 
if /i "%GO%"=="YES" node hub-arrange.mjs "%~1" --for-drive --out "%USERPROFILE%\UPLOAD-DRIVE" --go
echo.
pause
