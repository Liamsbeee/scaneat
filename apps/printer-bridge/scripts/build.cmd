@echo off
REM Build the printer bridge .exe and Windows installer.
REM Requires: Node 18+, npm, Inno Setup (ISCC on PATH).

setlocal
cd /d "%~dp0\.."

echo === Installing deps ===
call npm ci

echo === Bundling ===
call npm run build
if errorlevel 1 exit /b 1

echo === Packaging exe ===
call npm run package
if errorlevel 1 exit /b 1

echo === Building installer ===
where ISCC >nul 2>nul
if errorlevel 1 (
  echo Inno Setup not found on PATH. Skipping installer step.
  exit /b 0
)
ISCC build\installer.iss
if errorlevel 1 exit /b 1

echo === Done ===
echo Installer at: build\Output\scaneat-printer-bridge-setup.exe
endlocal
