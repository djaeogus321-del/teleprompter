# assets/models/ — 실물 모발 스와치 69호수 (교체 규칙)

VENEL 공식 컬러차트 카탈로그 PDF(**PDF 8쪽 = 인쇄 05쪽 BASE+VIVID / PDF 9쪽 = 인쇄 06쪽 FASHION**)에서
잘라낸 **실물 모발 스와치**입니다. (`@피클 3` HQ 크롭 ZIP `venel_swatches_hq.zip` → 그대로 인계)

## 파일명 규칙 (1초 교체)

**`assets/models/{코드}.jpg`** — 카탈로그 인쇄 코드 그대로. 69개.

| 라인 | 파일명 예 | 개수 |
|---|---|---|
| BASE TONE | `B3-NB.jpg` … `B9-NB.jpg`, `B4-GB.jpg` … `B8-GB.jpg`, `B3-OB.jpg` … `B8-OB.jpg`, `B5/B7-ID·FG·MG·RS·VR.jpg` | 28 (출시 호수만) |
| FASHION TONE | `5-CB.jpg` … `11-CB.jpg` (CB·MB 5·7·9·11), `5/7/9/11/13-10·13.jpg`, `5/7/9-11.jpg`, `7/9/11-12.jpg`, `7/9/11/13-20.jpg`, `5/7/9-55.jpg`, `7/9/11-60.jpg`, `CL13.jpg` | 35 (홀수 레벨만) |
| VIVID TONE | `9-31.jpg`(스모크) `9-32.jpg`(블루) `9-33.jpg`(바이올렛) `9-34.jpg`(레드) `9-35.jpg`(블루블랙) `Black.jpg` | 6 |

- 코드 ↔ 톤·레벨 매핑은 `data.js` 의 `skus[]` 와 1:1 (출처: `venel_products.json`).
- 앱의 `onerror` 폴백: 파일이 없거나 깨지면 `.swatch.is-fallback` → 스와치 평균색 그라데이션으로 대체(깨진 이미지 아이콘 없음).

## 교체 방법 (고해상도 ZIP 받았을 때)

```bash
python3 tools/sync_models.py ~/Downloads/venel_swatches_hq   # 폴더
python3 tools/sync_models.py ~/Downloads/venel_swatches_hq.zip # ZIP 도 가능
```

- `swatches/{base,fashion,vivid}/{코드}.jpg` 또는 `{코드}.jpg` 를 찾아 **`assets/models/{코드}.jpg` 로 덮어쓰기**만 합니다.
- **비율은 자르지 않습니다** — 카탈로그 스와치는 가로형(BASE/VIVID 201×115, FASHION 167×115)이고,
  앱 UI 슬롯도 가로 비율(`16/10` · `aspect-ratio`)로 맞춰져 있어요.
- 69개 코드 누락 여부를 검사해서 알려 줍니다. → 교체 후 `python3 tools/verify.py` 로 재검수.

## 해상도 주의

PDF에 심긴 원본이 소형(유효 106~128 × 74px, `B3-OB`만 52×27px)이라 **모바일 카드 크기까지가 적정**입니다.
상세 모달도 큰 가로 카드(≈340px)까지만 쓰고 **풀스크린 확대는 하지 않습니다.**
