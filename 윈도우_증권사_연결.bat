@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 조회만 하는 계좌를 추가 · 나무증권 주문과는 따로
echo.
echo 조회만 하는 계좌를 연결합니다. 대표 본인의 다른 증권사 계좌나 고객 계좌를 하나씩 넣습니다.
echo 키는 이 창에서만 받고 이 PC에만 암호화해서 저장돼요. 이 연결로는 주문하지 않아요.
echo  1. 증권사 번호를 고릅니다.
echo  2. 계좌 주인 이름을 적습니다. 본인이면 그냥 Enter.
echo  3. 증권사에서 만든 키 두 개를 차례로 붙여 넣습니다.
echo.
%PY% nh_bridge.py --link-broker
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 운용부의 계좌 관리에서 잔고가 보입니다.
timeout /t 8
exit /b 0
