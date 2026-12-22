@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 키를 이 PC에 암호화 저장하고, 윈도우에 로그인하면 중계기·화면 서버가 창 없이 자동으로 켜지게 함 (처음 한 번)
rem 끄기: 윈도우_자동시작_끄기.bat · 저장된 키 지우기: 윈도우_저장된_키_지우기.bat
echo.
echo 앱키·시크릿과 (원하면) 주문 계좌를 한 번만 넣으면, 다음부터는 PC를 켜기만 하면 돼요.
echo 키는 이 윈도우 사용자 계정에서만 풀리게 암호화해서 저장해요.
echo.
%PY% nh_bridge.py --setup-autostart
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo.
echo 화면에서 연결할 때 "이 기기에서 주소와 토큰 기억"을 켜 두면 다음부터 자동으로 연결돼요.
pause
exit /b 0
