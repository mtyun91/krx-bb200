@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 윈도우 로그인 때 자동으로 켜지던 것을 끔 (저장된 키는 그대로, 지우려면 윈도우_저장된_키_지우기.bat)
%PY% nh_bridge.py --remove-autostart
timeout /t 5
exit /b 0
