(function () {
  const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const STEMS_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const BRANCHES_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  const ZODIAC = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  const STEM_EL = ["목", "목", "화", "화", "토", "토", "금", "금", "수", "수"];
  const BRANCH_EL = ["수", "토", "목", "목", "토", "화", "화", "토", "금", "금", "토", "수"];
  const STEM_COLOR = ["푸른", "푸른", "붉은", "붉은", "황금", "황금", "흰", "흰", "검은", "검은"];

  const TIME_SLOTS = [
    { id: -1, label: "시간 모름", short: "모름", branch: -1 },
    { id: 0, label: "朝子 (00:00~01:30)", short: "朝子시", branch: 0 },
    { id: 1, label: "丑 (01:31~03:30)", short: "丑시", branch: 1 },
    { id: 2, label: "寅 (03:31~05:30)", short: "寅시", branch: 2 },
    { id: 3, label: "卯 (05:31~07:30)", short: "卯시", branch: 3 },
    { id: 4, label: "辰 (07:31~09:30)", short: "辰시", branch: 4 },
    { id: 5, label: "巳 (09:31~11:30)", short: "巳시", branch: 5 },
    { id: 6, label: "午 (11:31~13:30)", short: "午시", branch: 6 },
    { id: 7, label: "未 (13:31~15:30)", short: "未시", branch: 7 },
    { id: 8, label: "申 (15:31~17:30)", short: "申시", branch: 8 },
    { id: 9, label: "酉 (17:31~19:30)", short: "酉시", branch: 9 },
    { id: 10, label: "戌 (19:31~21:30)", short: "戌시", branch: 10 },
    { id: 11, label: "亥 (21:31~23:30)", short: "亥시", branch: 11 },
    { id: 12, label: "夜子 (23:31~24:00)", short: "夜子시", branch: 0 }
  ];

  // 선천수 / 중천수 (한국민족문화대백과사전 / 전통 작괘법)
  const STEM_SEON = [9, 8, 7, 6, 5, 9, 8, 7, 6, 5]; // 甲己9 乙庚8 丙辛7 丁壬6 戊癸5
  const BRANCH_SEON = [9, 8, 7, 6, 5, 4, 9, 8, 7, 6, 5, 4]; // 子午9 丑未8 寅申7 卯酉6 辰戌5 巳亥4
  const STEM_JUNG = [11, 10, 9, 8, 7, 11, 10, 9, 8, 7];
  const BRANCH_JUNG = [9, 11, 8, 8, 11, 7, 7, 11, 10, 10, 11, 9];

  const BASE_UTC = Date.UTC(1930, 0, 1);
  const DAY_MS = 86400000;

  function toDays(y, m, d) {
    return Math.round((Date.UTC(y, m - 1, d) - BASE_UTC) / DAY_MS);
  }

  function fromDays(days) {
    const dt = new Date(BASE_UTC + days * DAY_MS);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function getYearInfo(ly) {
    const LD = window.LUNAR_DATA;
    const idx = ly - LD.startYear;
    if (idx < 0 || idx >= LD.years.length) return null;
    const [offset, leapMonth, bits] = LD.years[idx];
    const count = leapMonth > 0 ? 13 : 12;
    const months = [];
    let curOffset = offset;
    for (let seq = 0; seq < count; seq++) {
      let monthNum, isLeap;
      if (leapMonth === 0) {
        monthNum = seq + 1;
        isLeap = false;
      } else {
        if (seq < leapMonth) { monthNum = seq + 1; isLeap = false; }
        else if (seq === leapMonth) { monthNum = leapMonth; isLeap = true; }
        else { monthNum = seq; isLeap = false; }
      }
      const days = ((bits >> seq) & 1) ? 30 : 29;
      months.push({ m: monthNum, isLeap, days, offset: curOffset });
      curOffset += days;
    }
    return { ly, offset, leapMonth, months, totalDays: curOffset - offset };
  }

  function solarToLunar(sy, sm, sd) {
    const days = toDays(sy, sm, sd);
    const LD = window.LUNAR_DATA;
    let ly = Math.max(LD.startYear, Math.min(LD.endYear, sy));
    while (ly > LD.startYear && getYearInfo(ly).offset > days) ly--;
    while (ly < LD.endYear) {
      const next = getYearInfo(ly + 1);
      if (next && next.offset <= days) ly++;
      else break;
    }
    const info = getYearInfo(ly);
    for (const mo of info.months) {
      if (days >= mo.offset && days < mo.offset + mo.days) {
        return { ly, lm: mo.m, ld: days - mo.offset + 1, isLeap: mo.isLeap, monthDays: mo.days };
      }
    }
    return { ly, lm: 1, ld: 1, isLeap: false, monthDays: 29 };
  }

  function lunarToSolar(ly, lm, ld, isLeap) {
    const info = getYearInfo(ly);
    if (!info) return null;
    let found = info.months.find(mo => mo.m === lm && mo.isLeap === !!isLeap);
    if (!found) found = info.months.find(mo => mo.m === lm && !mo.isLeap) || info.months[0];
    const clampedDay = Math.min(ld, found.days);
    const s = fromDays(found.offset + clampedDay - 1);
    return { sy: s.y, sm: s.m, sd: s.d, clamped: ld > found.days, monthDays: found.days };
  }

  // Approximate Solar Terms (절입일) month boundaries for 사주 월주
  const JEOL_DAYS = [
    [1, 6, 1],   // 소한 -> 축월(1)
    [2, 4, 2],   // 입춘 -> 인월(2)
    [3, 6, 3],   // 경칩 -> 묘월(3)
    [4, 5, 4],   // 청명 -> 진월(4)
    [5, 6, 5],   // 입하 -> 사월(5)
    [6, 6, 6],   // 망종 -> 오월(6)
    [7, 7, 7],   // 소서 -> 미월(7)
    [8, 8, 8],   // 입추 -> 신월(8)
    [9, 8, 9],   // 백로 -> 유월(9)
    [10, 8, 10], // 한로 -> 술월(10)
    [11, 7, 11], // 입동 -> 해월(11)
    [12, 7, 0]   // 대설 -> 자월(0)
  ];

  function getTenGod(dayStem, otherStem) {
    const dEl = Math.floor(dayStem / 2);
    const oEl = Math.floor(otherStem / 2);
    const samePol = (dayStem % 2) === (otherStem % 2);
    const diff = (oEl - dEl + 5) % 5;
    if (diff === 0) return samePol ? "비견" : "겁재";
    if (diff === 1) return samePol ? "식신" : "상관";
    if (diff === 2) return samePol ? "편재" : "정재";
    if (diff === 3) return samePol ? "편관" : "정관";
    return samePol ? "편인" : "정인";
  }

  function dayStemBranch(sy, sm, sd) {
    const days = toDays(sy, sm, sd);
    // 1930-01-01 = 辛亥 (stem 7, branch 11)
    const s = ((7 + days) % 10 + 10) % 10;
    const b = ((11 + days) % 12 + 12) % 12;
    return { s, b };
  }

  function calcSaju(sy, sm, sd, timeSlotId) {
    // 입춘(2월 4일) 기준 연주
    const sajuYear = (sm < 2 || (sm === 2 && sd < 4)) ? sy - 1 : sy;
    const yStem = ((sajuYear - 4) % 10 + 10) % 10;
    const yBranch = ((sajuYear - 4) % 12 + 12) % 12;

    // 절기 기준 월지
    let mBranch = 0; // 자월
    if (sm === 1) mBranch = sd >= 6 ? 1 : 0;
    else {
      for (const [jm, jd, mb] of JEOL_DAYS) {
        if (sm === jm) {
          if (sd >= jd) mBranch = mb;
          else mBranch = (mb + 11) % 12;
          break;
        }
      }
    }
    // 오호둔법: 인월(branch 2) 시작 천간 = (yStem % 5) * 2 + 2
    const inStem = ((yStem % 5) * 2 + 2) % 10;
    const mOffset = (mBranch - 2 + 12) % 12;
    const mStem = (inStem + mOffset) % 10;

    // 일주
    const day = dayStemBranch(sy, sm, sd);
    const dStem = day.s;
    const dBranch = day.b;

    // 시주
    const slot = TIME_SLOTS.find(t => t.id === timeSlotId) || TIME_SLOTS[0];
    let tStem = -1, tBranch = -1;
    if (slot.branch >= 0) {
      tBranch = slot.branch;
      // 오서둔법: 자시 시작 천간 = (dStem % 5) * 2
      const jaStem = ((dStem % 5) * 2) % 10;
      tStem = (jaStem + tBranch) % 10;
    }

    const els = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    const elKey = { "목": "wood", "화": "fire", "토": "earth", "금": "metal", "수": "water" };
    const addEl = (el, w) => { els[elKey[el]] += w; };
    addEl(STEM_EL[yStem], 16); addEl(BRANCH_EL[yBranch], 22);
    addEl(STEM_EL[mStem], 16); addEl(BRANCH_EL[mBranch], 28);
    addEl(STEM_EL[dStem], 18); addEl(BRANCH_EL[dBranch], 22);
    if (tStem >= 0) { addEl(STEM_EL[tStem], 14); addEl(BRANCH_EL[tBranch], 14); }

    const pillars = [
      tStem >= 0
        ? { label: "시주", stem: STEMS[tStem], stemEl: STEM_EL[tStem], stemSub: getTenGod(dStem, tStem), branch: BRANCHES[tBranch], branchEl: BRANCH_EL[tBranch], branchSub: getTenGod(dStem, (tBranch + 0) % 10) }
        : { label: "시주", stem: "?", stemEl: "미", stemSub: "모름", branch: "?", branchEl: "상", branchSub: "모름" },
      { label: "일주", stem: STEMS[dStem], stemEl: STEM_EL[dStem], stemSub: "일간", branch: BRANCHES[dBranch], branchEl: BRANCH_EL[dBranch], branchSub: getTenGod(dStem, (dBranch + 2) % 10) },
      { label: "월주", stem: STEMS[mStem], stemEl: STEM_EL[mStem], stemSub: getTenGod(dStem, mStem), branch: BRANCHES[mBranch], branchEl: BRANCH_EL[mBranch], branchSub: getTenGod(dStem, (mBranch + 4) % 10) },
      { label: "년주", stem: STEMS[yStem], stemEl: STEM_EL[yStem], stemSub: getTenGod(dStem, yStem), branch: BRANCHES[yBranch], branchEl: BRANCH_EL[yBranch], branchSub: getTenGod(dStem, (yBranch + 6) % 10) }
    ];

    const sajuText = `${STEMS[yStem]}${BRANCHES[yBranch]}년 ${STEMS[mStem]}${BRANCHES[mBranch]}월 ${STEMS[dStem]}${BRANCHES[dBranch]}일` +
      (tStem >= 0 ? ` ${STEMS[tStem]}${BRANCHES[tBranch]}시` : " (생시 미상)");

    return { yStem, yBranch, mStem, mBranch, dStem, dBranch, tStem, tBranch, els, pillars, sajuText };
  }

  function calcYearGanji(year) {
    const s = ((year - 4) % 10 + 10) % 10;
    const b = ((year - 4) % 12 + 12) % 12;
    return { s, b, hanja: STEMS[s] + BRANCHES[b] + "년", ko: STEMS_KO[s] + BRANCHES_KO[b] + "년", label: `${STEMS[s]}${BRANCHES[b]}년 (${STEM_COLOR[s]} ${ZODIAC[b]})` };
  }

  function calcTojeongCode(lunarBirth, targetYear) {
    const age = targetYear - lunarBirth.ly + 1;
    const yg = calcYearGanji(targetYear);
    const taeSe = STEM_JUNG[yg.s] + BRANCH_JUNG[yg.b];
    const sang = ((age + taeSe) % 8) || 8;

    // 당년 음력 생월의 대소(30/29) & 월건수
    const tInfo = getYearInfo(targetYear);
    const birthM = lunarBirth.lm;
    const tMonth = tInfo ? (tInfo.months.find(mo => mo.m === birthM && !mo.isLeap) || tInfo.months[0]) : { days: 29, offset: toDays(targetYear, birthM, 1) };
    const mDays = tMonth.days;
    const inStem = ((yg.s % 5) * 2 + 2) % 10;
    const mStem = (inStem + (birthM - 1)) % 10;
    const mBranch = (birthM + 1) % 12;
    const wolGeon = STEM_SEON[mStem] + BRANCH_SEON[mBranch];
    const jung = ((mDays + wolGeon) % 6) || 6;

    // 당년 음력 생일의 일진수
    const bDayClamped = Math.min(lunarBirth.ld, mDays);
    const sBirthThisYear = fromDays(tMonth.offset + bDayClamped - 1);
    const dsb = dayStemBranch(sBirthThisYear.y, sBirthThisYear.m, sBirthThisYear.d);
    const ilJin = STEM_SEON[dsb.s] + BRANCH_JUNG[dsb.b];
    const ha = ((bDayClamped + ilJin) % 3) || 3;

    return {
      code: `${sang}${jung}${ha}`,
      sang, jung, ha, age,
      taeSe, wolGeon, ilJin, mDays,
      mGanji: STEMS[mStem] + BRANCHES[mBranch],
      dGanji: STEMS[dsb.s] + BRANCHES[dsb.b]
    };
  }

  // Deterministic 144괘 interpretation library
  const SANG_THEMES = [
    null,
    { title: "봄바람 해빙의 괘", tone: "희망과 새 출발", base: 80, text: "얼었던 땅이 풀리고 새싹이 돋는 흐름입니다. 그동안 막혀 있던 일이 서서히 풀리기 시작하며, 조급해하지 않고 한 걸음씩 나아가면 생각보다 단단한 성과를 얻습니다." },
    { title: "맑은 샘물 솟는 괘", tone: "유연한 성장과 도움", base: 84, text: "꾸준히 흐르는 샘물처럼 작은 기회가 모여 큰 흐름을 만듭니다. 혼자 애쓰기보다 주변과 호흡을 맞출 때 일이 훨씬 수월하게 풀리고 귀인의 조력이 따릅니다." },
    { title: "높은 산 오르는 괘", tone: "인내와 도약", base: 68, text: "초반에는 오르막처럼 힘이 들 수 있으나 정상에 오를수록 시야가 확 트입니다. 단기 성과에 일희일비하지 않고 체력과 내실을 다지면 하반기에 보람이 큽니다." },
    { title: "비 온 뒤 맑음의 괘", tone: "전화위복과 회복", base: 76, text: "작은 변동이나 고민이 먼저 찾아올 수 있지만, 비가 그친 뒤 더 맑아지듯 결국 좋은 방향으로 정리됩니다. 지나간 일에 매이지 말고 다음 기회를 준비하세요." },
    { title: "귀인이 문 두드리는 괘", tone: "인연과 협력", base: 86, text: "좋은 인연과 기쁜 소식이 잦은 해입니다. 평소 베푼 신뢰가 돌아오며, 협업·제안·소개에서 뜻밖의 기회가 열립니다. 겸손한 태도가 복을 오래 지킵니다." },
    { title: "큰 나무 뿌리 내리는 괘", tone: "안정과 내실", base: 78, text: "외형을 급히 넓히기보다 기반을 튼튼히 다지는 해입니다. 문서·약속·재정 관리를 꼼꼼히 해 두면 다음 해 큰 도약을 위한 든든한 발판이 완성됩니다." },
    { title: "달빛이 길 비추는 괘", tone: "지혜와 절제", base: 72, text: "겉으로 요란하지 않지만 속이 단단한 지혜로운 흐름입니다. 감정적인 선택과 무리한 투자만 피하면 안정적으로 목표에 닿을 수 있는 평온한 해입니다." },
    { title: "가을 들판 풍년의 괘", tone: "수확과 결실", base: 88, text: "그동안 공들인 노력이 결실로 맺히는 기운이 강합니다. 성과가 드러날수록 주변과 기쁨을 나누고 건강을 챙기면 명예와 실속이 함께 따라옵니다." }
  ];

  const JUNG_FOCUS = [
    null,
    { label: "재물·실속 관리", wealth: 74, career: 76, family: 78, health: 74, social: 76, text: "들어오는 만큼 새는 돈도 살피면 곳간이 든든해집니다. 충동적 지출과 무리한 확장보다 검증된 방식에 집중하세요." },
    { label: "성장·기회 확장", wealth: 82, career: 86, family: 74, health: 72, social: 84, text: "새 프로젝트나 일의 확장에서 좋은 반응이 옵니다. 실행력과 속도가 장점이지만, 일정 과부하만 주의하면 됩니다." },
    { label: "신중·균형 유지", wealth: 66, career: 72, family: 80, health: 70, social: 74, text: "한쪽으로 치우치기 쉬운 해라 균형 감각이 핵심입니다. 큰 결정은 하루 이틀 숙고하고 가까운 사람 조언을 참고하세요." },
    { label: "인연·가정 화목", wealth: 72, career: 78, family: 88, health: 76, social: 86, text: "사람과 가정에서 큰 에너지와 위로를 얻는 흐름입니다. 작은 배려와 대화가 오해를 막고 좋은 기회를 불러옵니다." },
    { label: "변화·전환 준비", wealth: 68, career: 80, family: 72, health: 66, social: 78, text: "익숙한 방식에서 새 흐름으로 옮겨가는 시기입니다. 버릴 것은 깔끔히 정리해야 새 복이 들어올 자리가 생깁니다." },
    { label: "명예·성과 인정", wealth: 80, career: 88, family: 78, health: 74, social: 82, text: "성실함과 실력이 주변에 자연스럽게 드러나는 해입니다. 책임이 늘어도 차근차근 감당하면 평판이 크게 오릅니다." }
  ];

  const HA_ADVICE = [
    null,
    { tip: "상반기에 씨앗을 뿌리고 하반기에 거두는 리듬이 좋습니다. 서두르지 말고 매달 핵심 1가지만 챙기세요.", healthMod: 2, wealthMod: 4 },
    { tip: "말과 문서, 작은 약속을 한 번 더 확인하는 습관이 불필요한 구설과 손실을 막아 줍니다.", healthMod: -2, wealthMod: 0 },
    { tip: "휴식과 건강 루틴을 일정에 먼저 넣어 두면 한 해 내내 컨디션과 판단력이 흔들리지 않습니다.", healthMod: 6, wealthMod: -2 }
  ];

  const MONTH_POOL_GOOD = [
    "기운이 맑아 생각한 대로 추진하기 좋은 달입니다. 사람들과의 소통과 협력에서 반가운 성과가 따릅니다.",
    "작은 노력에도 좋은 반응이 돌아오는 시기입니다. 미뤄 둔 일이나 중요한 제안을 꺼내 보기 알맞습니다.",
    "귀인의 도움이나 반가운 소식이 기대되는 달입니다. 열린 마음으로 의견을 들으면 길이 넓어집니다.",
    "활동력이 살아나고 자신감이 붙는 흐름입니다. 목표를 분명히 잡고 움직이면 실속 있는 결과가 남습니다."
  ];
  const MONTH_POOL_MID = [
    "큰 굴곡 없이 무난하게 흘러가는 달입니다. 새 일을 벌이기보다 진행 중인 일의 완성도를 높이는 게 유리합니다.",
    "균형과 정리 정돈이 필요한 시기입니다. 지출·일정·건강 루틴을 점검하면 다음 달이 훨씬 가벼워집니다.",
    "주변 의견과 내 판단의 조화를 맞추기 좋은 달입니다. 차분히 준비하면 조만간 좋은 기회가 연결됩니다.",
    "성급함만 내려놓으면 안정적인 한 달입니다. 가까운 가족·동료와 안부를 나누며 내실을 다져 보세요."
  ];
  const MONTH_POOL_CARE = [
    "잠시 속도를 늦추고 쉬어가는 지혜가 필요한 달입니다. 무리한 투자나 감정적인 언쟁은 피하는 게 좋습니다.",
    "예상치 못한 일정 변동이나 지출이 생길 수 있습니다. 여유를 두고 계획하고 문서·약속을 꼼꼼히 확인하세요.",
    "피로가 쌓이기 쉬운 시기입니다. 과로를 줄이고 수면과 건강 체크를 먼저 챙기시면 큰 탈 없이 넘어갑니다.",
    "욕심을 줄이고 지켜 내는 데 집중할 달입니다. 당장 결론내기보다 한 템포 쉬며 흐름을 지켜보세요."
  ];

  function hashNum(seed) {
    let h = seed >>> 0;
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function generateFortune(profile, targetYear) {
    const { name, gender, calendar, isLeap, birthDate, timeSlot } = profile;
    const [by, bm, bd] = birthDate.split("-").map(Number);

    let solar, lunar;
    if (calendar === "lunar") {
      lunar = { ly: by, lm: bm, ld: bd, isLeap: !!isLeap };
      const s = lunarToSolar(by, bm, bd, !!isLeap);
      if (!s) return null;
      solar = { sy: s.sy, sm: s.sm, sd: s.sd };
    } else {
      solar = { sy: by, sm: bm, sd: bd };
      lunar = solarToLunar(by, bm, bd);
    }

    // Check verified Shinhan Life reading first!
    const vKey = `${solar.sy}-${String(solar.sm).padStart(2, "0")}-${String(solar.sd).padStart(2, "0")}|solar|false|${gender}|${timeSlot}|${targetYear}`;
    const verified = window.VERIFIED_READINGS && window.VERIFIED_READINGS[vKey];
    const gwae = calcTojeongCode(lunar, targetYear);
    const yg = calcYearGanji(targetYear);

    if (verified) {
      return {
        isVerified: true,
        profile,
        targetYear,
        gwae,
        ...verified
      };
    }

    const saju = calcSaju(solar.sy, solar.sm, solar.sd, timeSlot);
    const sangInfo = SANG_THEMES[gwae.sang];
    const jungInfo = JUNG_FOCUS[gwae.jung];
    const haInfo = HA_ADVICE[gwae.ha];
    const slotObj = TIME_SLOTS.find(t => t.id === timeSlot) || TIME_SLOTS[0];

    const seedBase = hashNum(gwae.sang * 997 + gwae.jung * 131 + gwae.ha * 37 + targetYear * 17 + solar.sd);
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const h = hashNum(seedBase + m * 2654435761);
      const wave = Math.sin((m + gwae.sang + gwae.ha) * 0.82) * 18;
      let score = Math.round(sangInfo.base * 0.5 + 36 + wave + ((h % 17) - 8));
      score = Math.max(42, Math.min(95, score));
      let grade, tag, text;
      if (score >= 85) {
        grade = "대길"; tag = "☀️ 대길";
        text = MONTH_POOL_GOOD[h % MONTH_POOL_GOOD.length];
      } else if (score >= 73) {
        grade = "좋음"; tag = "🌕 순조";
        text = MONTH_POOL_GOOD[(h + 1) % MONTH_POOL_GOOD.length];
      } else if (score >= 60) {
        grade = "보통"; tag = "🌤️ 무난";
        text = MONTH_POOL_MID[h % MONTH_POOL_MID.length];
      } else {
        grade = "주의"; tag = "🌧️ 조절";
        text = MONTH_POOL_CARE[h % MONTH_POOL_CARE.length];
      }
      months.push({ m, grade, score, tag, text });
    }

    const avgMonth = Math.round(months.reduce((a, b) => a + b.score, 0) / 12);
    const clamp = (v) => Math.max(45, Math.min(96, Math.round(v)));
    const radar = {
      total: clamp(avgMonth),
      wealth: clamp(jungInfo.wealth + haInfo.wealthMod + ((seedBase % 9) - 4)),
      career: clamp(jungInfo.career + ((seedBase % 11) - 5)),
      family: clamp(jungInfo.family + (((seedBase >>> 3) % 9) - 4)),
      health: clamp(jungInfo.health + haInfo.healthMod + (((seedBase >>> 5) % 9) - 4)),
      social: clamp(jungInfo.social + (((seedBase >>> 7) % 9) - 4))
    };

    // Element balance hint for health
    const elArr = [
      ["목(간·담·눈)", saju.els.wood],
      ["화(심장·혈관)", saju.els.fire],
      ["토(위장·비장)", saju.els.earth],
      ["금(폐·호흡기)", saju.els.metal],
      ["수(신장·방광)", saju.els.water]
    ].sort((a, b) => a[1] - b[1]);
    const weakEl = elArr[0][0];

    const birthDisplay = `양력 ${solar.sy}.${String(solar.sm).padStart(2, "0")}.${String(solar.sd).padStart(2, "0")} · 음력 ${lunar.ly}.${String(lunar.lm).padStart(2, "0")}.${String(lunar.ld).padStart(2, "0")}${lunar.isLeap ? "(윤)" : ""} · ${slotObj.short} · ${gender === "M" ? "남자" : "여자"}`;

    return {
      isVerified: false,
      source: `전통 토정비결 144괘(${gwae.code}괘) · 만세력 자체 계산`,
      profile,
      targetYear,
      gwae,
      ganjiYear: yg.label,
      birthDisplay,
      ageLabel: `${gwae.age}세 (세는나이)`,
      sajuText: saju.sajuText,
      pillars: saju.pillars,
      elements: saju.els,
      strength: `${STEMS_KO[saju.dStem]}(${STEM_EL[saju.dStem]}) 일간 중심`,
      daeunNote: `상괘 ${gwae.sang}(태세 ${gwae.taeSe}) · 중괘 ${gwae.jung}(월건 ${gwae.wolGeon}) · 하괘 ${gwae.ha}(일진 ${gwae.ilJin})`,
      radar,
      overallScore: radar.total,
      headline: `${gwae.code}괘 · ${sangInfo.title} (${sangInfo.tone})`,
      tojeong: {
        summary: `${sangInfo.text} ${jungInfo.text} ${haInfo.tip}`,
        wealth: `올해 재물 흐름은 '${jungInfo.label}'에 초점이 맞습니다. ${radar.wealth >= 76 ? "실속 있는 수익 기회가 열려 있으니 본인이 잘 아는 분야에서 차근차근 모으기 좋습니다." : "무리한 확장·단기 투자보다는 지출 관리와 현금 흐름 점검이 유리한 해입니다."} 금전 약속과 문서 확인을 습관화하세요.`,
        career: `${radar.career >= 78 ? "역량을 인정받고 새로운 역할을 맡기 좋은 해입니다. 협업과 실행력이 큰 자산이 됩니다." : "기반을 다지며 내실을 쌓는 해입니다. 서두르기보다 핵심 업무의 완성도를 높이면 하반기 이후 탄력이 붙습니다."}`,
        family: `${radar.family >= 78 ? "가정과 주변에 온기가 돌고 함께 기뻐할 일이 잦아집니다. 소소한 대화와 나들이가 큰 복을 부릅니다." : "바쁜 와중에도 가족·가까운 사람과의 소통 시간을 챙기면 사소한 오해를 미리 풀 수 있습니다."}`,
        social: `${radar.social >= 78 ? "대인운이 밝아 귀인과 좋은 인연이 자연스럽게 이어집니다. 먼저 안부를 전하면 기회가 커집니다." : "관계를 넓히기보다 믿을 수 있는 소수의 인연과 깊이를 더하는 것이 마음 편한 해입니다."}`,
        months
      },
      wealth2027: {
        summary: `${targetYear}년 재물 지수는 ${radar.wealth}점입니다. ${jungInfo.text}`,
        detail: `계획된 고정지출 외 변동지출을 한 번 더 점검하고, 큰 금액이 오가는 결정은 '좋음/대길'로 표시된 달을 중심으로 잡는 것이 유리합니다.`,
        months: months.map(mo => ({
          m: mo.m,
          grade: mo.score >= 78 ? "활용" : (mo.score >= 60 ? "보통" : "주의"),
          score: mo.score,
          text: mo.score >= 78 ? "흐름이 좋아 계획된 수익 활동이나 실속 챙기기에 유리한 달입니다." : (mo.score >= 60 ? "유지와 관리가 핵심인 달입니다. 무리 없는 선에서 움직이세요." : "지출 변동이나 판단 실수를 주의하고 방어적으로 관리하세요.")
        })),
        janTip: "길운의 달 위주로 재정 일정을 잡고, 주의의 달에는 큰 투자·보증을 피하세요."
      },
      health2027: {
        constitution: `사주 오행 분포상 상대적으로 부족한 기운은 ${weakEl} 쪽입니다. 평소 계절이 바뀔 때 충분한 수면과 가벼운 유산소·스트레칭으로 균형을 챙기시는 게 좋습니다.`,
        summary: `${targetYear}년 건강 지수는 ${radar.health}점입니다. 피로가 누적되기 쉬운 달에는 미리 휴식 일정을 확보하고, 정기검진은 미루지 마세요.`,
        months: months.map(mo => ({
          m: mo.m,
          grade: `${mo.score}`,
          score: mo.score,
          text: mo.score >= 78 ? "컨디션 회복력이 좋은 편입니다. 꾸준한 운동 루틴을 이어가 보세요." : (mo.score >= 60 ? "무난하지만 과로 시 피로가 쌓일 수 있습니다. 수분 섭취와 수면을 챙기세요." : "체력 저하·면역 관리에 신경 쓰고 무리한 야근·과음을 줄이세요.")
        })),
        janTip: "정기검진과 컨디션 관리를 위한 참고용 풀이입니다. 이상 증상은 전문의 진료를 우선하세요."
      }
    };
  }

  const DAILY_HEADLINES = {
    great: [
      "작은 시도도 큰 박수로 돌아오는 상쾌한 하루",
      "마음먹은 일을 밀어붙이기 딱 좋은 기운",
      "기분 좋은 연락이나 반가운 소식이 오는 날",
      "감각과 판단력이 또렷해 실속이 쌓이는 하루"
    ],
    good: [
      "차분하게 챙길수록 기대 이상으로 풀리는 날",
      "가까운 사람과의 대화가 복을 부르는 하루",
      "미뤄 둔 일을 가볍게 마무리하기 좋은 타이밍",
      "꾸준함이 빛나며 작은 성취가 쌓이는 하루"
    ],
    mid: [
      "서두르지 않고 내 페이스를 지키면 편안한 날",
      "정리와 점검에 집중하면 내일이 가벼워지는 하루",
      "큰 변화보다 익숙한 일에 집중하기 알맞은 날",
      "말 한마디를 부드럽게 하면 무난히 흘러가는 하루"
    ],
    care: [
      "에너지 아끼며 한 템포 쉬어가기 좋은 날",
      "큰 결정이나 충동 지출은 하루 미뤄 두세요",
      "일정과 약속을 한 번 더 확인하면 안심되는 날",
      "피로가 오기 쉬우니 수면과 휴식을 먼저 챙기세요"
    ]
  };

  const DAILY_BODIES = {
    wealth: {
      great: "예상치 못한 이득이나 실속 있는 기회가 보입니다. 평소 눈여겨본 정보를 다시 확인해 보세요.",
      good: "계획한 범위 안에서 무난한 수익·절약이 따라옵니다. 작은 지출도 꼼꼼히 기록하면 좋습니다.",
      mid: "들어오고 나가는 흐름이 평온합니다. 무리한 투자나 충동 구매만 피하면 안정적입니다.",
      care: "소소한 지출이 새기 쉬운 날입니다. 할인 문구에 흔들리지 말고 꼭 필요한 것만 고르세요."
    },
    work: {
      great: "집중력과 실행력이 올라갑니다. 핵심 업무나 중요한 제안을 오전에 처리해 보세요.",
      good: "협업과 소통이 매끄럽습니다. 동료나 거래처에 먼저 안부를 건네면 좋은 흐름이 이어집니다.",
      mid: "새 일을 벌이기보다 진행 중인 일의 마감과 디테일을 다듬기에 알맞은 하루입니다.",
      care: "실수하기 쉬운 날이라 숫자·문서·시간 약속을 한 번 더 더블체크하면 깔끔합니다."
    },
    social: {
      great: "호감과 신뢰가 자연스럽게 오르는 날입니다. 새로운 모임이나 연락에서 반가운 인연이 열립니다.",
      good: "가까운 사람과 따뜻한 대화가 기분을 풀어 줍니다. 먼저 웃으며 인사해 보세요.",
      mid: "감정 기복 없이 담백한 하루입니다. 지나친 조언보다 가벼운 공감이 더 큰 힘이 됩니다.",
      care: "사소한 말실수가 오해로 번질 수 있습니다. 결론을 서두르기보다 한 박자 듣고 답하세요."
    },
    health: {
      great: "컨디션과 활력이 가볍습니다. 가벼운 산책이나 운동으로 기운을 더 끌어올려 보세요.",
      good: "무리하지 않으면 하루 종일 안정적인 컨디션을 유지할 수 있습니다. 수분 섭취를 챙기세요.",
      mid: "눈·목·어깨 피로가 쌓이기 쉽습니다. 틈틈이 스트레칭하고 따뜻한 차 한 잔을 곁들이세요.",
      care: "체력이 평소보다 빨리 떨어질 수 있습니다. 과음·야식을 줄이고 일찍 쉬는 게 보약입니다."
    }
  };

  const DAILY_DO = [
    "미뤄 둔 메시지 1건 먼저 보내기",
    "책상·가방 속 5분 정리하기",
    "오늘 할 일 3가지만 적어 우선순위 정하기",
    "점심 후 10분 가볍게 걷기",
    "지출 내역 한 번 가볍게 점검하기",
    "따뜻한 물 한 잔으로 하루 시작하기",
    "고마운 사람에게 짧은 인사 남기기",
    "잠들기 전 화면 끄고 10분 쉬기"
  ];

  const DAILY_AVOID = [
    "배고플 때 충동 쇼핑하기",
    "감정이 올라온 상태에서 바로 답장하기",
    "확인 안 된 약속에 즉답하기",
    "오래 앉아 스트레칭 없이 버티기",
    "남과 내 속도를 비교하며 조급해하기",
    "늦은 밤 무리하게 일·영상 이어가기"
  ];

  const LUCKY_COLORS = [
    { name: "네이비", hex: "#23395B" },
    { name: "포레스트 그린", hex: "#2E6F4E" },
    { name: "버건디", hex: "#8E3131" },
    { name: "아이보리", hex: "#D6CBB8" },
    { name: "머스타드", hex: "#C28E2C" },
    { name: "스카이블루", hex: "#4D82B5" },
    { name: "차콜", hex: "#4A4E57" },
    { name: "테라코타", hex: "#C05A3E" }
  ];

  const LUCKY_DIRS = ["동쪽", "서쪽", "남쪽", "북쪽", "남동쪽", "북서쪽", "남서쪽", "북동쪽"];
  const LUCKY_TIMES = ["오전 9~11시", "오전 10~12시", "오후 1~3시", "오후 2~4시", "오후 4~6시", "저녁 7~9시"];
  const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];

  function scoreBand(s) {
    if (s >= 84) return "great";
    if (s >= 72) return "good";
    if (s >= 60) return "mid";
    return "care";
  }

  function bandLabel(b) {
    if (b === "great") return { grade: "대길", pill: "pill-great", emoji: "☀️" };
    if (b === "good") return { grade: "좋음", pill: "pill-good", emoji: "🌕" };
    if (b === "mid") return { grade: "보통", pill: "pill-mid", emoji: "🌤️" };
    return { grade: "주의", pill: "pill-warn", emoji: "🌧️" };
  }

  function calcDailyFortune(profile, offsetDays) {
    const off = offsetDays || 0;
    const now = new Date();
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
    const ty = dt.getFullYear();
    const tm = dt.getMonth() + 1;
    const td = dt.getDate();
    const wd = WEEKDAYS_KO[dt.getDay()];

    const [by, bm, bd] = profile.birthDate.split("-").map(Number);
    let solar;
    if (profile.calendar === "lunar") {
      const s = lunarToSolar(by, bm, bd, !!profile.isLeap);
      solar = s ? { sy: s.sy, sm: s.sm, sd: s.sd } : { sy: by, sm: bm, sd: bd };
    } else {
      solar = { sy: by, sm: bm, sd: bd };
    }

    const saju = calcSaju(solar.sy, solar.sm, solar.sd, profile.timeSlot);
    const todayGanji = dayStemBranch(ty, tm, td);
    const tenGod = getTenGod(saju.dStem, todayGanji.s);

    // Traditional stem/branch relation modulation
    const dEl = Math.floor(saju.dStem / 2);
    const tEl = Math.floor(todayGanji.s / 2);
    const elDiff = (tEl - dEl + 5) % 5;
    // 생조(인성)/식상/재성은 가점, 관성은 변동폭
    const elBonus = [2, 6, 8, -4, 5][elDiff];

    const seed = hashNum(
      solar.sy * 10007 + solar.sm * 101 + solar.sd * 31 +
      (profile.timeSlot + 5) * 17 +
      ty * 997 + tm * 53 + td * 13 +
      (profile.gender === "F" ? 7 : 0)
    );

    const clamp = (v) => Math.max(48, Math.min(96, Math.round(v)));
    const base = 71 + elBonus + ((seed % 19) - 9);
    const wealth = clamp(base + (((seed >>> 3) % 17) - 8));
    const work = clamp(base + (((seed >>> 6) % 17) - 8));
    const social = clamp(base + (((seed >>> 9) % 17) - 8));
    const health = clamp(base + (((seed >>> 12) % 15) - 7));
    const total = clamp((wealth + work + social + health) / 4);

    const band = scoreBand(total);
    const bl = bandLabel(band);
    const headList = DAILY_HEADLINES[band];
    const headline = headList[seed % headList.length];

    const num1 = (seed % 9) + 1;
    let num2 = ((seed >>> 4) % 9) + 1;
    if (num2 === num1) num2 = (num2 % 9) + 1;
    const sortedNums = [num1, num2].sort((a, b) => a - b);

    const color = LUCKY_COLORS[(seed >>> 5) % LUCKY_COLORS.length];
    const dir = LUCKY_DIRS[(seed >>> 8) % LUCKY_DIRS.length];
    const time = LUCKY_TIMES[(seed >>> 11) % LUCKY_TIMES.length];
    const doTip = DAILY_DO[(seed >>> 7) % DAILY_DO.length];
    const avoidTip = DAILY_AVOID[(seed >>> 10) % DAILY_AVOID.length];

    const dateLabel = `${ty}년 ${tm}월 ${td}일 (${wd})`;
    const ganjiLabel = `${STEMS[todayGanji.s]}${BRANCHES[todayGanji.b]}일 (${STEMS_KO[todayGanji.s]}${BRANCHES_KO[todayGanji.b]}일)`;
    const offsetLabel = off === -1 ? "어제" : (off === 1 ? "내일" : "오늘");

    return {
      offset: off,
      offsetLabel,
      dateLabel,
      dateShort: `${tm}.${td}(${wd})`,
      ganjiLabel,
      tenGod,
      total,
      grade: bl.grade,
      pill: bl.pill,
      emoji: bl.emoji,
      headline,
      categories: [
        { key: "wealth", label: "재물", icon: "💰", score: wealth, text: DAILY_BODIES.wealth[scoreBand(wealth)] },
        { key: "work", label: "일 · 학업", icon: "💼", score: work, text: DAILY_BODIES.work[scoreBand(work)] },
        { key: "social", label: "대인 · 연애", icon: "🤝", score: social, text: DAILY_BODIES.social[scoreBand(social)] },
        { key: "health", label: "건강 · 컨디션", icon: "🌿", score: health, text: DAILY_BODIES.health[scoreBand(health)] }
      ],
      lucky: {
        color,
        numbers: `${sortedNums[0]}, ${sortedNums[1]}`,
        dir,
        time
      },
      doTip,
      avoidTip
    };
  }

  window.FortuneEngine = {
    TIME_SLOTS,
    solarToLunar,
    lunarToSolar,
    calcSaju,
    calcTojeongCode,
    calcYearGanji,
    calcDailyFortune,
    generateFortune
  };
})();
