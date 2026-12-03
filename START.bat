@echo off
title THENI UZHAVU - AI Smart Agriculture
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing required packages...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check your internet connection.
    pause
    exit /b 1
  )
)

if not exist ".env" (
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo Created .env from .env.example. Add GEMINI_API_KEY in .env to enable online AI Vision and Chat.
  )
)

if not defined PORT (
  for /f "tokens=1,2 delims==" %%A in ('findstr /B "PORT=" .env 2^>nul') do set "PORT=%%B"
)
if not defined PORT set "PORT=3000"
for /f "usebackq" %%P in (`node -e "const net=require(process.argv[1]);let port=Number(process.env.PORT)||3000;function check(){if(port>65535){process.exitCode=1;return;}const probe=net.createServer();probe.once('error',error=>{if(error.code==='EADDRINUSE'){port++;check();return;}console.error(error.message);process.exitCode=1;});probe.listen(port,()=>probe.close(()=>console.log(port)));}check()" net`) do set "PORT=%%P"

echo.
echo Starting THENI UZHAVU - AI Smart Agriculture on http://localhost:%PORT% ...
start "" "http://localhost:%PORT%"
node server.js
pause
