@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
rem 뒤에서 돌던 중계기와 화면 서버를 끔
cd /d "%~dp0"
set "DONE="
if exist "logs\bridge.pid" (
  set /p BPID=<"logs\bridge.pid"
  taskkill /PID !BPID! /T /F >nul 2>nul && set "DONE=1"
  del "logs\bridge.pid" >nul 2>nul
)
rem 번호 파일이 없거나 틀려도 남은 실행기·화면 서버를 명령줄로 찾아서 끔 (실행기가 남아 있으면 중계기를 다시 띄우기 때문)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -like 'python*' -and ($_.CommandLine -match 'nh_bridge' -or $_.CommandLine -match 'http.server 8792' -or $_.CommandLine -match 'page_server.py') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>nul
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:"127.0.0.1:8766 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul && set "DONE=1"
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:"127.0.0.1:8792 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul
if defined DONE (echo 중계기와 화면 서버를 껐어요.) else (echo 켜져 있는 중계기가 없어요. 화면 서버는 껐어요.)
timeout /t 4
