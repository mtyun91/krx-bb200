@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY set "PY=python"
%PY% -c "import sys" >nul 2>nul
if errorlevel 1 (echo 파이썬을 찾지 못했어요. https://www.python.org 에서 설치하고 "Add python.exe to PATH" 를 체크하세요. & pause & exit /b 1)
rem 저장된 앱키는 그대로 두고 Gemini API 키만 추가 · 차트 옆 AI 대화(글·음성)와 AI 분석에 쓰임
echo.
echo Gemini 를 연결합니다. 키는 https://aistudio.google.com/apikey 에서 만들고, 이 PC에만 암호화해서 저장돼요.
echo 결제를 연결하지 않은 프로젝트의 키는 무료 한도 안에서만 돌아갑니다.
echo 무료로 쓰면 보낸 내용이 구글 서비스 개선에 쓰일 수 있어요. 보유 종목과 잔고를 빼고 보내려면 대화창 설정에서 끄세요.
echo.
%PY% nh_bridge.py --link-gemini
if errorlevel 1 (pause & exit /b 1)
echo.
echo 중계기를 다시 켭니다.
call "%~dp0윈도우_중계기_끄기.bat"
%PY% nh_bridge.py --auto --background --serve
if errorlevel 1 (pause & exit /b 1)
start "" "http://127.0.0.1:8792/partisan_investment.html?open=%RANDOM%"
echo 차트 화면의 음성 대화 버튼을 누르고 말해 보세요.
timeout /t 8
exit /b 0
