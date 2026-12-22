@echo off
chcp 65001 >nul
setlocal
rem ZIP으로 받은 이 폴더를 GitHub 저장소(main)에 연결 — 처음 한 번
rem 연결한 뒤에는 켤 때와 화면의 업데이트 버튼을 누를 때 최신 코드를 받음 (이 PC에서 고친 파일이 있으면 받지 않음)
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 (
  echo git 이 없어요. PowerShell 에서: winget install --id Git.Git -e
  echo 설치 후 이 파일을 다시 더블클릭하세요.
  pause
  exit /b 1
)
if exist ".git" (
  echo 이미 GitHub 에 연결된 폴더예요. 최신 코드를 받을게요.
  goto pull
)
echo GitHub 에 연결합니다. 처음에는 GitHub 로그인 창이 뜰 수 있어요.
git init -q -b main
git remote add origin https://github.com/mtyun91/krx-bb200.git
git fetch -q origin main
if errorlevel 1 (
  echo.
  echo GitHub 에서 받지 못했어요. 로그인 창에서 mtyun91 계정으로 로그인했는지 확인하고 다시 실행하세요.
  rmdir /s /q ".git"
  pause
  exit /b 1
)
git reset -q origin/main
rem ZIP 파일과 다른 부분은 지우지 않고 보관함(stash)에 넣어 둠 — 필요하면 git stash list 로 꺼낼 수 있음
git -c user.name=partisan -c user.email=partisan@localhost stash push -q -m "ZIP 폴더와 다른 부분 보관" >nul 2>nul
git branch -q -u origin/main
where py >nul 2>nul && (py -3 tools\install_hooks.py >nul) || (python tools\install_hooks.py >nul 2>nul)
echo.
echo 연결했어요. 이 폴더가 GitHub main 과 같은 상태가 됐어요.
goto done

:pull
git status --porcelain --untracked-files=no | findstr . >nul
if not errorlevel 1 (
  echo 이 PC에서 고친 뒤 올리지 않은 파일이 있어서 받지 않았어요. Claude 에게 "커밋하고 푸시해줘" 라고 해 주세요.
  git status --short --untracked-files=no
  pause
  exit /b 1
)
git pull --ff-only -q
if errorlevel 1 (echo 최신 코드를 받지 못했어요. 이 창 내용을 Claude 에게 보여 주세요. & pause & exit /b 1)
echo 최신 상태예요.

:done
echo 중계기 코드가 바뀌었다면 윈도우_중계기_끄기.bat 후 다시 켜고, 화면은 Ctrl+Shift+R 로 새로고침하세요.
pause
exit /b 0
