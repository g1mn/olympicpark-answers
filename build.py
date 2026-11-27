#!/usr/bin/env python3
"""Build site/index.html from KSPO&CO open data CSVs (data.go.kr file data, cp949 or utf-8).

  build.py DATA_DIR    expects 15089962.csv (FAQ), 15090715.csv (Olympic Park hot news), 15098997.csv (sports centre events)

The page is one static file, so it can be served for free (GitHub Pages) until 2028 as the contest pledge asks.
"""
import csv
import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = {
    "15089962": "한국체육산업개발_자주 묻는 질문정보",
    "15090715": "한국체육산업개발_올림픽공원 핫뉴스 정보",
    "15098997": "한국체육산업개발_스포츠센터 이벤트 정보",
}


def rows(path):
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "cp949"):
        try:
            return list(csv.DictReader(raw.decode(enc).splitlines()))
        except UnicodeDecodeError:
            continue
    raise ValueError(path)


def clean(s):
    return " ".join(str(s or "").split())


def load(data):
    docs = []
    for r in rows(data / "15089962.csv"):
        docs.append({"kind": "faq", "src": "15089962", "id": clean(r["일련번호"]), "place": clean(r["카테고리"]),
                     "title": clean(r["제목"]), "body": clean(r["내용"]), "reg": clean(r["등록일"])})
    for r in rows(data / "15090715.csv"):
        docs.append({"kind": "news", "src": "15090715", "id": clean(r["핫뉴스번호"]), "place": "올림픽공원",
                     "title": clean(r["제목"]), "start": clean(r["시작일"]), "end": clean(r["종료일"]),
                     "url": clean(r["홈페이지 주소"]), "reg": clean(r["등록일"])})
    for r in rows(data / "15098997.csv"):
        docs.append({"kind": "event", "src": "15098997", "id": clean(r["이벤트 일련번호"]), "place": clean(r["스포츠센터"]),
                     "title": clean(r["제목"]), "start": clean(r["시작일"]), "end": clean(r["종료일"]),
                     "url": clean(r["홈페이지링크"]), "reg": clean(r["등록일"])})
    return docs


def main(data):
    docs = load(Path(data))
    meta = {"built": date.today().isoformat(), "sources": SOURCES,
            "counts": {k: sum(d["src"] == k for d in docs) for k in SOURCES},
            "latest": {k: max((d["reg"] for d in docs if d["src"] == k), default="") for k in SOURCES}}
    js = (HERE / "src/search.js").read_text(encoding="utf-8").replace("export function", "function")
    page = (HERE / "src/template.html").read_text(encoding="utf-8")
    page = page.replace("/*DATA*/", "const DOCS = " + json.dumps(docs, ensure_ascii=False) + ";\nconst META = " + json.dumps(meta, ensure_ascii=False) + ";")
    page = page.replace("/*SEARCH*/", js)
    (HERE / "site").mkdir(exist_ok=True)
    (HERE / "site/index.html").write_text(page, encoding="utf-8")
    (HERE / "site/docs.json").write_text(json.dumps(docs, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"docs": len(docs), **meta["counts"], "latest": meta["latest"]}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else HERE.parent / "data")
