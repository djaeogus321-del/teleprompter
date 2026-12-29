#!/usr/bin/env python3
"""VENEL 스와치 1초 교체 도구 — assets/models/{코드}.jpg 로 일괄 덮어쓰기.

사용법:
    python3 tools/sync_models.py <폴더 또는 ZIP 경로>

지원하는 원본 구조 (어느 쪽이든 코드만 맞으면 인식):
    - swatches/base/B9-NB.jpg, swatches/fashion/11-13.jpg, swatches/vivid/9-31.jpg  (피클3 HQ ZIP 구조)
    - 69개 {코드}.jpg 평면 폴더
    - assets/models/{코드}.jpg

- 비율을 자르지 않음 (가로형 스와치 그대로 복사)
- 69개 공식 코드와 대조해 누락/초과를 알려 줌
"""
import json
import os
import shutil
import sys
import tempfile
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "models")
DATA = os.path.join(ROOT, "data.js")


def official_codes():
    raw = open(DATA, encoding="utf-8").read()
    start = raw.index("{")
    end = raw.rindex("}") + 1
    data = json.loads(raw[start:end])
    return [s["code"] for s in data["skus"]]


def collect(src):
    """src(폴더) 안에서 코드별 jpg 경로 수집."""
    found = {}
    for dirpath, _dirs, files in os.walk(src):
        for f in files:
            if not f.lower().endswith((".jpg", ".jpeg")):
                continue
            stem = os.path.splitext(f)[0]
            # 소문자 폴더(vivid) 안의 Black.jpg 등 그대로 매칭
            found.setdefault(stem, os.path.join(dirpath, f))
    return found


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src = os.path.abspath(sys.argv[1])
    tmp = None
    if os.path.isfile(src) and src.lower().endswith(".zip"):
        tmp = tempfile.mkdtemp(prefix="venel_sw_")
        with zipfile.ZipFile(src) as z:
            z.extractall(tmp)
        src = tmp
    if not os.path.isdir(src):
        print("폴더 또는 ZIP 이 아니에요:", src)
        sys.exit(1)

    codes = official_codes()
    found = collect(src)
    hit, miss = 0, []
    for code in codes:
        p = found.get(code)
        if not p:
            miss.append(code)
            continue
        os.makedirs(OUT, exist_ok=True)
        shutil.copyfile(p, os.path.join(OUT, code + ".jpg"))
        hit += 1
    extra = sorted(set(found) - set(codes))
    print(f"✔ 교체 완료: {hit}/{len(codes)} → {OUT}")
    if miss:
        print("  누락(기존 파일 유지):", ", ".join(miss))
    if extra:
        print("  공식 69코드에 없는 파일(무시):", ", ".join(extra[:20]))
    if tmp:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
