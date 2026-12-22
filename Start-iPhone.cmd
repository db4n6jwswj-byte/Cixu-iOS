@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
if errorlevel 1 exit /b 1
if not exist "node_modules\@expo\ui\package.json" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
node.exe "%CD%\start-iphone.cjs"
if errorlevel 1 goto failed
exit /b 0
:failed
echo Could not start the iPhone preview. Check Node.js and the local network.
pause
exit /b 1
