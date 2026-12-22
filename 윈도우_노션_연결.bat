@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 노션 연결 키만 추가 · 직원 회의가 노션 '파르티잔 회의록'에 자동으로 쌓임
echo.
echo 노션을 연결합니다. 키는 이 PC에만 암호화해서 저장돼요.
echo  1. https://www.notion.so/profile/integrations 에서 새 연결을 만들고 키를 복사합니다.
echo  2. 노션의 '파르티잔 회의록' 페이지 오른쪽 위 ··· 메뉴의 '연결'에서 방금 만든 이름을 추가합니다.
echo  3. 아래에 키를 붙여 넣습니다.
echo.
%PY% nh_bridge.py --link-notion
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 직원 메뉴의 상시 근무 옆에 노션 상태가 보입니다.
timeout /t 8
exit /b 0
