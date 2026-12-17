@echo off
chcp 65001 >nul
rem GitHub에서 최신 코드를 받음 (맥북에서 작업·푸시한 것을 윈도우로 가져오기)
rem 이 PC에서 고치고 아직 커밋하지 않은 파일이 있으면 받지 않고 멈춤
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 (
  echo git 이 없어요. PowerShell 에서: winget install --id Git.Git -e
  pause
  exit /b 1
)
if not exist ".git" (
  echo 이 폴더는 git 으로 받은 폴더가 아니에요. 윈도우_PC_안내.md 2번대로 다시 받으세요.
  pause
  exit /b 1
)
git status --porcelain --untracked-files=no | findstr . >nul
if not errorlevel 1 (
  echo 이 PC에서 고친 뒤 커밋하지 않은 파일이 있어요. 먼저 커밋하거나 Claude에게 정리를 부탁하세요.
  git status --short --untracked-files=no
  pause
  exit /b 1
)
git pull --ff-only
if errorlevel 1 (
  echo.
  echo 자동으로 합치지 못했어요. 맥과 윈도우에서 같은 시기에 고친 것 같아요. Claude에게 이 창의 내용을 보여 주세요.
  pause
  exit /b 1
)
if exist "tools\hooks\pre-commit" if not exist ".git\hooks\pre-commit" python tools\install_hooks.py
echo.
echo 최신으로 받았어요. 중계기 코드가 바뀌었다면 윈도우_중계기_끄기.bat 후 윈도우_뒤에서_켜기.bat 로 다시 켜세요.
echo 화면은 브라우저에서 Ctrl+Shift+R 로 새로고침하세요.
timeout /t 8
exit /b 0
