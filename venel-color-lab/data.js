/* VENEL COLOR LAB v2 — 공식 카탈로그(24종·69 SKU) + 실물 스와치 메타 */
window.VENEL_DATA = {
 "version": "2.0",
 "official": {
  "brand": "(주)브넬 VENEL",
  "consult": "1577-9111",
  "ratioTable": [
   {
    "max": 9,
    "ratio": "1 : 1",
    "label": "9레벨 이하"
   },
   {
    "max": 11,
    "ratio": "1 : 2",
    "label": "11레벨"
   },
   {
    "max": 13,
    "ratio": "1 : 3",
    "label": "13레벨"
   }
  ],
  "processingTime": "20~30분",
  "processingNote": "자연 방치 → 컬러 체크 → 애프터 샴푸",
  "oxidants": [
   "3%",
   "6%",
   "9%"
  ],
  "chartOxidant": "6% (OX6 기준)",
  "mixNote": "1제 : 2제(산화제) — 9레벨 이하 1:1 · 11레벨 1:2 · 13레벨 1:3",
  "patchTest": "매번 48시간 전 피부 알레르기 테스트(패치테스트) 필수"
 },
 "pigments": {
  "brown": {
   "name": "갈색",
   "hex": "#7E3B0E"
  },
  "tan": {
   "name": "황갈색",
   "hex": "#B87443"
  },
  "darkgrey": {
   "name": "흑회색",
   "hex": "#262B31"
  },
  "black": {
   "name": "검정",
   "hex": "#0E0E10"
  },
  "grey": {
   "name": "회색",
   "hex": "#8A8D90"
  },
  "purple": {
   "name": "보라",
   "hex": "#6D3C9E"
  },
  "blue": {
   "name": "파랑",
   "hex": "#1B6FB5"
  },
  "green": {
   "name": "초록",
   "hex": "#1E9C63"
  },
  "yellow": {
   "name": "노랑",
   "hex": "#E8D84A"
  },
  "orange": {
   "name": "주황",
   "hex": "#E39A32"
  },
  "red": {
   "name": "빨강",
   "hex": "#C82A2A"
  }
 },
 "pigmentOrder": [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "grey",
  "tan",
  "darkgrey",
  "brown",
  "black"
 ],
 "colorWeights": {
  "brown": 1,
  "tan": 1,
  "darkgrey": 1,
  "black": 1,
  "grey": 2.2,
  "purple": 3.2,
  "blue": 3.2,
  "green": 3.2,
  "yellow": 1.6,
  "orange": 1.7,
  "red": 2.4
 },
 "lines": {
  "base": {
   "name": "BASE TONE",
   "kor": "베이스 톤",
   "note": "새치 30% 헤어 기준"
  },
  "fashion": {
   "name": "FASHION TONE",
   "kor": "패션 톤",
   "note": "틴트 헤어 기준"
  },
  "vivid": {
   "name": "VIVID TONE",
   "kor": "비비드 톤",
   "note": "틴트 헤어 기준"
  }
 },
 "tones": [
  {
   "id": "B-NB",
   "line": "base",
   "name": "브라운",
   "hint": "적색 뉘앙스가 도는 내추럴 브라운",
   "pigments": {
    "brown": 90,
    "orange": 5,
    "red": 5
   },
   "shades": [
    3,
    4,
    5,
    6,
    7,
    8,
    9
   ],
   "tintLevel": null,
   "tone": "neutral",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "베이스 톤의 기준. 적색 뉘앙스가 도는 내추럴 브라운으로 새치 커버와 톤다운의 중심축입니다.",
   "tips": [
    "B-NB 6호 100 — 새치 50%+ 단독 커버",
    "B-NB 7호 80 + B-GB 7호 20 — 부드러운 골드 브라운"
   ],
   "caution": "새치 커버 시 산화제 6%·30분 내외 권장. 어두운 모발에 밝은 호수 단독 도포는 톤이 묻힐 수 있습니다.",
   "toneCode": "B-NB",
   "codes": [
    "B3-NB",
    "B4-NB",
    "B5-NB",
    "B6-NB",
    "B7-NB",
    "B8-NB",
    "B9-NB"
   ],
   "levels": [
    3,
    4,
    5,
    6,
    7,
    8,
    9
   ],
   "repCode": "B7-NB",
   "repHex": "#5D493C",
   "repRatio": "1:1"
  },
  {
   "id": "B-GB",
   "line": "base",
   "name": "골드브라운",
   "hint": "노란빛 뉘앙스가 도는 황갈색 브라운",
   "pigments": {
    "brown": 90,
    "grey": 5,
    "orange": 5
   },
   "shades": [
    4,
    5,
    6,
    7,
    8
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "노란빛 뉘앙스가 도는 황갈색 브라운. 골드와 그레이가 함께 받쳐줍니다.",
   "tips": [
    "B-GB 7호 80 + 11 9호 20 — 쿨 실버 브라운",
    "B-GB 7호 70 + B-NB 7호 30 — 골드 뉴트럴"
   ],
   "caution": "4호 미만 모발에서는 그레이감이 약하게 표현됩니다.",
   "toneCode": "B-GB",
   "codes": [
    "B4-GB",
    "B5-GB",
    "B6-GB",
    "B7-GB",
    "B8-GB"
   ],
   "levels": [
    4,
    5,
    6,
    7,
    8
   ],
   "repCode": "B7-GB",
   "repHex": "#54473B",
   "repRatio": "1:1"
  },
  {
   "id": "B-OB",
   "line": "base",
   "name": "올리브 브라운",
   "hint": "초록색 뉘앙스가 도는 쿨브라운",
   "pigments": {
    "brown": 90,
    "grey": 5,
    "green": 5
   },
   "shades": [
    3,
    4,
    5,
    6,
    7,
    8
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "초록색 뉘앙스가 도는 쿨브라운. 붉은기를 잡아주는 올리브 베이스입니다.",
   "tips": [
    "B-OB 7호 80 + 11 9호 20 — 올리브 애쉬",
    "B-OB 7호 70 + B-MG 7호 30 — 딥 올리브"
   ],
   "caution": "5레벨 이상에서 올리브 감이 선명해집니다. 새치가 많으면 커버력이 약해질 수 있습니다.",
   "toneCode": "B-OB",
   "codes": [
    "B3-OB",
    "B4-OB",
    "B5-OB",
    "B6-OB",
    "B7-OB",
    "B8-OB"
   ],
   "levels": [
    3,
    4,
    5,
    6,
    7,
    8
   ],
   "repCode": "B7-OB",
   "repHex": "#4B443C",
   "repRatio": "1:1"
  },
  {
   "id": "B-ID",
   "line": "base",
   "name": "인디고 브라운",
   "hint": "청회색 반사빛이 들어간 브라운",
   "pigments": {
    "brown": 90,
    "purple": 5,
    "blue": 2.5,
    "orange": 2.5
   },
   "shades": [
    5,
    7
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "청회색 반사빛이 들어간 브라운. 붉은기·주황기 정리에 좋습니다.",
   "tips": [
    "B-ID 7호 80 + 11 9호 20 — 인디고 애쉬",
    "B-ID 7호 70 + B-VR 7호 30 — 딥 플럼 브라운"
   ],
   "caution": "출시 호수는 5·7호입니다. 어두운 모발에서는 블랙에 가깝게 보일 수 있습니다.",
   "toneCode": "B-ID",
   "codes": [
    "B5-ID",
    "B7-ID"
   ],
   "levels": [
    5,
    7
   ],
   "repCode": "B7-ID",
   "repHex": "#626B77",
   "repRatio": "1:1"
  },
  {
   "id": "B-FG",
   "line": "base",
   "name": "포그그레이 브라운",
   "hint": "베이지 빛이 들어간 브라운",
   "pigments": {
    "brown": 90,
    "grey": 2.5,
    "purple": 2.5,
    "blue": 2.5,
    "red": 2.5
   },
   "shades": [
    5,
    7
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "베이지 빛이 들어간 그레이 브라운. 회색·보라·파랑·빨강이 균형 있게 받쳐줍니다.",
   "tips": [
    "B-FG 7호 70 + 11 9호 20 + 10 9호 10 — 애쉬 그레이 브라운",
    "B-FG 7호 80 + 12 9호 20 — 쿨 바이올렛 브라운"
   ],
   "caution": "출시 호수는 5·7호입니다. 7레벨 이상 밝기에서 그레이감이 잘 표현됩니다.",
   "toneCode": "B-FG",
   "codes": [
    "B5-FG",
    "B7-FG"
   ],
   "levels": [
    5,
    7
   ],
   "repCode": "B7-FG",
   "repHex": "#624D47",
   "repRatio": "1:1"
  },
  {
   "id": "B-MG",
   "line": "base",
   "name": "모스그린 브라운",
   "hint": "올리브빛이 들어간 브라운",
   "pigments": {
    "brown": 90,
    "grey": 2.5,
    "blue": 2.5,
    "green": 5
   },
   "shades": [
    5,
    7
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "올리브빛이 들어간 매트한 그린 브라운. 붉은기 강한 모발을 차분하게 가라앉힙니다.",
   "tips": [
    "B-MG 7호 80 + 11 9호 20 — 매트 그린 애쉬",
    "B-MG 7호 70 + B-OB 7호 30 — 딥 올리브"
   ],
   "caution": "출시 호수는 5·7호입니다. 과도한 도포는 초록기가 돌 수 있습니다.",
   "toneCode": "B-MG",
   "codes": [
    "B5-MG",
    "B7-MG"
   ],
   "levels": [
    5,
    7
   ],
   "repCode": "B7-MG",
   "repHex": "#554935",
   "repRatio": "1:1"
  },
  {
   "id": "B-RS",
   "line": "base",
   "name": "로즈 브라운",
   "hint": "붉은빛이 들어간 브라운",
   "pigments": {
    "brown": 90,
    "orange": 5,
    "red": 5
   },
   "shades": [
    5,
    7
   ],
   "tintLevel": null,
   "tone": "warm",
   "neutralize": false,
   "partnerBase": "B-NB",
   "needsCheck": true,
   "checkNote": "B-NB와 동일 수치 입력됨 · 최종 성분 확인 대기",
   "desc": "붉은빛이 들어간 브라운. ※ 현재 입력된 성분 수치가 B-NB와 동일하여 최종 확인이 필요합니다.",
   "tips": [
    "B-RS 7호 100 — 로즈 브라운 단독",
    "B-RS 7호 80 + B-VR 7호 20 — 딥 로즈 바이올렛"
   ],
   "caution": "색소 수치 최종 확인 전까지는 참고용으로만 사용하세요. (B-NB와 동일 수치 입력됨)",
   "toneCode": "B-RS",
   "codes": [
    "B5-RS",
    "B7-RS"
   ],
   "levels": [
    5,
    7
   ],
   "repCode": "B7-RS",
   "repHex": "#5C3430",
   "repRatio": "1:1"
  },
  {
   "id": "B-VR",
   "line": "base",
   "name": "벨벳레드 브라운",
   "hint": "보라색이 감도는 브라운",
   "pigments": {
    "brown": 90,
    "purple": 5,
    "red": 5
   },
   "shades": [
    5,
    7
   ],
   "tintLevel": null,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "보라색이 감도는 벨벳레드 브라운. 노란기·주황기를 부드럽게 잡아줍니다.",
   "tips": [
    "B-VR 7호 80 + 12 9호 20 — 딥 바이올렛",
    "B-VR 7호 70 + B-RS 7호 30 — 로즈 레드 브라운"
   ],
   "caution": "출시 호수는 5·7호입니다. 5호 미만에서는 보라빛이 약하고 어둡게 보입니다.",
   "toneCode": "B-VR",
   "codes": [
    "B5-VR",
    "B7-VR"
   ],
   "levels": [
    5,
    7
   ],
   "repCode": "B7-VR",
   "repHex": "#6E4763",
   "repRatio": "1:1"
  },
  {
   "id": "CB",
   "line": "fashion",
   "name": "카라멜 브라운",
   "hint": "적색 빛이 도는 자연스러운 브라운",
   "pigments": {
    "brown": 80,
    "orange": 10,
    "red": 10
   },
   "shades": [
    5,
    7,
    9,
    11
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "warm",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "적색 빛이 도는 자연스러운 카라멜 브라운. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "CB 9호 80 + B-NB 7호 20 — 웜 카라멜 브라운",
    "CB 9호 70 + 55 9호 30 — 코랄 레드 브라운"
   ],
   "caution": "요약 그래프 기준 근사치입니다. 개별 모델 카드·정확 성분은 추후 업데이트 예정.",
   "toneCode": "CB",
   "codes": [
    "5-CB",
    "7-CB",
    "9-CB",
    "11-CB"
   ],
   "levels": [
    5,
    7,
    9,
    11
   ],
   "repCode": "9-CB",
   "repHex": "#97694C",
   "repRatio": "1:1"
  },
  {
   "id": "MB",
   "line": "fashion",
   "name": "뮤트 브라운",
   "hint": "녹빛이 들어있는 쿨브라운",
   "pigments": {
    "brown": 80,
    "grey": 6,
    "blue": 4,
    "green": 8,
    "orange": 2
   },
   "shades": [
    5,
    7,
    9,
    11
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "녹빛이 들어있는 쿨브라운. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "MB 9호 80 + 11 9호 20 — 뮤트 애쉬 브라운",
    "MB 9호 70 + B-MG 7호 30 — 뮤트 그린 브라운"
   ],
   "caution": "요약 그래프 기준 근사치입니다. 개별 모델 카드·정확 성분은 추후 업데이트 예정.",
   "toneCode": "MB",
   "codes": [
    "5-MB",
    "7-MB",
    "9-MB",
    "11-MB"
   ],
   "levels": [
    5,
    7,
    9,
    11
   ],
   "repCode": "9-MB",
   "repHex": "#A18C73",
   "repRatio": "1:1"
  },
  {
   "id": "10",
   "line": "fashion",
   "name": "인디고",
   "hint": "푸른빛이 감도는 애쉬",
   "pigments": {
    "blue": 90,
    "purple": 5,
    "grey": 5
   },
   "shades": [
    5,
    7,
    9,
    11,
    13
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": false,
   "partnerBase": "B-FG",
   "desc": "푸른빛이 감도는 애쉬. 파랑 90%로 주황기 중화와 쿨톤 보강에 사용합니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "10 9호 80 + 11 9호 20 — 쿨 애쉬 블루",
    "10 9호 70 + 12 9호 30 — 바이올렛 블루"
   ],
   "caution": "틴트 헤어 기준(9레벨~)에서 본연의 푸른빛이 표현됩니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "10",
   "codes": [
    "5-10",
    "7-10",
    "9-10",
    "11-10",
    "13-10"
   ],
   "levels": [
    5,
    7,
    9,
    11,
    13
   ],
   "repCode": "9-10",
   "repHex": "#8093B9",
   "repRatio": "1:1"
  },
  {
   "id": "11",
   "line": "fashion",
   "name": "스톤 그레이",
   "hint": "순도 높은 클래식 그레이",
   "pigments": {
    "grey": 90,
    "purple": 3,
    "blue": 3,
    "green": 4
   },
   "shades": [
    5,
    7,
    9
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "순도 높은 클래식 그레이. 회색 90%로 노란기 많은 9레벨 탈색모 토닝에 사용합니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "11 9호 80 + 10 9호 10 + BLUE 10 — 쿨 애쉬 그레이",
    "11 9호 70 + B-FG 7호 30 — 실버 브라운"
   ],
   "caution": "출시 호수는 5·7·9호입니다. 9레벨 이상 밝기에서 순도 높은 그레이가 표현됩니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "11",
   "codes": [
    "5-11",
    "7-11",
    "9-11"
   ],
   "levels": [
    5,
    7,
    9
   ],
   "repCode": "9-11",
   "repHex": "#85857F",
   "repRatio": "1:1"
  },
  {
   "id": "12",
   "line": "fashion",
   "name": "플래티넘",
   "hint": "부드러운 푸른빛이 감도는 애쉬",
   "pigments": {
    "purple": 50,
    "blue": 35,
    "grey": 10,
    "red": 5
   },
   "shades": [
    7,
    9,
    11
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": false,
   "partnerBase": "B-FG",
   "desc": "부드러운 푸른빛이 감도는 애쉬. 보라 50 + 파랑 35로 노란기 중화에 사용합니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "12 9호 70 + 60 9호 30 — 딥 바이올렛",
    "12 9호 80 + 11 9호 20 — 쿨 바이올렛 그레이"
   ],
   "caution": "출시 호수는 7·9·11호입니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "12",
   "codes": [
    "7-12",
    "9-12",
    "11-12"
   ],
   "levels": [
    7,
    9,
    11
   ],
   "repCode": "9-12",
   "repHex": "#A09DBE",
   "repRatio": "1:1"
  },
  {
   "id": "13",
   "line": "fashion",
   "name": "포기 그레이지",
   "hint": "애쉬빛이 감도는 베이지",
   "pigments": {
    "brown": 80,
    "grey": 5,
    "purple": 7,
    "blue": 5,
    "red": 3
   },
   "shades": [
    5,
    7,
    9,
    11,
    13
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "애쉬빛이 감도는 베이지. 브라운에 보라·파랑을 더한 쿨 브라운입니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "13 9호 80 + 11 9호 20 — 애쉬 베이지",
    "13 9호 70 + B-FG 7호 30 — 포그 베이지"
   ],
   "caution": "요약 그래프 기준 근사치입니다. 개별 모델 카드·정확 성분은 추후 업데이트 예정.",
   "toneCode": "13",
   "codes": [
    "5-13",
    "7-13",
    "9-13",
    "11-13",
    "13-13"
   ],
   "levels": [
    5,
    7,
    9,
    11,
    13
   ],
   "repCode": "9-13",
   "repHex": "#A18982",
   "repRatio": "1:1"
  },
  {
   "id": "20",
   "line": "fashion",
   "name": "모스 그린",
   "hint": "청색이 가미된 초록색",
   "pigments": {
    "yellow": 35,
    "green": 10,
    "blue": 35,
    "grey": 20
   },
   "shades": [
    7,
    9,
    11,
    13
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "청색이 가미된 초록색. 붉은기·주황기를 차분하게 정리합니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "20 9호 80 + 11 9호 20 — 매트 모스 그린",
    "20 9호 70 + B-OB 7호 30 — 올리브 카키"
   ],
   "caution": "출시 호수는 7·9·11·13호입니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "20",
   "codes": [
    "7-20",
    "9-20",
    "11-20",
    "13-20"
   ],
   "levels": [
    7,
    9,
    11,
    13
   ],
   "repCode": "9-20",
   "repHex": "#6D8C7F",
   "repRatio": "1:1"
  },
  {
   "id": "55",
   "line": "fashion",
   "name": "벨벳 레드",
   "hint": "보라빛이 가미된 붉은색",
   "pigments": {
    "red": 40,
    "orange": 5,
    "blue": 20,
    "purple": 28,
    "grey": 4,
    "brown": 3
   },
   "shades": [
    5,
    7,
    9
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "neutral",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "보라빛이 가미된 붉은색. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "55 9호 80 + 60 9호 20 — 레드 퍼플",
    "55 9호 70 + Red 30 — 비비드 레드 벨벳"
   ],
   "caution": "출시 호수는 5·7·9호입니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "55",
   "codes": [
    "5-55",
    "7-55",
    "9-55"
   ],
   "levels": [
    5,
    7,
    9
   ],
   "repCode": "9-55",
   "repHex": "#B7536F",
   "repRatio": "1:1"
  },
  {
   "id": "60",
   "line": "fashion",
   "name": "미스틱 퍼플",
   "hint": "청색이 가미된 보라색",
   "pigments": {
    "purple": 50,
    "blue": 20,
    "red": 20,
    "grey": 10
   },
   "shades": [
    7,
    9,
    11
   ],
   "tintLevel": 9,
   "approx": true,
   "tone": "cool",
   "neutralize": false,
   "partnerBase": "B-FG",
   "desc": "청색이 가미된 보라색. 노란기 중화에 사용합니다. 요약 그래프 기준 근사치입니다.",
   "tips": [
    "60 9호 80 + 12 9호 20 — 딥 퍼플",
    "60 9호 70 + 55 9호 30 — 플럼 레드"
   ],
   "caution": "출시 호수는 7·9·11호입니다. 요약 그래프 기준 근사치입니다.",
   "toneCode": "60",
   "codes": [
    "7-60",
    "9-60",
    "11-60"
   ],
   "levels": [
    7,
    9,
    11
   ],
   "repCode": "9-60",
   "repHex": "#91849D",
   "repRatio": "1:1"
  },
  {
   "id": "CL13",
   "line": "fashion",
   "name": "클리어13",
   "hint": "모발을 밝혀주는 명도 조절제",
   "pigments": {},
   "shades": [],
   "tintLevel": 13,
   "code": "CL13",
   "isClear": true,
   "swatch": "#D9C8A6",
   "tone": "neutral",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "모발을 밝혀주는 명도 조절제(클리어13). 단독 타깃 컬러가 아니라 다른 컬러에 10~30% 더해 밝기를 한 단계 더 끌어올릴 때 사용합니다. 색성분 수치는 카탈로그에 별도 표기가 없어 비움 처리했습니다.",
   "tips": [
    "10 9호 80 + CL13 20 — 밝기를 한 단계 올린 인디고",
    "11 9호 80 + CL13 20 — 더 밝고 투명한 스톤 그레이"
   ],
   "caution": "명도 조절제라 단독으로는 발색되지 않습니다. 믹스 실험실에서 다른 컬러에 10~30% 범위로 더해 사용하세요.",
   "checkNote": "명도 조절제(클리어) · 색성분 수치 미표기",
   "toneCode": "CL",
   "codes": [
    "CL13"
   ],
   "levels": [
    13
   ],
   "repCode": "CL13",
   "repHex": "#B58240",
   "repRatio": "1:3"
  },
  {
   "id": "Smoke",
   "line": "vivid",
   "name": "스모크",
   "hint": "강한 그레이",
   "pigments": {
    "brown": 50,
    "grey": 23,
    "tan": 20,
    "purple": 7
   },
   "shades": [],
   "tintLevel": 9,
   "code": "9-31",
   "tone": "cool",
   "neutralize": true,
   "partnerBase": "B-FG",
   "desc": "강한 그레이 계열의 비비드 스모크. 브라운 50 + 회색 23 + 황갈색 20의 스모크 톤입니다.",
   "tips": [
    "Smoke 80 + 11 9호 20 — 톤다운 스모크",
    "Smoke 70 + B-GB 7호 30 — 스모크 브라운"
   ],
   "caution": "코드 9-31 · 틴트 헤어(9레벨~) 기준 비비드입니다.",
   "toneCode": "9-31",
   "codes": [
    "9-31"
   ],
   "levels": [],
   "repCode": "9-31",
   "repHex": "#3A342E",
   "repRatio": null
  },
  {
   "id": "BLUE",
   "line": "vivid",
   "name": "블루",
   "hint": "강한 파랑색",
   "pigments": {
    "blue": 100
   },
   "shades": [],
   "tintLevel": 9,
   "code": "9-32",
   "tone": "cool",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "강한 파랑색의 퓨어 비비드 블루. 주황기 중화제로 소량 배합하기도 합니다.",
   "tips": [
    "BLUE 100 — 퓨어 블루 (9레벨+)",
    "BLUE 80 + 10 9호 20 — 딥 네이비 블루"
   ],
   "caution": "코드 9-32 · 틴트 헤어(9레벨~) 기준. 소량 배합 시에도 강하게 작용합니다.",
   "toneCode": "9-32",
   "codes": [
    "9-32"
   ],
   "levels": [],
   "repCode": "9-32",
   "repHex": "#3B2E55",
   "repRatio": null
  },
  {
   "id": "Violet",
   "line": "vivid",
   "name": "바이올렛",
   "hint": "청빛이 가미된 강한 보라색",
   "pigments": {
    "blue": 84,
    "red": 16
   },
   "shades": [],
   "tintLevel": 9,
   "code": "9-33",
   "tone": "cool",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "청빛이 가미된 강한 보라색. 노란기 중화에 강합니다.",
   "tips": [
    "Violet 100 — 비비드 바이올렛",
    "Violet 80 + 12 9호 20 — 딥 퍼플 바이올렛"
   ],
   "caution": "코드 9-33 · 틴트 헤어(9레벨~) 기준. 노란기 많은 모발에는 얼룩이 생길 수 있습니다.",
   "toneCode": "9-33",
   "codes": [
    "9-33"
   ],
   "levels": [],
   "repCode": "9-33",
   "repHex": "#522E5E",
   "repRatio": null
  },
  {
   "id": "Red",
   "line": "vivid",
   "name": "레드",
   "hint": "순도 높은 붉은색",
   "pigments": {
    "red": 75,
    "orange": 25
   },
   "shades": [],
   "tintLevel": 9,
   "code": "9-34",
   "tone": "warm",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "순도 높은 붉은색의 비비드 레드.",
   "tips": [
    "Red 100 — 비비드 레드",
    "Red 80 + 55 9호 20 — 로즈 벨벳 레드"
   ],
   "caution": "코드 9-34 · 틴트 헤어(9레벨~) 기준. 물 빠짐이 빠른 컬러입니다.",
   "toneCode": "9-34",
   "codes": [
    "9-34"
   ],
   "levels": [],
   "repCode": "9-34",
   "repHex": "#BC1C1D",
   "repRatio": null
  },
  {
   "id": "Blue Black",
   "line": "vivid",
   "name": "블루블랙",
   "hint": "강한 청색이 들어간 검정색",
   "pigments": {
    "darkgrey": 69,
    "brown": 18,
    "tan": 10,
    "purple": 3
   },
   "shades": [],
   "tintLevel": 9,
   "code": "9-35",
   "tone": "neutral",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "강한 청색이 들어간 검정색의 블루블랙.",
   "tips": [
    "Blue Black 100 — 블루 블랙 단독",
    "Blue Black 80 + BLUE 20 — 딥 블루 블랙"
   ],
   "caution": "코드 9-35 · 새치가 많은 모발은 커버력을 위해 BASE TONE 혼합을 권장합니다.",
   "toneCode": "9-35",
   "codes": [
    "9-35"
   ],
   "levels": [],
   "repCode": "9-35",
   "repHex": "#30253B",
   "repRatio": null
  },
  {
   "id": "BLACK",
   "line": "vivid",
   "name": "블랙",
   "hint": "깔끔한 정석 블랙",
   "pigments": {
    "black": 100
   },
   "shades": [],
   "tintLevel": 3,
   "code": "Black",
   "tone": "neutral",
   "neutralize": false,
   "partnerBase": "B-NB",
   "desc": "깔끔한 정석 블랙. 자연스러운 새치 커버와 블랙 톤다운에 사용합니다.",
   "tips": [
    "BLACK 100 — 블랙 단독",
    "BLACK 80 + Blue Black 20 — 소프트 블랙"
   ],
   "caution": "새치가 많은 모발은 커버력을 위해 BASE TONE 혼합을 권장합니다.",
   "toneCode": "Black",
   "codes": [
    "Black"
   ],
   "levels": [],
   "repCode": "Black",
   "repHex": "#1D1A15",
   "repRatio": null
  }
 ],
 "skus": [
  {
   "code": "B3-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 3,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#1B1309",
   "w": 201,
   "h": 115
  },
  {
   "code": "B4-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 4,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#342519",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 5,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3E3028",
   "w": 201,
   "h": 115
  },
  {
   "code": "B6-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 6,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#4C3B31",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 7,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#5D493C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B8-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 8,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#715A4B",
   "w": 201,
   "h": 115
  },
  {
   "code": "B9-NB",
   "toneId": "B-NB",
   "line": "base",
   "level": 9,
   "name": "브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#8D6E53",
   "w": 201,
   "h": 115
  },
  {
   "code": "B4-GB",
   "toneId": "B-GB",
   "line": "base",
   "level": 4,
   "name": "골드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#393028",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-GB",
   "toneId": "B-GB",
   "line": "base",
   "level": 5,
   "name": "골드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3F352C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B6-GB",
   "toneId": "B-GB",
   "line": "base",
   "level": 6,
   "name": "골드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#483D33",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-GB",
   "toneId": "B-GB",
   "line": "base",
   "level": 7,
   "name": "골드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#54473B",
   "w": 201,
   "h": 115
  },
  {
   "code": "B8-GB",
   "toneId": "B-GB",
   "line": "base",
   "level": 8,
   "name": "골드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#6A5A4B",
   "w": 201,
   "h": 115
  },
  {
   "code": "B3-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 3,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#181409",
   "w": 201,
   "h": 115
  },
  {
   "code": "B4-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 4,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#37332C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 5,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3D3731",
   "w": 201,
   "h": 115
  },
  {
   "code": "B6-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 6,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#433D36",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 7,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#4B443C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B8-OB",
   "toneId": "B-OB",
   "line": "base",
   "level": 8,
   "name": "올리브 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#554E45",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-ID",
   "toneId": "B-ID",
   "line": "base",
   "level": 5,
   "name": "인디고 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#383A3C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-ID",
   "toneId": "B-ID",
   "line": "base",
   "level": 7,
   "name": "인디고 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#626B77",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-FG",
   "toneId": "B-FG",
   "line": "base",
   "level": 5,
   "name": "포기 그레이 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3D312B",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-FG",
   "toneId": "B-FG",
   "line": "base",
   "level": 7,
   "name": "포기 그레이 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#624D47",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-MG",
   "toneId": "B-MG",
   "line": "base",
   "level": 5,
   "name": "모스 그린 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#403B2C",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-MG",
   "toneId": "B-MG",
   "line": "base",
   "level": 7,
   "name": "모스 그린 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#554935",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-RS",
   "toneId": "B-RS",
   "line": "base",
   "level": 5,
   "name": "로즈 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3D2824",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-RS",
   "toneId": "B-RS",
   "line": "base",
   "level": 7,
   "name": "로즈 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#5C3430",
   "w": 201,
   "h": 115
  },
  {
   "code": "B5-VR",
   "toneId": "B-VR",
   "line": "base",
   "level": 5,
   "name": "벨벳 레드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#412F38",
   "w": 201,
   "h": 115
  },
  {
   "code": "B7-VR",
   "toneId": "B-VR",
   "line": "base",
   "level": 7,
   "name": "벨벳 레드 브라운",
   "chartHair": "새치 30%",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#6E4763",
   "w": 201,
   "h": 115
  },
  {
   "code": "5-CB",
   "toneId": "CB",
   "line": "fashion",
   "level": 5,
   "name": "카라멜 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#644536",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-CB",
   "toneId": "CB",
   "line": "fashion",
   "level": 7,
   "name": "카라멜 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#815B45",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-CB",
   "toneId": "CB",
   "line": "fashion",
   "level": 9,
   "name": "카라멜 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#97694C",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-CB",
   "toneId": "CB",
   "line": "fashion",
   "level": 11,
   "name": "카라멜 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#CD9D85",
   "w": 167,
   "h": 115
  },
  {
   "code": "5-MB",
   "toneId": "MB",
   "line": "fashion",
   "level": 5,
   "name": "뮤트 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#5C4B38",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-MB",
   "toneId": "MB",
   "line": "fashion",
   "level": 7,
   "name": "뮤트 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#836D56",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-MB",
   "toneId": "MB",
   "line": "fashion",
   "level": 9,
   "name": "뮤트 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#A18C73",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-MB",
   "toneId": "MB",
   "line": "fashion",
   "level": 11,
   "name": "뮤트 브라운",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#AC9880",
   "w": 167,
   "h": 115
  },
  {
   "code": "5-10",
   "toneId": "10",
   "line": "fashion",
   "level": 5,
   "name": "인디고",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#47527D",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-10",
   "toneId": "10",
   "line": "fashion",
   "level": 7,
   "name": "인디고",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#6B7EA7",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-10",
   "toneId": "10",
   "line": "fashion",
   "level": 9,
   "name": "인디고",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#8093B9",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-10",
   "toneId": "10",
   "line": "fashion",
   "level": 11,
   "name": "인디고",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#9FABC7",
   "w": 167,
   "h": 115
  },
  {
   "code": "13-10",
   "toneId": "10",
   "line": "fashion",
   "level": 13,
   "name": "인디고",
   "chartHair": "틴트 헤어",
   "ratio": "1:3",
   "ratioNote": null,
   "hex": "#BBC3DA",
   "w": 167,
   "h": 115
  },
  {
   "code": "5-11",
   "toneId": "11",
   "line": "fashion",
   "level": 5,
   "name": "스톤 그레이",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#3E413B",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-11",
   "toneId": "11",
   "line": "fashion",
   "level": 7,
   "name": "스톤 그레이",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#62645D",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-11",
   "toneId": "11",
   "line": "fashion",
   "level": 9,
   "name": "스톤 그레이",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#85857F",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-12",
   "toneId": "12",
   "line": "fashion",
   "level": 7,
   "name": "플래티넘",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#8784A8",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-12",
   "toneId": "12",
   "line": "fashion",
   "level": 9,
   "name": "플래티넘",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#A09DBE",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-12",
   "toneId": "12",
   "line": "fashion",
   "level": 11,
   "name": "플래티넘",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#C5C3D9",
   "w": 167,
   "h": 115
  },
  {
   "code": "5-13",
   "toneId": "13",
   "line": "fashion",
   "level": 5,
   "name": "포기 그레이지",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#66504A",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-13",
   "toneId": "13",
   "line": "fashion",
   "level": 7,
   "name": "포기 그레이지",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#856B65",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-13",
   "toneId": "13",
   "line": "fashion",
   "level": 9,
   "name": "포기 그레이지",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#A18982",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-13",
   "toneId": "13",
   "line": "fashion",
   "level": 11,
   "name": "포기 그레이지",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#B39D96",
   "w": 167,
   "h": 115
  },
  {
   "code": "13-13",
   "toneId": "13",
   "line": "fashion",
   "level": 13,
   "name": "포기 그레이지",
   "chartHair": "틴트 헤어",
   "ratio": "1:3",
   "ratioNote": null,
   "hex": "#C2AEA8",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-20",
   "toneId": "20",
   "line": "fashion",
   "level": 7,
   "name": "모스 그린",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#527D72",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-20",
   "toneId": "20",
   "line": "fashion",
   "level": 9,
   "name": "모스 그린",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#6D8C7F",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-20",
   "toneId": "20",
   "line": "fashion",
   "level": 11,
   "name": "모스 그린",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#8EA59C",
   "w": 167,
   "h": 115
  },
  {
   "code": "13-20",
   "toneId": "20",
   "line": "fashion",
   "level": 13,
   "name": "모스 그린",
   "chartHair": "틴트 헤어",
   "ratio": "1:3",
   "ratioNote": null,
   "hex": "#A1B6AF",
   "w": 167,
   "h": 115
  },
  {
   "code": "5-55",
   "toneId": "55",
   "line": "fashion",
   "level": 5,
   "name": "벨벳 레드",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#572C31",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-55",
   "toneId": "55",
   "line": "fashion",
   "level": 7,
   "name": "벨벳 레드",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#973F53",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-55",
   "toneId": "55",
   "line": "fashion",
   "level": 9,
   "name": "벨벳 레드",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#B7536F",
   "w": 167,
   "h": 115
  },
  {
   "code": "7-60",
   "toneId": "60",
   "line": "fashion",
   "level": 7,
   "name": "미스틱 퍼플",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#675976",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-60",
   "toneId": "60",
   "line": "fashion",
   "level": 9,
   "name": "미스틱 퍼플",
   "chartHair": "틴트 헤어",
   "ratio": "1:1",
   "ratioNote": null,
   "hex": "#91849D",
   "w": 167,
   "h": 115
  },
  {
   "code": "11-60",
   "toneId": "60",
   "line": "fashion",
   "level": 11,
   "name": "미스틱 퍼플",
   "chartHair": "틴트 헤어",
   "ratio": "1:2",
   "ratioNote": null,
   "hex": "#B2A7BD",
   "w": 167,
   "h": 115
  },
  {
   "code": "CL13",
   "toneId": "CL13",
   "line": "fashion",
   "level": 13,
   "name": "클리어13",
   "chartHair": "틴트 헤어",
   "ratio": "1:3",
   "ratioNote": null,
   "hex": "#B58240",
   "w": 167,
   "h": 115
  },
  {
   "code": "9-31",
   "toneId": "Smoke",
   "line": "vivid",
   "level": null,
   "name": "스모크",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#3A342E",
   "w": 201,
   "h": 115
  },
  {
   "code": "9-32",
   "toneId": "BLUE",
   "line": "vivid",
   "level": null,
   "name": "블루",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#3B2E55",
   "w": 201,
   "h": 115
  },
  {
   "code": "9-33",
   "toneId": "Violet",
   "line": "vivid",
   "level": null,
   "name": "바이올렛",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#522E5E",
   "w": 201,
   "h": 115
  },
  {
   "code": "9-34",
   "toneId": "Red",
   "line": "vivid",
   "level": null,
   "name": "레드",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#BC1C1D",
   "w": 201,
   "h": 115
  },
  {
   "code": "9-35",
   "toneId": "Blue Black",
   "line": "vivid",
   "level": null,
   "name": "블루블랙",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#30253B",
   "w": 201,
   "h": 115
  },
  {
   "code": "Black",
   "toneId": "BLACK",
   "line": "vivid",
   "level": null,
   "name": "블랙",
   "chartHair": "틴트 헤어",
   "ratio": null,
   "ratioNote": "카탈로그에 비비드 전용 비율 표기 없음: 제조사 확인 필요",
   "hex": "#1D1A15",
   "w": 201,
   "h": 115
  }
 ],
 "presets": [
  {
   "id": "ash",
   "name": "애쉬그레이",
   "productId": "11"
  },
  {
   "id": "cool-silver",
   "name": "쿨실버브라운",
   "productId": "B-FG"
  },
  {
   "id": "olive",
   "name": "올리브카키",
   "productId": "B-OB"
  },
  {
   "id": "rose",
   "name": "로즈브라운",
   "productId": "B-RS"
  },
  {
   "id": "blueblack",
   "name": "블루블랙",
   "productId": "Blue Black"
  },
  {
   "id": "violetred",
   "name": "바이올렛레드",
   "productId": "B-VR"
  },
  {
   "id": "tonedown",
   "name": "톤다운 내추럴",
   "productId": "B-NB"
  }
 ]
};
