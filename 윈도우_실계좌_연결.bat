@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 나무증권 실계좌(01·02)만 연결 · 잔고·보유 종목·주문이 화면에 연동됨
rem 주문은 켤 때마다 '정지' 상태로 시작하고, 화면에서 매번 확인해야 나감
echo.
echo 나무증권 실계좌를 연결합니다. 계좌번호는 이 PC에만 암호화해서 저장돼요.
echo.
%PY% nh_bridge.py --link-account
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 화면의 주문 · 잔고에서 보유 종목이 보이는지 확인하세요.
timeout /t 8
exit /b 0
