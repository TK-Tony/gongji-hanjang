#!/usr/bin/env python3
"""engine.js와 gongji.py가 똑같은 답을 내는지 대조한다. 다른 곳이 0이어야 한다.

  python crosscheck.py [카톡.txt ...] [--profiles 50] [--seed 20261226]

카톡 파일 내용은 임시 폴더에서만 쓰고 지운다. 다른 곳이 나와도 본문은 출력하지 않는다."""
import argparse
import json
import random
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = next(d for d in (HERE.parent / "skill", HERE.parent) if (d / "scripts" / "gongji.py").exists())  # 공개 꾸러미의 tests/ 또는 작업 폴더의 skill/tests/
ENGINE = next(f for f in (HERE.parent / "web/src/engine.js", HERE.parents[1] / "app/engine.js") if f.exists())
sys.path.insert(0, str(SKILL / "scripts"))
import gongji as G

ap = argparse.ArgumentParser()
ap.add_argument("files", nargs="*")
ap.add_argument("--profiles", type=int, default=50)
ap.add_argument("--seed", type=int, default=20261226)
a = ap.parse_args()
R = random.Random(a.seed)
NOWS = ["2026-12-26T12:00", "2026-12-26T00:00", "2026-12-31T23:59", "2027-01-07T18:00", "2027-01-07T18:01", "2027-03-02T09:30", "2026-12-25T15:00:00Z"]


def rand_date(lo, hi):
    return G.add_days(lo, R.randint(0, G.diff_days(hi, lo)))


def rand_profile():
    full = {"birth_date": rand_date("1985-01-01", "2009-12-31"), "nationality": R.choice(["KR", "KR", "foreign"]), "semesters_completed": R.randint(0, 9), "next_year": R.randint(1, 5),
            "college": R.choice(["공과대학", "인문대학", "자유전공학부"]), "department": R.choice(["컴퓨터공학부", "컴퓨터공학과", "국어국문학과", "경제학부"]),
            "gpa_total": R.choice([2, 2.99, 3, 3.0, 3.3, 3.5, 4.3]), "last_gpa": R.choice([1.7, 2.4, 3.0, 3.31, 4]), "last_score100": R.choice([70, 79.9, 80, 92.5]), "last_credits": R.choice([0, 9, 12, 15, 18]),
            "income_bracket": R.randint(0, 10), "sido": R.choice(["서울", "서울특별시", "경기", "경기도", "부산"]), "sigungu": R.choice(["관악구", "수원시"]), "interests": R.sample(list(G.INTEREST), R.randint(0, 3)),
            **{k: R.choice(v) for k, v in G.ENUM.items() if k != "nationality"}, **{k: R.random() < 0.5 for k in G.BOOL}}
    keep = R.choice([0, 0.4, 0.8, 1])
    return {k: v if R.random() < keep else None for k, v in full.items() if R.random() < 0.95}


def rand_rule(lines):
    f = R.choice(list(G.FIELDS) + ["shoe"])
    v = R.choice([3, 3.0, "3", 0, None, "", "삼", True, "학부", "재학", "서울", "KR", ["재학", "휴학"], ["석사", "박사"], [19, 34], ["1992-01-01", "2008-12-31"], [], [2.5, None], "컴퓨터공학과", "2000-01-01"])
    return {"field": f, "op": R.choice(G.OPS + ["<="]), "value": v, **({"unless": R.choice([{"field": "disabled", "op": "is_true"}, {"field": "next_year", "op": "eq", "value": 1}, {"field": "x"}, None, "x"])} if R.random() < 0.3 else {}), "as_of": R.choice([None, None, "2026-12-01", "x"]), "label": R.choice(["조건 하나", "", None, "조건 둘"]), "quote": R.choice([R.choice(lines), R.choice(lines)[2:9], "원문에 없는 문장이에요", None])}


def rand_answer(i, lines):
    pick = lambda *v: R.choice(v)
    dl = rand_date("2026-12-15", "2027-02-10")
    kr = "%d월 %d일" % tuple(map(int, dl.split("-")[1:]))
    return {"id": "N%03d" % i, "title": pick("가 모집", " 나, 다; 안내\\ ", None, "AI 창업 공모전"), "kind": pick(*G.KINDS, "행사 안내", None), "action": pick("신청", "신청", "null", None), "deadline": pick(dl, dl, None, "2027-02-30"),
            "deadline_time": pick(None, "18:00", "9:05", "24:00", "23:59", "25:00", "18:00:00"), "deadline_quote": pick(R.choice(lines), kr + "까지", kr, None, kr + " 24시"), "event_start": pick(None, rand_date("2026-12-01", "2027-01-20")), "event_end": pick(None, None, rand_date("2026-12-20", "2027-01-20")),
            "get": pick("돈", None, 3), "cost": pick("", "만원"), "must_do": pick([], ["서류", None, "없음"], "하나", None), "rules": [rand_rule(lines) for _ in range(R.randint(0, 3))], "manual_checks": pick([], ["들었나요?"], ["들었나요?", "맞나요?"], [{"q": "맞나요?", "ok": False}, {"q": "들었나요?"}, {"ok": False}, ["x"]], "들었나요?", {"q": "들었나요?", "ok": False}),
            "links": pick([], ["https://example.com/a"], R.choice(lines).split()[:1], ["javascript:alert(1)"]), "summary": "한 문장", "extra": 1}


benefits = json.loads((SKILL / "benefits.json").read_text(encoding="utf-8-sig"))
ANS = [G.check_of(d)[0] for b in benefits for d in (b.get("manual_checks") or [])] + ["들었나요?", "맞나요?", "‘조건 하나’ 조건에 맞나요?", "지금 신청을 받고 있는지 신청처에서 확인했나요?", "작년 일정으로는 지금이 신청 기간이에요. 올해도 열렸는지 확인했나요?", "마감일이 적힌 문장을 GPT가 옮기지 않았어요. 원문에서 마감일을 확인했나요?"]
rand_answers = lambda: {q: R.random() < 0.7 for q in ANS if R.random() < R.choice([0, 0.3, 0.9])}
profiles = [{"profile": rand_profile(), "now": R.choice(NOWS), "answers": rand_answers()} for _ in range(a.profiles)]

# 지어낸 글: 형식·개인정보·잡담의 까다로운 꼴
B = "[예시] 겨울 모임 %s 모집\n안녕하세요, 예시 학생회입니다.\n매주 수요일 저녁에 모여 책을 읽고 이야기합니다. 대상은 학부 재학생이고 신청은 12월 28일(월)까지입니다.\nhttps://example.com/%s"
heads = lambda msgs: "--------------- 2026년 12월 20일 일요일 ---------------\r\n" + "\r\n".join("[%s] [오후 %d:%02d] %s" % m for m in msgs)
texts = [
    heads([("학생회", 1, 0, B % ("1편", "a")), ("학생회", 1, 1, B % ("2편", "a")), ("학생회", 1, 2, "환불은 12/20까지 가능해요."), ("학생 1", 1, 3, "혹시 휴학생도 되나요?"), ("학생회", 1, 9, "https://example.com/late"), ("홍길동 24", 2, 0, "[겨울 코딩 캠프 모집]"), ("홍길동 24", 2, 1, "방학 동안 파이썬을 배웁니다 https://bit.ly/abc 홍길동에게 물어보세요"),
           ("학생회", 3, 0, B % ("4편", "b")), ("학생회", 3, 1, "[Winter Club] We meet every Wednesday at 7 pm to read books together. Apply by Dec 28. https://example.com/b"), ("학생회", 4, 0, "파일: 신청서.hwp"), ("학생회", 4, 1, "‼️오늘까지 연장 모집‼️\n" + B % ("4편", "b"))]),
    "2026년 12월 23일 오후 2:20, 홍길동 : " + B % ("", "c") + "\n2026년 12월 23일 오후 2:20\n2026년 12월 23일 오후 2:21, 가나다님이 라마바님, 사아자님을 초대했습니다.\n2026년 12월 23일 오전 12:21, 가 : 사진 3장",
    "2026. 12. 23. 오후 2:20, 가 : 나\u2028다\r\r\n라\x08마\u00a0바\n\n2026. 1. 3. 14:05: 다 : " + "가" * 58 + "📢",
    'Date,User,Message\n2026-12-23 14:20:01,"가나다","첫, 줄\n""둘째"""\n2026-12-23 14:20:01,b,c,d',
    "담당자: 예시국 국장단 홍길동, 김철수 / 부국장 이영희\n문의 : 행사팀장 이용수 (010-1234-5678), 김철수부장 010.1234.5678\n담당 조교 최민수 +82 10-1234-5678\n학번 2020-12345 예시은행 123-456-789012 예금주 김영희\n02-880-1234 / 문의: 이메일 / 담당: 유학생 / 김영희입니다\n---\n둘째 글\n====\n셋째 글은 https://www.example.com/x#top 링크가 있어요",
    "", "그냥 한 줄",
    # 영어 내보내기
    "Talk with KakaoTalk\r\n--------------- Wednesday, December 23, 2026 ---------------\r\n[Jane Doe] [2:20 PM] " + B % ("", "e") + "\r\n[Jane Doe] [12:05 AM] Photo\r\n홍길동 joined this chatroom.\r\n[홍길동] [9:01\u202fam] 튜터 모집합니다\r\n[홍길동] [9:03 AM] 12월 28일까지 신청해 주세요",
    "December 20, 2026 at 9:00 AM, Jane Doe : " + B % ("", "f") + "\nDecember 20, 2026 at 9:01 PM, 홍길동 left this chatroom.\nDec 21, 2026 12:00 PM, 가 : 설문은 오늘까지예요\nDec 21, 2026, 14:00, 나 : 신청 어디서 해요?\nWednesday, December 23, 2026\nFoo 23, 2026 1:00 PM, 가 : 나",
    # 짧은 공지와 잡담, 제목과 본문
    heads([("학생회", 1, 0, "[튜터 모집]"), ("학생회", 1, 2, "12월 28일까지 구글폼으로 신청해 주세요."), ("학생 1", 1, 3, "신청 어디서 해요?"), ("학생 2", 1, 4, "저 오늘 신청했어요"), ("학생회", 2, 0, "[설문] 만족도 설문, 오늘 자정 마감"), ("학생회", 2, 1, "[모집] 부원 모집 12/30까지"), ("학생회", 2, 3, "신청 기간은 12/31까지로 변경"), ("학생회", 3, 0, "톡게시판 '투표 종료': 회장 투표(12/1)"), ("학생회", 3, 9, "겨울 캠프 신청"), ("학생회", 3, 12, "https://example.com/camp")]),
    # 개인정보
    "０１０－１２３４－５６７８ 010 12 34 56 78 / 𝟎𝟏𝟎.𝟏𝟐𝟑𝟒.𝟓𝟔𝟕𝟖 (010) 1234-5678 +82 10 12 34 56 78 2026. 12. 28. 010-12",
    "선정자: 김민수, 이영희는 월요일에 와 주세요\n합격자 명단\n1. 컴퓨터공학부 김민수(24)\n2. 박서준\n\n당첨자 발표: 금요일, 문자로\n대표 이미지, 안내문\n대표 김민수, 이준은\n담당자: 신분증\n문의: Jane Doe, John A. Smith / Contact: Student Affairs / Contact: Minsu KIM (Office)\nSeokhun Oh (010-1234-5678) 합격자 남궁민수와 이영희\n합격자 김민수 이영희",
]
notices, cur = [], [t.split("\n") for t in (B % ("", "a"), texts[4], "신청: 12.20~29 (24시)\n‘26.12.29’\n12/29 자정까지\n2026. 12. 29.(화) 18:00\n만 34세 이하 학부 재학생")]
# 마감 문장: 날짜·요일·시각·상대 날짜를 섞는다
QD = ["12/29", "12월 29일", "12.29.(화)", "12/29(수)", "2026.12.29", "2025. 12. 29.(월)", "26.12.29", "오늘", "내일(일)", "금일", "당일", "행사 당일", "이번 주 금요일", "다음 주 월요일", "12/20~29", "12/20(일) ~ 1/5(화)", "2026.12.20 ~ 1.5", "Dec 29, 2026", "December 29", "2/29", "１２／２９", "3.5/4.3", "", "내일배움카드", "오늘부터 12/29"]
QT = ["", "", " 18:00", " 오후 6시", " 6시", " 정오", " 자정", " 24:00", " 24시", " 00:00", " 23:59", " 17:30~19:00", " 밤 12시", " 오전 9시 30분", " 6 PM", " 11:59 p.m.", " 10:00 ~ 소진 시", " 72시간", " 저녁 7시 반", " 25:00"]
quote = lambda: R.choice(["신청: ", "", "마감 ", "18:00 마감, "]) + R.choice(QD) + R.choice(QT) + R.choice(["까지", "", " 제출", "까지 접수", " 발표 1/10 14:00"])
marks = [[quote(), R.choice(["2026-12-29", "2026-12-30", "2025-12-29", "2027-12-29", "2026-12-26", "2026-12-27", "2027-01-05", "2027-01-01", "2026-12-28", "2028-02-29", "2026-12-25"]), R.choice([None, None, "18:00", "06:00", "12:00", "23:59", "24:00", "00:00", "19:00", "09:30"]),
          R.choice([["2026-12-26"], ["2026-12-26"], ["2026-12-27"], ["2026-12-30"], [], ["2026-12-20", "2026-12-27"], ["2027-01-02"]])] for _ in range(20000)]
broken = []
for _ in range(300):
    b = json.loads(json.dumps(R.choice(benefits)))
    k = R.randint(0, 12)
    if k < 6:
        b["rules"] = [R.choice([rand_rule(["가나다"]), {**rand_rule(["가나다"]), "label": "가", "quote": "나"}, "x"]) for _ in range(R.randint(1, 3))]
    elif k == 6:
        b["apply"][R.choice(["start", "end", "end_time", "status", "basis"])] = R.choice(["2026-13-01", "x", None, 3])
    elif k == 7:
        b[R.choice(["id", "name", "apply", "get", "rules", "manual_checks"])] = R.choice([None, "", {}, [], "x"])
    elif k == 8:
        b["manual_checks"] = R.choice([[{"q": "맞나요?", "ok": False}], [{"q": ""}], [3], [{"q": "가?", "ok": 0}]])
    broken.append(b)
broken += ["x", None, []]
for k in range(400):
    lines = R.choice(cur)
    batch = [rand_answer(i, [l for l in lines if l.strip()]) for i in range(1, R.randint(2, 5))]
    raw = json.dumps(batch, ensure_ascii=False)
    raw = R.choice([raw, "네! [정리]했어요\n```json\n" + raw + "\n```", raw[:-R.randint(1, 60)], raw.replace("}]", "},]"), '{"notices":' + raw + "}"])
    notices.append({"answer": raw, "source": "\n".join(lines), "posted": R.choice([None, "2026-12-20", "2027-01-05"]), "notice": R.choice([None, {"text": "\n".join(lines), "date": "2026-12-27", "first_date": "2026-12-20"}, {"text": "짧은 알림", "date": "2026-12-27", "first_date": "2026-12-20", "original": "\n".join(lines), "original_date": R.choice([None, "2026-12-22"])}]), "profile": rand_profile(), "now": R.choice(NOWS), "answers": rand_answers()})

# 한 장: 혜택과 이름·마감이 비슷한 공지를 섞어 합치기와 자리 나누기를 본다
shape = lambda n: R.choice(["2027학년도 1학기 %s 신청", "[안내] %s 모집", "%s", "제3기 %s 추가 접수", "%s 설명회", "예시 %s"]) % (n if R.random() < 0.6 else n.split(" (")[0])
sheets = []
for _ in range(120):
    ns = []
    for i, b in enumerate(R.sample(benefits, R.randint(0, 25))):
        ns.append({"id": "N%03d" % (i + 1), "title": shape(b["name"]) if R.random() < 0.8 else "예시 모임 모집", "kind": "모집·신청", "action": R.choice(["신청하기", "신청서와 성적증명서와 자기소개서를 PDF 하나로 묶어 이메일로 보내기"]),
                   "deadline": R.choice([b["apply"]["end"], b["apply"]["end"], "2027-01-07", None]), "deadline_time": None, "deadline_quote": R.choice(["1월 7일까지", None, "신청 기간은 12월 20일부터 1월 7일 오후 여섯 시까지이고 선착순으로 마감합니다"]),
                   "get": "", "must_do": [], "links": [], "summary": "", "manual_checks": R.choice([[], [], ["들었나요?"]]), "rules": [{"field": "level", "op": "eq", "value": "학부", "label": "학부생", "quote": "학부 재학생"}] if R.random() < 0.3 else []})
    sheets.append({"notices": ns, "profile": rand_profile(), "now": R.choice(NOWS[:3]), "answers": rand_answers()})
names = [[shape(R.choice(benefits)["name"]), R.choice(benefits)["name"]] for _ in range(3000)] + [[shape(b["name"]), b["name"]] for b in benefits * 5] + [[None, "가"], ["", ""]]

W = [["2026-12-26T21:00", 14], ["2026-11-10T12:00", 7], ["2025-03-15T00:00", 30], ["2026-10-01T12:00", 0]]
q = {"files": [{"path": str(Path(f).resolve()), "windows": W} for f in a.files], "benefits": benefits, "profiles": profiles, "notices": notices, "texts": texts, "sheets": sheets, "names": names, "marks": marks, "broken": broken}
with tempfile.TemporaryDirectory() as tmp:
    i, o = Path(tmp) / "in.json", Path(tmp) / "out.json"
    i.write_text(json.dumps(q, ensure_ascii=False), encoding="utf-8")
    subprocess.run(["node", str(HERE / "engine_run.js"), str(i), str(o), str(ENGINE)], check=True)
    J = json.loads(o.read_text(encoding="utf-8"))

total = {}


def plain(v):  # 튜플·정수 실수 차이만 없앤다
    return json.loads(json.dumps(v))


def same(kind, x, y, where):
    """목록이면 하나씩 센다. (비교한 수, 다른 수)"""
    x, y = plain(x), y
    n, d = total.get(kind, (0, 0))
    pairs = list(zip(x, y)) if isinstance(x, list) and isinstance(y, list) else [(x, y)]
    bad = [k for k, (p, s) in enumerate(pairs) if p != s]
    if isinstance(x, list) and len(x) != len(y):
        bad.append("개수 %d≠%d" % (len(x), len(y)))
    if bad:
        print("다름:", kind, where, bad[:5])
        p, s = pairs[bad[0]] if isinstance(bad[0], int) else (None, None)
        if isinstance(p, dict) and isinstance(s, dict):
            print("   다른 칸:", [k for k in {**p, **s} if p.get(k) != s.get(k)])
    total[kind] = (n + max(len(pairs), 1), d + len(bad))


def page(lst):
    return [[k, [x["item"]["id"] for x in v]] for k, v in G.sort_for_page(lst).items()]


def sheet(lst, total, read):
    P = G.arrange(G.sort_for_page(lst))
    head = G.headline(P, total, read)
    ids = [[k, [[x["item"]["id"], [y["item"]["id"] for y in x.get("same") or []]] for x in v]] for k, v in P.items()]
    return [ids, head["title"], head["sub"], G.print_plan(P), [G.evidence(x) for x in P["todo"]]]


for f, j in zip(q["files"], J["files"]):
    name = Path(f["path"]).name
    t0 = time.time()
    msgs = G.parse_kakao(G.decode(Path(f["path"]).read_bytes()))
    t1 = time.time()
    split = G.split_notices(msgs)
    t2 = time.time()
    masked, counts = G.mask_notices(split)
    same("메시지", msgs, j["msgs"], name)
    same("공지", split, j["split"], name)
    same("가린 공지", masked, j["masked"]["notices"], name)
    same("가린 수", counts, j["masked"]["counts"], name)
    for w, jw in zip(W, j["windows"]):
        m, c = G.mask_notices(G.split_notices(G.filter_recent(msgs, *w)))
        same("기간별 공지", m, jw["notices"], [name, w])
        same("가린 수", c, jw["counts"], [name, w])
    print("%s: 메시지 %d, 공지 %d | 읽기 JS %.2f초 / Py %.2f초, 나누기 JS %.2f초 / Py %.2f초" % (name, len(msgs), len(split), j["seconds"][0], t1 - t0, j["seconds"][1], t2 - t1))
seen = {}
for p, j in zip(profiles, J["benefits"]):
    lst = [{"type": "benefit", "item": b, "res": G.judge(b, p["profile"], p["now"], answers=p["answers"]), "hits": G.interest_hits(b, p["profile"])} for b in benefits]
    for x in lst:
        seen[x["res"]["verdict"]] = seen.get(x["res"]["verdict"], 0) + 1
    same("혜택 판정", [x["res"] for x in lst], j["res"], p["now"])
    same("관심", [x["hits"] for x in lst], j["hits"], "")
    same("순서", page(lst), j["page"], "")
    same("한 장", sheet(lst, 0, 0), j["sheet"], "")
    P = G.sort_for_page(lst)
    same("ics", G.to_ics([x["item"] for x in P["benefits"] + P["upcoming"]], p["now"], {x["item"]["id"] for x in P["upcoming"]}), j["ics"], "")
for n, (c, j) in enumerate(zip(notices, J["notices"])):
    items, errors, _ = G.parse_answer(c["answer"])
    lst = []
    for it in items:
        it["links"] = G.safe_links(it, c["source"])
        lst.append({"type": "notice", "item": it, "res": G.judge(it, c["profile"], c["now"], c["source"], c["posted"], c["answers"], c["notice"]), "hits": G.interest_hits(it, c["profile"])})
        seen[lst[-1]["res"]["verdict"]] = seen.get(lst[-1]["res"]["verdict"], 0) + 1
    same("답 읽기", items, j["items"], n)
    same("답 오류 수", len(errors), j["errors"], n)
    same("공지 판정", [x["res"] for x in lst], j["res"], n)
    same("순서", page(lst), j["page"], n)
    same("ics", G.to_ics(items, c["now"]), j["ics"], n)
merged = 0
for n, (c, j) in enumerate(zip(sheets, J["sheets"])):
    lst = [{"type": "notice", "item": i, "res": G.judge(i, c["profile"], c["now"]), "hits": G.interest_hits(i, c["profile"])} for i in c["notices"]]
    lst += [{"type": "benefit", "item": b, "res": G.judge(b, c["profile"], c["now"], answers=c["answers"]), "hits": G.interest_hits(b, c["profile"])} for b in benefits]
    mine = sheet(lst, len(c["notices"]), len(c["notices"]))
    merged += sum(len(s) for _, v in mine[0] for _, s in v)
    same("한 장", mine, j, n)
same("마감 문장", [G.compare_deadline(*m) for m in marks], J["marks"], "")
same("혜택 검사", list(G.check_benefits(broken)), [J["broken"]["list"], J["broken"]["warnings"]], "")
same("이름 대조", [G.name_match(x, y) for x, y in names], J["names"], "")
for n, (t, j) in enumerate(zip(texts, J["texts"])):
    m, c = G.mask_pii(t, ["홍길동", "김영희 24 컴공"])
    masked, counts = G.mask_notices(G.split_notices(G.parse_kakao(t)))
    same("지어낸 글", [G.parse_kakao(t), G.parse_plain(t), G.split_notices(G.parse_plain(t)), masked, counts, m, c],
         [j["kakao"], j["plain"], j["split"], j["kakaoSplit"]["notices"], j["kakaoSplit"]["counts"], j["mask"]["text"], j["mask"]["counts"]], n)

for k, (n, d) in total.items():
    print("%-8s 비교 %6d  다름 %d" % (k, n, d))
print("나온 판정:", ", ".join("%s %d" % x for x in sorted(seen.items())))
bad = sum(d for _, d in total.values())
print("혜택 %d개 × 프로필 %d개, 합친 혜택 %d번, 다른 곳 합계 %d" % (len(benefits), len(profiles), merged, bad))
sys.exit(1 if bad else 0)
