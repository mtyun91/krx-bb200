@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 이 PC에 저장한 앱키·시크릿·계좌를 지우고 자동 켜기도 끔. 돌고 있는 중계기는 윈도우_중계기_끄기.bat 로 끔
%PY% nh_bridge.py --forget
pause
exit /b 0
