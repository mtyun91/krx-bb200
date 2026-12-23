@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 다른 증권사를 조회용으로 추가 · 나무증권 주문과는 따로
echo.
echo 나무증권 말고 다른 증권사를 연결합니다. 본인 이름의 계좌만 됩니다. 키는 이 PC에만 암호화해서 저장돼요.
echo  1. 토스증권 PC 화면에 로그인하고 설정 - Open API 에서 client_id 와 client_secret 을 만듭니다.
echo  2. 같은 화면 아래 허용 IP 관리에 이 PC의 인터넷 주소를 등록합니다.
echo  3. 아래에서 증권사를 고르고 두 값을 차례로 붙여 넣습니다.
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
