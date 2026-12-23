@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 키는 그대로 두고 휴대폰 알림만 추가 · 회의가 끝나면 Claude 앱이 알리고, 누르면 비서실장과 대화가 열림
echo.
echo 휴대폰 알림을 연결합니다. 토큰은 이 PC에만 암호화해서 저장돼요.
echo  1. 곧 열리는 Claude 화면에서 "파르티잔 회의 알림"을 누르고 Edit 를 엽니다.
echo  2. Connectors 에 Notion 을 추가하고 저장합니다.
echo  3. Trigger 줄의 + 에서 API 를 고르고 Generate token 을 누릅니다.
echo  4. Fire URL 과 Token 을 차례로 아래에 붙여 넣습니다.
echo.
start "" "https://claude.ai/code/routines"
%PY% nh_bridge.py --link-phone
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 사옥의 비서실장 칸에 휴대폰 알림 상태가 보입니다.
timeout /t 8
exit /b 0
