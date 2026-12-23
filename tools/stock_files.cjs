/* 연구용 일봉 폴더에서 회사 주식만 고름. ETF·ETN·스팩·선박투자회사는 움직임이 달라 결과를 흐림(2026-12-24, 단기채권 ETF 한 종목이 각도 결과를 뒤집은 일로 넣음) */
const fs=require('fs'),path=require('path');
const FUND=/^(KODEX|TIGER|ACE|KBSTAR|RISE|ARIRANG|PLUS|SOL|HANARO|KOSEF|KIWOOM|TIMEFOLIO|TIME|KoAct|WON|히어로즈|마이티|파워|FOCUS|BNK|UNICORN|TREX|1Q|HK|DAISHIN343|VITA|아이엠에셋|TRUSTON) |ETN|ETF|스팩|채권|국채|인버스|레버리지|선물|동북아\d+호|아시아\d+호|바다로|하이골드|케이알제\d호/;
module.exports=dir=>fs.readdirSync(dir).filter(f=>/^\d{6}\.json$/.test(f)&&!FUND.test(JSON.parse(fs.readFileSync(path.join(dir,f))).n||'')).sort();
