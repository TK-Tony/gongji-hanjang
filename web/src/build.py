#!/usr/bin/env python3
"""ui.html + ui.css + engine.js + sample.js + ui.js + 혜택 JSON → index.html 한 파일.

혜택은 ../benefits/*.json 이 있으면 그것을, 없으면 ../../skill/benefits.json을 쓴다.
python3 build.py              실제 혜택으로 index.html
python3 build.py --fixtures   fixtures/의 더미 혜택으로 dist/index.fixtures.html (화면 점검용)
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIX = "--fixtures" in sys.argv
PACKED = not (HERE.parent / "benefits").is_dir()  # 공개 꾸러미: web/src/build.py → web/index.html
SRC = HERE / "fixtures" if FIX else HERE.parents[1] / "skill" / "benefits.json" if PACKED else HERE.parent / "benefits"
OUT = HERE / "dist" / "index.fixtures.html" if FIX else HERE.parent / "index.html" if PACKED else HERE / "dist" / "index.html"

sys.dont_write_bytecode = True
sys.path.insert(0, str((HERE.parents[1] if PACKED else HERE.parent) / "skill" / "scripts"))
from gongji import benefit_problems, check_benefits, is_date  # 형식 검사는 판정 스크립트와 같은 것을 쓴다

CATS = {"국가장학", "재단장학", "교내", "청년지원", "지역", "창업·교육"}


def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def tidy(b):
    """판정에는 상관없지만 고치면 좋은 문제."""
    warn = []
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", b["id"]):
        warn.append("id는 영문 소문자·숫자·하이픈")
    if b.get("category") not in CATS:
        warn.append(f"모르는 category {b.get('category')!r}")
    if not b.get("one_line"):
        warn.append("one_line 없음")
    if b["get"].get("type") not in {"돈", "학점", "교육", "현물·할인", "기타"}:
        warn.append(f"모르는 get.type {b['get'].get('type')!r}")
    if b["get"].get("krw_max") is not None and not num(b["get"]["krw_max"]):
        warn.append("krw_max가 숫자가 아님")
    a = b["apply"]
    if is_date(a.get("start")) and is_date(a.get("end")) and a["start"] > a["end"]:
        warn.append("신청 시작이 마감보다 늦음")
    if a.get("basis") is None:
        warn.append("apply.basis 없음")
    if b.get("verified") not in {"official-text", "secondary", "image-only"}:
        warn.append(f"모르는 verified {b.get('verified')!r}")
    if not b.get("sources"):
        warn.append("sources 없음")
    for s in b.get("sources") or []:
        if not isinstance(s, dict) or not re.match(r"https?://", str(s.get("url", ""))):
            warn.append("출처 url이 http(s)가 아님")
    return warn


def load():
    items, problems, stop = [], 0, []
    for path in sorted(SRC.glob("*.json")) if SRC.is_dir() else [SRC]:
        try:
            data = json.loads(path.read_text(encoding="utf-8-sig"))
        except (ValueError, OSError) as e:
            stop.append(f"{path.name}: 읽지 못함 ({e})"); continue
        if isinstance(data, dict):
            data = data.get("benefits", [data])
        for b in data:
            if not benefit_problems(b):
                for m in tidy(b):
                    print(f"  문제  {path.name} / {b['id']}: {m}"); problems += 1
            items.append(b)
    items, warns = check_benefits(items)
    stop += warns
    if stop:
        sys.exit("혜택 목록에 고칠 것이 있어 멈췄어요. 고친 뒤 다시 실행해 주세요.\n- " + "\n- ".join(stop))
    for b in items:  # 내부 메모(notes, checked)는 배포 파일에 넣지 않는다
        b["sources"] = [s for s in b["sources"] if isinstance(s, dict)]
    return [{k: v for k, v in b.items() if k not in ("notes", "checked")} for b in items], problems


def main():
    items, problems = load()
    read = lambda n: (HERE / n).read_text(encoding="utf-8")
    parts = {
        "/*GJ:CSS*/": read("ui.css"), "/*GJ:ENGINE*/": read("engine.js"), "/*GJ:SAMPLE*/": read("sample.js"), "/*GJ:UI*/": read("ui.js"),
        "/*GJ:BENEFITS*/": json.dumps(items, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"),
    }
    html = read("ui.html")
    for mark, body in parts.items():
        if html.count(mark) != 1:
            sys.exit(f"ui.html에 {mark} 자리가 하나 있어야 해요")
        if re.search(r"</(script|style)", body, re.I):
            sys.exit(f"{mark} 안에 닫는 태그가 있어 넣을 수 없어요")
    html = re.sub("|".join(re.escape(m) for m in parts), lambda m: parts[m.group()], html)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"{OUT}  혜택 {len(items)}개, 문제 {problems}건, {len(html.encode()) / 1024:.0f} KB")


main()
