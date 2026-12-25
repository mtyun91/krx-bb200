"""Generate a source map for the modular workspace and preserved bridge."""
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
def main():
    sections = ['# 코드 지도 (자동 생성)', '', '생성: `python tools/make_handoff.py`. 현재 UI와 보존된 이전 UI를 구분한다.', '']
    for name in ['partisan_investment.html', 'app/days.js', 'app/rule.js', 'app/engine.js', 'app/app.js', 'app/chart.js', 'app/core.js', 'app/corechart.js', 'app/start.js', 'app/ready.js', 'app/world.js', 'app/ticker.js', 'app/together.js', 'app/region.js', 'app/onair.js', 'app/english.js', 'app/minibook.js', 'app/entry.js', 'app/verdict.js', 'app/past.js', 'app/shadow.js', 'app/decide.js', 'app/intraday.js', 'app/buycard.js', 'app/worker.js', 'app/screener.js', 'app/livescan.js', 'app/staff.js', 'app/art.js', 'app/plan.js', 'app/life.js', 'app/furniture.js', 'app/house.js', 'app/housedit.js', 'app/studio.js', 'app/hq/world.js', 'app/hq/items.js', 'app/hq/modular.js', 'app/hq/build.js', 'app/hq/shape.js', 'app/hq/body.js', 'app/hq/closet.js', 'app/hq/people.js', 'app/hq/poise.js', 'app/hq/hold.js', 'app/hq/phone.js', 'app/bond.js', 'app/hq/talks.js', 'app/hq/mind.js', 'app/hq/touch.js', 'app/hq/sit.js', 'app/hq/chairs.js', 'app/hq/desk.js', 'app/hq/use.js', 'app/hq/office.js', 'app/hq/skin.js', 'app/hq/ui.js', 'app/hq/photo.js', 'app/hq/bring.js', 'app/hq/sky.js', 'app/hq/link.js', 'app/hq/dog.js', 'app/hq/life.js', 'app/hq/home.js', 'app/hq/season.js', 'app/hq/sound.js', 'app/hq/spots.js', 'app/hq/main.js', 'app/music.js', 'app/office.js', 'app/faces.js', 'app/looks.js', 'app/hq.js', 'app/facade.js', 'app/persona.js', 'app/kpi.js', 'app/audit.js', 'app/compare.js', 'app/study.js', 'app/studyworker.js', 'app/cost.js', 'app/trend.js', 'app/boss.js', 'app/works.js', 'app/similar.js', 'app/power.js', 'app/depts.js', 'app/hall.js', 'app/clients.js', 'app/accounts.js', 'app/patrol.js', 'app/briefing.js', 'app/topics.js', 'app/duo.js', 'app/me.js', 'app/shift.js', 'app/puppy.js','app/visual.js', 'app/evidence.js', 'app/stafftalk.js', 'app/sync.js', 'app/texts.js', 'app/terminal.js', 'app/desk.js', 'app/cases.js', 'app/style.css', 'nh_bridge_core.py']:
        lines = (ROOT / name).read_text(encoding='utf-8').splitlines()
        sections += [f'## {name}', '', f'{len(lines):,}줄', '']
        for number, line in enumerate(lines, 1):
            match = re.search(r'\b(?:async\s+)?function\s+(\w+)\s*\(|^\s*(?:def|class)\s+(\w+)', line)
            if match:
                sections.append(f'- `{match.group(1) or match.group(2)}`: {number}')
        sections.append('')
    sections += ['## 이전 버전', '', '`partisan_legacy.html` 및 `docs/LEGACY_GUIDE.md`는 이전 구현이다. 이전 성과를 새 전략 성과로 해석하지 않는다.', '']
    source_map = '\n'.join(sections)
    (DOCS / 'CODE_MAP.md').write_text(source_map, encoding='utf-8')
    parts = [(ROOT / 'GEMINI.md').read_text(encoding='utf-8'), (DOCS / 'HTS.md').read_text(encoding='utf-8'), source_map]
    (DOCS / 'HANDOFF_BUNDLE.md').write_text('\n\n---\n\n'.join(parts), encoding='utf-8')
    print('Updated CODE_MAP.md and HANDOFF_BUNDLE.md')
if __name__ == '__main__':
    main()
