@echo off
chcp 65001 >nul
title 运维题库
cd /d "%~dp0"

if not exist "server.js" (
  echo.
  echo   没找到 server.js —— 这个 cmd 必须和 server.js 放在同一个文件夹里。
  echo.
  pause
  exit /b 1
)

set "NODE_EXE=node"
where node >nul 2>nul
if not errorlevel 1 goto :havenode
set "NODE_EXE=C:\Users\anna\.dsh-beta\dsh-runtimes\dsh-plugin-desktop-beta-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE_EXE%" (
  echo.
  echo   没找到 node.exe。装一个 Node.js，或者把本文件里的 NODE_EXE 改成你机器上的 node 路径。
  echo.
  pause
  exit /b 1
)
:havenode

echo.
echo   正在启动题库服务...
echo   --------------------------------
echo   浏览器打开：http://localhost:8765
echo   关掉这个窗口 = 停止服务（或者按 Ctrl+C）。
echo.

start /b "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:8765"

"%NODE_EXE%" server.js

echo.
echo   服务已停止。按任意键关闭窗口。
pause >nul
