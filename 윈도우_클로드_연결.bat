@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 Claude API 키만 추가 · 차트 옆 Claude 대화창과 AI 분석에 쓰임
echo.
echo Claude 를 연결합니다. 키는 https://platform.claude.com 의 API Keys 에서 만들고, 이 PC에만 암호화해서 저장돼요.
echo Claude 앱 구독과 별개로 쓴 만큼 요금이 나갑니다.
echo.
%PY% -m pip install --user --upgrade anthropic
if errorlevel 1 (echo Claude 연결 프로그램을 설치하지 못했어요. 인터넷 연결을 확인하고 다시 실행하세요. & pause & exit /b 1)
%PY% nh_bridge.py --link-claude
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 차트 화면 오른쪽의 AI 대화 탭에서 바로 물어보세요.
timeout /t 8
exit /b 0
