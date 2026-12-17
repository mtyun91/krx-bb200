# 윈도우 PC에서 이어서 작업하기

목표: 집 윈도우 PC를 계속 켜 두고 화면 서버·중계기를 돌린다. 폰·맥북에서는 웹으로 그 PC에 접속해 보고 주문한다. 개발(차트 등)은 윈도우 PC든 맥북이든 Claude Code로 이어서 하고, 두 컴퓨터는 GitHub로 맞춘다.

---

## 1. 처음 한 번 — 프로그램 설치

PowerShell을 열고(시작 → "PowerShell") 한 줄씩 실행한다.

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id Python.Python.3.12 -e
```

```powershell
winget install --id GitHub.cli -e
```

브라우저 테스트(`npm run test:ui` 등)까지 돌릴 때만:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

설치가 끝나면 PowerShell을 **닫았다가 새로 연다** (PATH 반영).

## 2. 처음 한 번 — 저장소 받기

ZIP 대신 git으로 받아야 맥북과 오가며 이어서 작업할 수 있다.

```powershell
gh auth login
```

```powershell
gh repo clone mtyun91/krx-bb200 $HOME\partisan
```

```powershell
cd $HOME\partisan; python tools\install_hooks.py
```

마지막 줄은 커밋할 때 화면 버전을 자동으로 올리는 훅이다 (규칙 9).

예전에 ZIP으로 받아 쓰던 폴더가 있으면 지우지 말고 그대로 둔다. 그 폴더의 `krx_state.json`(예전 화면의 모의 계좌·설정)이 필요하면 새 폴더로 복사한다. 키는 들어 있지 않다.

## 3. Claude로 개발 이어가기

1. Claude 데스크톱 앱(또는 Claude Code)을 설치하고 로그인한다.
2. Claude Code에서 폴더 `C:\Users\<사용자>\partisan` 을 연다.
3. Claude는 `AGENTS.md` → `GEMINI.md`의 규칙을 읽고 이어서 작업한다. 지도는 `docs/CODE_MAP.md`.

작업을 시작하기 전과 끝낸 뒤:

- 시작 전: `윈도우_최신으로.bat` 더블클릭 (GitHub에서 최신 코드 받기)
- 끝난 뒤: Claude에게 "커밋하고 푸시해줘" — 그래야 맥북에서도 받을 수 있다.
- 맥북에서 작업했다면 맥에서 푸시한 뒤 윈도우에서 `윈도우_최신으로.bat` 를 누른다. **한 번에 한 컴퓨터에서만 고치면** 충돌이 생기지 않는다.

켜져 있는 중계기(8766)는 Claude가 끄거나 재시작하지 않는다. 코드를 고친 뒤 새 중계기 코드를 쓰려면 사용자가 직접 `윈도우_중계기_끄기.bat` → `윈도우_뒤에서_켜기.bat` 순서로 다시 켠다. 화면(html·js) 수정은 브라우저 새로고침(Ctrl+Shift+R)만 하면 된다.

## 4. 매일 — PC에서 켜 두기

1. `윈도우_뒤에서_켜기.bat` 더블클릭.
2. 앱키 → 시크릿 → (주문까지 쓰면) 계좌·한도를 창에 직접 입력. 글자가 안 보여도 정상.
3. "중계기를 뒤에서 켰어요"가 나오면 검은 창을 닫아도 계속 돈다.
4. 끄기: `윈도우_중계기_끄기.bat`.

PC를 켜 두기 위한 설정:

- 설정 → 시스템 → 전원 → 화면과 절전 → **"절전 모드로 전환: 안 함"**.
- 설정 → Windows 업데이트 → 고급 옵션 → **사용 시간**을 장 시간(08:00~18:00)이 들어가게 지정. 업데이트로 재시작되면 키를 다시 넣어야 한다 (키는 어디에도 저장하지 않음).
- 기록은 `logs\bridge.log` (토큰은 끝 4자리만).

PC에서 바로 볼 때는 `http://127.0.0.1:8792/partisan_investment.html` → 오른쪽 위 **연결** → 주소 `http://127.0.0.1:8766` → 토큰 붙여넣기. 토큰 복사:

```powershell
Get-Content $HOME\.nh_bridge_token | Set-Clipboard
```

## 5. 폰·맥북에서 접속 — Tailscale (처음 한 번)

중계기와 화면 서버는 보안상 PC 안(127.0.0.1)에서만 받는다. Tailscale은 **같은 계정에 로그인한 내 기기끼리만** 통하는 길을 만들어 준다. 인터넷에 공개되지 않고, 중계기는 토큰도 따로 확인한다. 공유기 포트 열기는 하지 않는다.

1. 윈도우 PC·맥북·폰에 Tailscale 설치 (https://tailscale.com/download, 폰은 앱스토어), 모두 **같은 계정**으로 로그인.
2. https://login.tailscale.com/admin/dns 에서 **MagicDNS** 와 **HTTPS Certificates** 켜기.
3. 윈도우 PC의 PowerShell에서 (처음엔 허락 링크가 나올 수 있음):
   ```powershell
   tailscale serve --bg --https=443 http://127.0.0.1:8792
   ```
   ```powershell
   tailscale serve --bg --https=8443 http://127.0.0.1:8766
   ```
4. 주소 확인 — `https://PC이름.tailXXXX.ts.net` 형태:
   ```powershell
   tailscale serve status
   ```
   이 설정은 PC를 재시작해도 유지된다.

### 폰·맥북에서 열기

1. 그 기기에서 Tailscale이 켜져 있는지 확인.
2. 브라우저로 `https://PC이름.tailXXXX.ts.net/partisan_investment.html` 열기. 폰은 "홈 화면에 추가"해 두면 앱처럼 쓸 수 있다.
3. 오른쪽 위 **연결** → 주소 `https://PC이름.tailXXXX.ts.net:8443` → 토큰 붙여넣기 → 연결.
   - 토큰은 PC에서 위 명령으로 복사해 메모 앱 등으로 옮겨 둔다. 화면 메모리에만 보관하므로 새로고침하면 다시 넣는다.

알아 둘 것:

- 관심종목·모의 장부·구간 기록은 **브라우저마다 따로** 저장된다 (폰 브라우저 ≠ PC 브라우저). 검증 · 기록 메뉴의 내보내기/가져오기로 옮긴다. 실제 잔고·주문은 어느 기기에서 봐도 같은 계좌를 조회한다.
- 실제 주문은 어느 기기에서든 주문 · 잔고 화면의 확인·허용 단계를 똑같이 거친다. 실계좌 무인 자동 주문은 아직 연결되지 않았다.
- PC가 꺼지거나 잠들거나 인터넷이 끊기면 밖에서 접속되지 않는다.

## 6. 맥북에서 개발할 때

맥북에서도 같은 방식으로 받는다: `gh repo clone mtyun91/krx-bb200 ~/partisan` → 작업 전 `git pull --ff-only`, 작업 후 커밋·푸시. 맥북에서 시험할 때는 맥에서 별도로 `맥에서_실행.command --demo`(가짜 시세)를 켜거나, 위 5번처럼 PC의 중계기에 접속한다.
