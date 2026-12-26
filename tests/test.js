/* node test.js → 세 시간대(서울·UTC·뉴욕)에서 같은 시험을 돌린다. */
"use strict";
if (!process.env.GJ_TZ_CHILD) {
  const { spawnSync } = require("child_process");
  let bad = 0;
  for (const TZ of ["Asia/Seoul", "UTC", "America/New_York"]) {
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { TZ, GJ_TZ_CHILD: "1" }), encoding: "utf8" });
    process.stdout.write("[" + TZ + "] " + r.stdout + r.stderr); bad += r.status ? 1 : 0;
  }
  process.exit(bad ? 1 : 0);
}
const fs = require("fs"), path = require("path"), DIR = [__dirname, path.join(__dirname, "../web/src")].find((d) => fs.existsSync(path.join(d, "engine.js")));
const assert = require("assert"), G = require(path.join(DIR, "engine.js")), sample = require(path.join(DIR, "sample.js"));
let pass = 0; const fails = [];
const t = (name, fn) => { try { fn(); pass++; } catch (e) { fails.push(name + "\n    " + e.message.split("\n").slice(0, 6).join("\n    ")); } };
const eq = assert.strictEqual, deep = assert.deepStrictEqual, ok = assert.ok;
const NOW = "2026-12-26T12:00";
const note = (o) => Object.assign({ id: "N001", title: "t", kind: "모집·신청", action: "신청", deadline: "2026-12-29", deadline_time: null, deadline_quote: "12월 29일까지", rules: [], manual_checks: [] }, o);
const ben = (o, a) => Object.assign({ id: "b", name: "b", get: {}, rules: [], manual_checks: [], sources: [] }, o, { apply: Object.assign({ start: null, end: null, end_time: null, status: "open", basis: "확정" }, a) });
const rule = (field, op, value, x) => Object.assign({ field, op, value, label: field, quote: "q" }, x);
const V = (i, p, n, o) => G.judge(i, p, n || NOW, o).verdict;

/* 카카오톡 읽기 */
const PC = "\uFEFF공지방 님과 카카오톡 대화\r\n저장한 날짜 : 2026-12-26\r\n\r\n--------------- 2026년 12월 23일 수요일 ---------------\r\n[가나다] [오후 2:20] 첫 줄\r\n둘째 줄\r\n\r\n넷째 줄\r\n[라마바] [오전 12:05] 사진\r\n[라마바] [오전 12:06] 사진 14장\r\n[라마바] [오후 12:30] 점심\r\n가나다님이 들어왔습니다.\r\n[라마바] [오후 1:00] 동영상\r\n[라마바] [오후 1:01] 이모티콘\r\n[라마바] [오후 1:02] [안내] 표시할 수 없는 메시지입니다\r\n--------------- 2026년 12월 24일 목요일 ---------------\r\n[학생회 [총무]] [오전 9:01] 이름에 괄호";
t("PC: 메시지 수·빼는 것", () => eq(G.parseKakao(PC).length, 3));
t("PC: 여러 줄 본문·CRLF·BOM", () => deep(G.parseKakao(PC)[0], { date: "2026-12-23", time: "14:20", sender: "가나다", text: "첫 줄\n둘째 줄\n\n넷째 줄" }));
t("PC: 오후 12시, 들어옴 줄 제거", () => { const m = G.parseKakao(PC)[1]; eq(m.time, "12:30"); eq(m.text, "점심"); });
t("PC: 날짜 넘김, 괄호 든 이름", () => { const m = G.parseKakao(PC)[2]; eq(m.date, "2026-12-24"); eq(m.sender, "학생회 [총무]"); });
t("PC: 오전 12시는 0시", () => eq(G.parseKakao("[a] [오전 12:05] x")[0].time, "00:05"));
t("PC: 본문 속 날짜 줄은 본문이다", () => eq(G.parseKakao("[a] [오전 9:05] 일시\n2026년 12월 23일 오후 2:20\n장소")[0].text.split("\n").length, 3));
t("PC: 사진이라는 말이 든 글은 남긴다", () => eq(G.parseKakao("[a] [오전 9:05] 사진 공모전 안내").length, 1));
const AN = "공지방 님과 카카오톡 대화\n저장한 날짜 : 2026년 12월 26일 오후 1:00\n\n2026년 12월 23일 오후 2:20\n2026년 12월 23일 오후 2:20, 가나다 : 안녕 : 하세요\n이어지는 줄\n2026년 12월 23일 오후 2:21, 라마바님이 나갔습니다.\n2026년 12월 23일 오후 2:22, 라마바 : 사진";
t("안드로이드", () => deep(G.parseKakao(AN), [{ date: "2026-12-23", time: "14:20", sender: "가나다", text: "안녕 : 하세요\n이어지는 줄" }]));
const IOS = "공지방 님과 카카오톡 대화\n저장한 날짜 : 2026. 12. 26. 오후 1:00\n\n2026년 12월 23일 수요일\n2026. 12. 23. 오후 2:20, 가나다 : 안녕\n둘째\n2026. 12. 23. 오후 2:21: 라마바님이 들어왔습니다.\n2026. 1. 3. 오전 9:00, 라마바 : 새해";
t("iOS", () => { const m = G.parseKakao(IOS); eq(m.length, 2); eq(m[0].text, "안녕\n둘째"); eq(m[1].date, "2026-01-03"); });
t("맥 CSV", () => deep(G.parseKakao('Date,User,Message\n2026-12-23 14:20:01,"가나다","첫, 줄\n""둘째"""\n')[0], { date: "2026-12-23", time: "14:20", sender: "가나다", text: '첫, 줄\n"둘째"' }));
t("카톡 형식이 아니면 빈 배열, parsePlain으로 읽는다", () => { eq(G.parseKakao("그냥 공지").length, 0); eq(G.parsePlain("하나\n---\n둘").length, 2); eq(G.parseKakao(null).length, 0); });
t("최근 며칠만", () => { const m = [{ date: "2026-11-01" }, { date: "2026-12-20" }, { date: null }]; eq(G.filterRecent(m, NOW, 30).length, 2); eq(G.filterRecent(m, NOW, 0).length, 3); });

t("긴 초대 줄은 앞 공지에 섞이지 않는다", () => eq(G.parseKakao("[a] [오전 9:05] 공지\n가나다님이 " + Array.from({ length: 30 }, (_, i) => "학생" + i + "님").join(", ") + "을 초대했습니다.")[0].text, "공지"));
t("\\r\\r\\n과 U+2028", () => { eq(G.parseKakao("[a] [오전 9:05] 하나\r\r\n둘\u0008\r\n[b] [오전 9:06] 셋\u2028넷").map((m) => m.text).join("|"), "하나\n둘|셋\n넷"); });
t("지금보다 뒤에 올라온 글은 뺀다", () => { const m = [{ date: "2026-12-26", time: "11:59" }, { date: "2026-12-26", time: "12:01" }, { date: "2026-12-27", time: "09:00" }]; eq(G.filterRecent(m, NOW, 7).length, 1); eq(G.filterRecent(m, NOW, 0).length, 1); });

/* 공지 고르기 */
const msg = (text, date, sender, time) => ({ text, date: date || "2026-12-20", time: time || "10:00", sender: sender || "학생회" });
const LONG = "[모집] 겨울 독서 모임 참여자 모집\n매주 수요일 저녁 7시에 모여 책을 읽고 이야기합니다. 대상은 학부 재학생이고 신청은 12월 28일까지 받습니다.\nhttps://forms.gle/abc123";
t("짧은 잡담은 뺀다", () => eq(G.splitNotices([msg("네 감사합니다!"), msg("https://a.com/x")]).length, 0));
t("짧아도 설명 붙은 링크는 공지", () => eq(G.splitNotices([msg("동아리 신입 부원 모집합니다 https://a.com/x")]).length, 1));
t("D-1 알림은 합치고 마지막 것을 남긴다", () => {
  const n = G.splitNotices([msg(LONG), msg("[D-1] 겨울 독서 모임 참여자 모집! 신청은 12월 28일까지 받습니다.\nhttps://forms.gle/abc123", "2026-12-27")]);
  eq(n.length, 1); eq(n[0].reposts, 1); eq(n[0].date, "2026-12-27"); ok(n[0].text.startsWith("[D-1]")); ok(G.sourceOf(n[0]).includes("학부 재학생"));
});
t("그대로 다시 올린 글", () => { const n = G.splitNotices([msg(LONG), msg("📢 재공지\n" + LONG, "2026-12-22"), msg("[D-day] " + LONG, "2026-12-28")]); eq(n.length, 1); eq(n[0].reposts, 2); eq(n[0].original, null); });
t("서로 다른 공지는 합치지 않는다", () => { const n = G.splitNotices([msg(LONG), msg("[안내] 교내 셔틀버스 운행 시간이 방학 동안 바뀝니다. 오전 8시부터 오후 6시까지 20분 간격으로 다니니 이용에 참고해 주시기 바랍니다.")]); deep(n.map((x) => x.id), ["N001", "N002"]); });
t("3차와 4차 모집은 다른 공지", () => { const a = "제3차 학생 튜터 모집\n방학 동안 후배의 공부를 도와줄 튜터를 찾습니다. 활동비가 있고 신청은 홈페이지에서 받습니다."; eq(G.splitNotices([msg(a), msg(a.replace("3차", "4차"))]).length, 2); });
t("같은 틀, 다른 제목은 다른 공지", () => { const b = "\n일시: 1월 5일 오후 2시\n장소: 43동 101호\n대상: 재학생 누구나, 신청은 구글폼으로 받습니다. 많은 참여 바랍니다."; eq(G.splitNotices([msg("그림책 만들기 특강" + b), msg("모의면접 준비반" + b)]).length, 2); });
t("석 달 전 같은 글은 다시 센다", () => eq(G.splitNotices([msg(LONG, "2026-09-01"), msg(LONG)]).length, 2));
t("링크만 따로 올리면 앞 공지에 붙인다", () => { const n = G.splitNotices([msg(LONG.replace(/\nhttps.*/, "")), msg("https://forms.gle/zzz", null, null, "10:01")]); eq(n.length, 1); ok(n[0].text.includes("zzz")); });

t("1편과 2편, 9월호와 10월호는 소개 글이 있어도 다른 공지", () => { const b = "\n안녕하세요, 예시 학생회입니다.\n저녁 7시에 모여 강연을 듣고 질문합니다. 신청은 구글폼으로 받고 자리는 선착순으로 정합니다. 많은 참여 바랍니다."; eq(G.splitNotices([msg("[예시 토크 콘서트] 행사 소개" + b), msg("[예시 토크 콘서트] 1편 참가 신청" + b), msg("[예시 토크 콘서트] 2편 참가 신청" + b)]).length, 2); eq(G.splitNotices([msg("[예시 소식지] 9월호 도착" + b), msg("[예시 소식지] 10월호 도착" + b)]).length, 2); });
t("같은 자료실 링크를 쓰는 다른 공지는 합치지 않는다", () => eq(G.splitNotices([msg("[셔틀버스 문의 방법 안내]\n학교 버스에 두고 내린 물건은 교통팀에 물어보세요. 평일 오전에 전화를 받습니다.\nhttps://example.com/all"), msg("[축제 무대 설치 공고]\n잔디광장에 무대를 세우는 동안 통행을 막습니다. 돌아가는 길은 그림을 봐 주세요.\nhttps://example.com/all")]).length, 2));
t("재촉 줄만 바뀐 글은 합친다", () => eq(G.splitNotices([msg(LONG), msg("‼️오늘까지 연장 모집‼️\n" + LONG, "2026-12-28")]).length, 1));
t("바로 이어 올린 영어판은 앞 공지에 붙이고, 링크가 다르면 따로 둔다", () => { const en = "[Winter Reading Club]\nWe meet every Wednesday at 7 pm to read and talk about books. Apply by December 28.\n"; const n = G.splitNotices([msg(LONG), msg(en + "https://forms.gle/abc123", null, null, "10:01")]); eq(n.length, 1); ok(n[0].text.includes("Winter Reading")); eq(G.splitNotices([msg(LONG), msg(en + "https://forms.gle/other", null, null, "10:01")]).length, 2); });
t("제목만 먼저 올린 글은 본문에 붙인다", () => { const n = G.splitNotices([msg("[겨울 독서 모임 모집]"), msg(LONG.split("\n").slice(1).join("\n"))]); eq(n.length, 1); ok(n[0].text.startsWith("[겨울 독서 모임 모집]\n")); });
t("바로 뒤의 짧은 덧붙임은 붙이고, 남의 말은 붙이지 않는다", () => { const n = G.splitNotices([msg(LONG), msg("환불은 12/20까지 가능합니다.", null, null, "10:03"), msg("저는 12/20에 못 가요", null, "학생 1", "10:04")]); eq(n.length, 1); ok(n[0].text.endsWith("환불은 12/20까지 가능합니다.")); });
t("긴 질문·대답, 파일 이름은 공지가 아니다", () => eq(G.splitNotices([msg("혹시 이번 학기에 휴학했다가 다음 학기에 복학하는 사람도 같은 조건으로 넣을 수 있는지, 서류는 따로 내야 하는지 아시는 분 계신가요?"), msg("네, 저도 작년에 똑같이 물어봤는데 담당하시는 분이 복학 예정이면 괜찮다고 하셔서 그냥 제출했고 문제없이 받았어요 걱정 마세요"), msg("파일: 2026학년도 겨울 계절학기 아주 긴 이름의 신청서 양식과 작성 예시 모음 최종본 수정 진짜최종.hwp")]).length, 0));

/* 개인정보 */
t("전화번호 여러 꼴", () => { const r = G.maskPII("010-1234-5678, 01012345678 / 010 1234 5678, +82 10-1234-5678"); eq(r.counts.phone, 4); ok(!/\d{4}/.test(r.text)); });
t("사무실 전화·긴 숫자는 그대로", () => eq(G.maskPII("02-880-1234, 20101012345678").count, 0));
t("이메일은 남긴다", () => ok(G.maskPII("문의: hong@example.com").text.includes("hong@example.com")));
t("담당자·문의·게시물 담당 뒤 이름", () => { const r = G.maskPII("담당자: 홍길동 / 문의: 김철수(010-1111-2222) / 게시물 담당 이영희"); eq(r.counts.name, 3); ok(!/홍길동|김철수|이영희/.test(r.text)); });
t("직함이 붙은 이름", () => ok(!G.maskPII("문의: 학생회장 홍길동").text.includes("홍길동")));
t("부서 이름과 보통 말은 가리지 않는다", () => { const s = "문의: 장학팀 02-880-1234, 문의: 이메일, 담당하는 분, 담당자 연락 바랍니다, 문의: 학생지원과, 담당 공무원"; eq(G.maskPII(s).text, s); });
t("보낸 사람 → 보낸이", () => { eq(G.maskPII("[홍길동] [오후 2:20] 안녕").text, "[보낸이] [오후 2:20] 안녕"); eq(G.maskPII("2026년 12월 23일 오후 2:20, 홍길동 : 안녕").text, "2026년 12월 23일 오후 2:20, 보낸이 : 안녕"); });
t("학번·계좌", () => { const r = G.maskPII("학번 2020-12345, 예시은행 123-456-789012 로 입금"); eq(r.counts.student_id, 1); eq(r.counts.account, 1); });
t("날짜·금액은 가리지 않는다", () => { const s = "2026-12-29까지 1,000,000원, 12.20-12.29"; eq(G.maskPII(s).text, s); });
t("공지 전체 가리기: 보낸 사람 이름이 남지 않는다", () => { const r = G.maskNotices([{ id: "N001", text: "홍길동입니다. 010-1234-5678", original: null, sender: "홍길동" }]); eq(r.notices[0].sender, "보낸이"); ok(!JSON.stringify(r.notices).includes("홍길동")); });

t("괄호 든 번호, 번호 뒤 직함+이름, 예금주", () => { eq(G.maskPII("총학생회 김민수 (010-1234-5678)").text, "총학생회 [이름 가림] ([전화번호 가림])"); ok(!G.maskPII("010-1234-5678 부학생회장 박지원").text.includes("박지원")); ok(!G.maskPII("예시뱅크 3333-01-1234567 이서준").text.includes("이서준")); eq(G.maskPII("문의: 이공계 지원팀").count, 0); });

t("담당자가 여럿이거나 직함이 앞뒤에 붙은 이름", () => { const r = G.maskPII("담당자: 예시국 국장단 홍길동, 김철수\n문의: 행사팀장 이용수(010-1234-5678)\n담당자 : 나영희 과장 010-1234-5678"); ok(!/홍길동|김철수|이용수|나영희/.test(r.text)); ok(r.text.includes("예시국 국장단")); });
t("보낸 사람 이름 뒤에 학번·학과가 붙어도 가린다", () => ok(!G.maskPII("홍길동입니다", { senders: ["홍길동 24 컴공"] }).text.includes("홍길동")));

/* 보낼 글 */
t("프롬프트: 오늘 날짜와 공지 전부", () => { const p = G.buildPrompt([{ id: "N001", date: "2026-12-20", text: "가" }, { id: "N002", date: null, text: "나" }], "2026-12-25T15:30:00Z"); ok(p.includes("2026-12-26(토)")); ok(p.includes("00:30")); ok(p.includes("=== N002 | 올라온 날 모름")); });
t("프롬프트 묶음 나누기", () => { const p = G.buildPromptParts(Array.from({ length: 41 }, (_, i) => ({ id: "N" + i, text: "가" })), NOW); eq(p.length, 3); eq(p.reduce((a, x) => a + x.ids.length, 0), 41); });

/* 답 읽기 */
t("코드블록과 설명이 섞인 답", () => { const r = G.parseAnswer('네! [정리]했어요\n```json\n[{"id":"N001","title":"가 [나] }","kind":"설문","action":"null","rules":null,}]\n```'); eq(r.items.length, 1); eq(r.items[0].action, null); deep(r.items[0].rules, []); });
t("중간에 끊긴 답은 온전한 것만", () => { const r = G.parseAnswer('[{"id":"N001","title":"하나하나하나하나"},{"id":"N002","title":"둘둘둘둘둘둘둘'); eq(r.items.length, 1); eq(r.errors.length, 1); });
t("여러 묶음·중복 id", () => { const r = G.parseAnswer('[{"id":"N001","title":"옛"}] [{"id":"N001","title":"새"},{"id":"N002"}]'); eq(r.items.length, 2); eq(r.items[0].title, "새"); });
t("엉뚱한 답", () => { eq(G.parseAnswer("모르겠어요").errors.length, 1); eq(G.parseAnswer("").errors.length, 1); });
t("틀린 날짜는 버린다", () => eq(G.parseAnswer('{"id":"N001","deadline":"2026-02-30"}').items[0].deadline, null));

/* 원문 대조 */
const SRC = "신청은  12월 29일(화)\n18:00까지\u00A0받습니다. 만 34세 이하 재학생";
t("띄어쓰기만 다르면 통과", () => eq(G.verifyQuotes(note({ deadline_time: "18:00", deadline_quote: "12월29일(화) 18:00까지 받습니다.", rules: [rule("age", "lte", 34, { quote: "만 34세이하" })] }), SRC).length, 0));
t("바뀐 인용문은 잡는다", () => { const f = G.verifyQuotes(note({ deadline_quote: "12월 29일까지 신청", rules: [rule("age", "lte", 39, { quote: "만 39세 이하" })] }), SRC); eq(f.length, 2); eq(f[1].reason, "not_found"); });
t("인용문이 없으면 실패", () => eq(G.verifyQuotes(note({ deadline_quote: null }), SRC)[0].reason, "missing"));
t("인용문 날짜와 마감일이 다르면 잡는다", () => { eq(G.verifyQuotes(note({ deadline: "2026-12-30", deadline_quote: "12월 29일(화)" }), SRC)[0].reason, "date_mismatch"); });
t("기간·24시 표기는 통과", () => { eq(G.verifyQuotes(note({ deadline_quote: "12/20~29" }), "12/20~29").length, 0); eq(G.verifyQuotes(note({ deadline_quote: "2026.12.20 ~ 2026.12.29" }), "2026.12.20 ~ 2026.12.29").length, 0); eq(G.verifyQuotes(note({ deadline: "2026-12-30", deadline_time: "00:00", deadline_quote: "12/29 24시" }), "12/29 24시").length, 0); });
t("올라온 날보다 빠른 마감(연도 오류)", () => eq(G.verifyQuotes(note({ deadline: "2026-01-05", deadline_quote: "1/5까지" }), "1/5까지", { postedDate: "2026-12-26" })[0].reason, "before_posted"));
t("원문에 없는 링크는 버린다", () => deep(G.safeLinks({ links: ["https://a.com/x", "https://evil.com", "javascript:alert(1)"] }, "신청 https://a.com/x"), ["https://a.com/x"]));

/* 망가뜨려 보기에서 나온 결함 14건 */
const POST = "2026-12-26"; // 토요일
const bad = (q, deadline, deadline_time, post, x) => { const f = G.verifyQuotes(note(Object.assign({ deadline, deadline_time: deadline_time || null, deadline_quote: q }, x)), q, { postedDate: post === undefined ? POST : post }); return f.length ? f[0].reason : null; };
const VQ = (q, deadline, deadline_time, now) => V(note({ deadline, deadline_time: deadline_time || null, deadline_quote: q }), {}, now, { sourceText: q, postedDate: POST });
const SCORE = rule("last_score100", "gte", 70, { label: "70점 이상", unless: { field: "disabled", op: "is_true", value: null } });
t("결함 1: 장애 학생은 성적 조건을 보지 않는다", () => { const i = ben({ rules: [SCORE] }, { end: "2027-01-07" }); eq(V(i, { last_score100: 65, disabled: true }), "가능"); eq(V(i, { disabled: true }), "가능"); eq(V(i, { last_score100: 65, disabled: false }), "해당 없음"); eq(V(i, { last_score100: 80 }), "가능"); });
t("결함 1: 어긋났는데 예외를 모르면 떨어뜨리지 않고 묻는다", () => { const r = G.judge(ben({ rules: [SCORE] }, { end: "2027-01-07" }), { last_score100: 65 }, NOW); eq(r.verdict, "확인 필요"); deep(r.missing, ["disabled"]); ok(r.questions[0].includes("장애인 등록")); });
t("결함 2: 오늘·내일·금일·이번 주 금요일은 올라온 날 기준", () => { eq(bad("오늘 자정까지", "2026-12-26"), null); eq(bad("오늘까지", "2026-12-27"), "date_mismatch"); eq(bad("내일까지", "2026-12-27"), null); eq(bad("내일(일) 18시까지", "2026-12-28", "18:00"), "date_mismatch"); eq(bad("금일 18시까지", "2026-12-26", "18:00"), null); eq(bad("익일 정오까지", "2026-12-27", "12:00"), null); eq(bad("이번 주 금요일까지", "2026-12-25", null, "2026-12-22"), null); eq(bad("이번 주 금요일까지", "2027-01-01", null, "2026-12-22"), "date_mismatch"); eq(VQ("오늘까지", "2026-12-27"), "확인 필요"); });
t("결함 2: ‘내일채움공제’, ‘행사 당일’은 날짜로 읽지 않는다", () => { eq(bad("청년내일채움공제 신청 12/29까지", "2026-12-29"), null); eq(bad("내일배움카드 신청 마감", "2026-12-30"), null); eq(bad("행사 당일 18:00까지", "2026-12-30", "18:00"), null); });
t("결함 2: 다시 올라온 글의 ‘오늘’은 그 글이 올라온 날", () => { const n = { text: "오늘 마감", date: "2026-12-29", first_date: POST, original: "내일까지 신청", original_date: POST }, f = (q, d) => G.verifyQuotes(note({ deadline: d, deadline_quote: q }), G.sourceOf(n), { postedDate: POST, notice: n }).length; eq(f("오늘 마감", "2026-12-29"), 0); eq(f("오늘 마감", "2026-12-26"), 1); eq(f("내일까지 신청", "2026-12-27"), 0); eq(f("내일까지 신청", "2026-12-30"), 1); });
t("결함 3: 인용문의 시각과 다르면 잡는다", () => { eq(bad("12/29 18:00까지", "2026-12-29", "23:59"), "time_mismatch"); eq(bad("12/29 18:00까지", "2026-12-29", "18:00"), null); eq(bad("12월 29일 오후 6시까지", "2026-12-29", "18:00"), null); eq(bad("12월 29일 정오까지", "2026-12-29", "12:00"), null); eq(bad("12월 29일 정오까지", "2026-12-29", "18:00"), "time_mismatch"); eq(bad("12월 29일 18시까지", "2026-12-29", "17:00"), "time_mismatch"); eq(VQ("12/29 18:00까지", "2026-12-29", "23:59"), "확인 필요"); eq(VQ("12/29 18:00까지", "2026-12-29", "23:59", "2026-12-30T09:00"), "확인 필요"); });
t("결함 3: 시각을 안 옮겨도 잡는다", () => { eq(bad("12/29 18:00까지", "2026-12-29"), "time_missing"); eq(VQ("12/29 18:00까지", "2026-12-29"), "확인 필요"); eq(bad("12/29 23:59까지", "2026-12-29"), null); });
t("결함 3: 시작 시각과 72시간은 마감 시각이 아니다", () => { eq(bad("12/28 00:00 ~ 12/29 23:59", "2026-12-29", "23:59"), null); eq(bad("12/29 17:30~19:00", "2026-12-29", "19:00"), null); eq(bad("12/29 17:30~19:00", "2026-12-29", "17:30"), "time_mismatch"); eq(bad("12/29 11:00 ~ 소진 시까지", "2026-12-29"), null); eq(bad("공고 뒤 72시간, 12/29까지", "2026-12-29"), null); });
t("결함 4: 연도가 없으면 올라온 날 뒤 첫 날짜", () => { eq(bad("12월 29일까지", "2027-12-29"), "year_mismatch"); eq(bad("1월 5일까지", "2027-01-05"), null); eq(bad("1월 5일까지", "2028-01-05"), "year_mismatch"); eq(bad("2026.12.29까지", "2027-12-29"), "year_mismatch"); eq(bad("2026.12.20 ~ 1.5", "2027-01-05"), null); eq(VQ("12월 29일까지", "2027-12-29"), "확인 필요"); });
t("결함 4: 지난 날짜는 60일 안에서만 받아들인다", () => { const c = (d, e) => { const r = G.compareDeadline(d, e, null, [POST]); return r && r[0]; }; eq(c("12/20까지", "2026-12-20"), null); eq(c("10/20까지", "2026-10-20"), "year_mismatch"); });
t("결함 5: 24:00은 그날의 끝", () => { eq(bad("12/31 24:00까지", "2026-12-31", "24:00"), null); eq(bad("12/31 24:00까지", "2027-01-01", "00:00"), null); eq(bad("1/1 00:00까지", "2026-12-31", "24:00"), null); eq(bad("12/31 24:00까지", "2027-01-01"), "time_missing"); eq(bad("12/31 24:00까지", "2027-01-01", "24:00"), "time_mismatch"); eq(bad("12월 31일 자정까지", "2026-12-31"), null); eq(bad("12월 31일 자정까지", "2027-01-01"), "time_missing"); eq(VQ("12/31 24:00까지", "2027-01-01", null, "2027-01-01T10:00"), "확인 필요"); });
t("결함 6: 60자보다 짧은 신청 공지를 남긴다", () => { ["겨울 튜터 모집, 12월 28일까지 신청하세요", "[설문] 만족도 설문 오늘 자정 마감입니다", "등록금 납부 기한은 12/28까지입니다"].forEach((s) => eq(G.splitNotices([msg(s)]).length, 1, s)); });
t("결함 6: 질문과 대답은 공지가 아니다", () => { ["신청 어디서 해요?", "신청 12/28까지 맞죠", "저 오늘 신청했어요", "혹시 오늘까지 제출인가요", "설문 오늘까지래요 ㅋㅋ", "신청하세요"].forEach((s) => eq(G.splitNotices([msg(s)]).length, 0, s)); });
t("결함 7: 제목과 본문을 나눠 올린 짧은 공지", () => { const n = G.splitNotices([msg("[겨울 튜터 모집]"), msg("12월 28일까지 이메일로 지원서를 보내 주세요.", null, null, "10:03")]); eq(n.length, 1); eq(n[0].text, "[겨울 튜터 모집]\n12월 28일까지 이메일로 지원서를 보내 주세요."); eq(G.splitNotices([msg("[겨울 튜터 모집]"), msg("12월 28일까지 이메일로 보내 주세요.", null, null, "10:04")]).length, 0); eq(G.splitNotices([msg("[A 모집] 12/28까지"), msg("[B 모집] 12/29까지", null, null, "10:01")]).length, 2); });
t("결함 8: 전각 숫자와 잘게 끊은 번호", () => { ["０１０-１２３４-５６７８", "０１０－１２３４－５６７８", "𝟎𝟏𝟎-𝟏𝟐𝟑𝟒-𝟓𝟔𝟕𝟖", "010 12 34 56 78", "010-12-34-56-78", "010/1234/5678", "(010) 1234 5678", "+82 10 12 34 56 78"].forEach((s) => { const r = G.maskPII("연락 " + s); eq(r.text, "연락 [전화번호 가림]", s); }); const s = "2026. 12. 28. 10 12 34 56 78, 02-880-1234"; eq(G.maskPII(s).text, s); });
t("결함 9: 명단과 영어 이름", () => { eq(G.maskPII("선정자: 김민수, 이영희는 월요일에 와 주세요").text, "선정자: [이름 가림], [이름 가림]는 월요일에 와 주세요"); eq(G.maskPII("합격자 명단\n1. 김민수\n2. 이영희(24)").counts.name, 2); eq(G.maskPII("당첨자 박서준, 최지우님 축하합니다").counts.name, 2); eq(G.maskPII("대표: 김민수").counts.name, 1); eq(G.maskPII("담당자: Jane Doe / Contact: Minsu Kim, John A. Smith").counts.name, 3); });
t("결함 9: 보통 말은 가리지 않는다", () => { ["당첨자 발표: 금요일, 문자로 안내", "대표 이미지, 안내문", "담당자: 신분증 확인", "문의: Student Affairs / Contact: Open Chat", "합격자 전원 등록", "선정자: 추후 공지", "문의: 연석회의 의장"].forEach((s) => eq(G.maskPII(s).text, s)); });
t("결함 10: 틀린 규칙이 든 혜택은 빼고 알린다", () => { const c = (o) => G.checkBenefits([ben(o)]); [{ rules: [rule("incomebracket", "lte", 8)] }, { rules: [rule("income_bracket", "<=", 8)] }, { rules: [rule("income_bracket", "lte", "8")] }, { rules: [rule("level", "eq", "대학생")] }, { rules: [rule("age", "lte", 34, { quote: "" })] }, { rules: [rule("age", "lte", 34, { unless: { field: "x", op: "eq", value: 1 } })] }].forEach((o) => { const r = c(o); eq(r.list.length, 0); eq(r.warnings.length, 1); }); eq(c({ rules: [SCORE] }).warnings.length, 0); eq(G.checkBenefits([ben({}, { end: "2026-13-01" })]).list.length, 0); });
t("결함 11: ‘아니요’가 자격이 되는 질문", () => { const i = note({ manual_checks: [{ q: "이미 받고 있나요?", ok: false }] }); eq(V(i, {}), "확인 필요"); deep(G.judge(i, {}, NOW).questions, ["이미 받고 있나요?"]); eq(V(i, {}, NOW, { answers: { "이미 받고 있나요?": true } }), "해당 없음"); eq(V(i, {}, NOW, { answers: { "이미 받고 있나요?": false } }), "가능"); });
t("결함 11: GPT 답에서도 두 꼴을 읽는다", () => deep(G.parseAnswer('[{"id":"N001","manual_checks":["가?",{"q":"나?","ok":false},{"q":"다?"},{"ok":false}]}]').items[0].manual_checks, ["가?", { q: "나?", ok: false }, "다?"]));
t("결함 12: id가 겹치면 둘 다 쓰고 알린다", () => { const r = G.checkBenefits([ben({}), ben({ name: "둘" }), ben({ id: "b-2" }), ben({})]); deep(r.list.map((x) => x.id), ["b", "b-3", "b-2", "b-4"]); eq(r.warnings.length, 2); });
t("결함 13: 영어 내보내기 PC", () => deep(G.parseKakao("--------------- Wednesday, December 23, 2026 ---------------\r\n[Jane] [2:20 PM] 첫 줄\r\n둘째\r\n[Jane] [12:05 AM] Photo\r\n[홍길동] [12:30 PM] 점심\r\nJane left this chatroom."), [{ date: "2026-12-23", time: "14:20", sender: "Jane", text: "첫 줄\n둘째" }, { date: "2026-12-23", time: "12:30", sender: "홍길동", text: "점심" }]));
t("결함 13: 영어 내보내기 휴대전화", () => { const m = G.parseKakao("December 20, 2026 at 9:00 AM, Jane : 안녕 : 하세요\n이어서\nDecember 20, 2026 at 9:01 AM, Tom joined this chatroom.\nDec 20, 2026 9:05 PM, Tom : 네"); deep(m.map((x) => [x.date, x.time, x.sender, x.text]), [["2026-12-20", "09:00", "Jane", "안녕 : 하세요\n이어서"], ["2026-12-20", "21:05", "Tom", "네"]]); eq(G.maskPII("[Jane Doe] [2:20 PM] 안녕").text, "[보낸이] [2:20 PM] 안녕"); eq(G.maskPII("Dec 20, 2026 9:05 PM, Jane Doe : 안녕").text, "Dec 20, 2026 9:05 PM, 보낸이 : 안녕"); });
t("결함 14: 요일이 날짜와 안 맞으면 확인 필요", () => { eq(bad("12/29(수)까지", "2026-12-29"), "weekday_mismatch"); eq(bad("12월 29일 수요일 18:00", "2026-12-29", "18:00"), "weekday_mismatch"); eq(bad("12/29(화)까지", "2026-12-29"), null); eq(bad("12/1(금) ~ 12/29(화)", "2026-12-29"), null); eq(VQ("12/29(수)까지", "2026-12-29"), "확인 필요"); ok(G.judge(note({ deadline_quote: "12/29(수)까지" }), {}, NOW, { sourceText: "12/29(수)까지", postedDate: POST }).questions[0].includes("요일이 안 맞아요")); });
t("마감 질문에 맞다고 답하면 풀린다", () => { const i = note({ deadline_quote: "12/29(수)까지" }), o = { sourceText: "12/29(수)까지", postedDate: POST }, q = G.judge(i, {}, NOW, o).questions[0]; eq(V(i, {}, NOW, Object.assign({ answers: { [q]: true } }, o)), "가능"); });

/* 나이·날짜 */
t("생일 전날·당일", () => { eq(G.ageAt("1991-12-26", "2026-12-25"), 34); eq(G.ageAt("1991-12-26", "2026-12-26"), 35); });
t("만 34세 이하: 생일이 되는 KST 0시에 바뀐다", () => { const i = note({ rules: [rule("age", "lte", 34)] }), p = { birth_date: "1991-12-26" }; eq(V(i, p, "2026-12-25T23:59"), "가능"); eq(V(i, p, "2026-12-26T00:00"), "해당 없음"); eq(V(i, p, "2026-12-25T15:00:00Z"), "해당 없음"); });
t("as_of 기준일 나이", () => eq(V(note({ rules: [rule("age", "lte", 34, { as_of: "2026-12-01" })] }), { birth_date: "1991-12-26" }), "가능"));
t("2월 29일생", () => { eq(G.ageAt("2004-02-29", "2026-02-28"), 21); eq(G.ageAt("2004-02-29", "2026-03-01"), 22); });
t("마감 당일 시각 전후", () => { const i = note({ deadline: "2026-12-26", deadline_time: "18:00" }); eq(V(i, {}, "2026-12-26T17:59"), "가능"); eq(V(i, {}, "2026-12-26T18:01"), "마감"); });
t("시각이 없으면 그날 끝까지", () => { const i = note({ deadline: "2026-12-26" }); eq(V(i, {}, "2026-12-26T23:59"), "가능"); eq(V(i, {}, "2026-12-27T00:00"), "마감"); });
t("D-day는 KST 자정에 바뀐다", () => { const i = note({ deadline: "2026-12-29" }); eq(G.judge(i, {}, new Date("2026-12-25T14:59:59Z")).dday, 4); eq(G.judge(i, {}, new Date("2026-12-25T15:00:00Z")).dday, 3); eq(G.ddayLabel(0), "D-DAY"); eq(G.ddayLabel(3), "D-3"); });
t("요일 표시", () => eq(G.dateLabel("2026-12-29", "18:00"), "12월 29일(화) 18:00"));

/* 판정 */
t("프로필이 전부 비었으면 확인 필요 + 질문", () => { const r = G.judge(note({ rules: [rule("income_bracket", "lte", 8, { label: "8구간 이하" }), rule("age", "lte", 34)] }), { income_bracket: null, birth_date: null }, NOW); eq(r.verdict, "확인 필요"); eq(r.questions.length, 2); ok(r.questions[0].includes("몇 구간")); deep(r.missing, ["income_bracket", "birth_date"]); });
t("프로필 자체가 null", () => eq(V(note({ rules: [rule("status", "eq", "재학")] }), null), "확인 필요"));
t("모름이 있어도 하나라도 어긋나면 해당 없음", () => eq(V(note({ rules: [rule("income_bracket", "lte", 8), rule("level", "eq", "석사")] }), { level: "학부" }), "해당 없음"));
t("0구간은 모름이 아니다", () => eq(V(note({ rules: [rule("income_bracket", "lte", 8)] }), { income_bracket: 0 }), "가능"));
t("false는 모름이 아니다", () => eq(V(note({ rules: [rule("business_owner", "is_false", null)] }), { business_owner: false }), "가능"));
t("between 양 끝 포함", () => { const i = note({ rules: [rule("age", "between", [19, 34])] }); eq(V(i, { birth_date: "2007-12-26" }), "가능"); eq(V(i, { birth_date: "2007-12-27" }), "해당 없음"); });
t("in / not_in / ne", () => { eq(V(note({ rules: [rule("status", "in", ["재학", "휴학"])] }), { status: "휴학" }), "가능"); eq(V(note({ rules: [rule("status", "not_in", ["졸업"])] }), { status: "졸업" }), "해당 없음"); eq(V(note({ rules: [rule("nationality", "ne", "foreign")] }), { nationality: "KR" }), "가능"); });
t("서울특별시 = 서울, 컴퓨터공학과 = 컴퓨터공학부", () => { eq(V(note({ rules: [rule("sido", "eq", "서울특별시")] }), { sido: "서울" }), "가능"); eq(V(note({ rules: [rule("department", "eq", "컴퓨터공학과")] }), { department: "컴퓨터공학부" }), "가능"); });
t("재학생만 적힌 공고의 졸업예정자는 확인 필요", () => eq(V(note({ rules: [rule("status", "eq", "재학")] }), { status: "졸업예정" }), "확인 필요"));
t("모르는 필드·연산자는 통과시키지 않는다", () => { eq(V(note({ rules: [rule("shoe", "eq", 1)] }), {}), "확인 필요"); eq(V(note({ rules: [rule("gpa_total", "gte", "삼점영")] }), { gpa_total: 4 }), "확인 필요"); });
t("직접 확인할 질문과 답", () => { const i = note({ manual_checks: ["들었나요?"] }); eq(V(i, {}), "확인 필요"); eq(V(i, {}, NOW, { answers: { "들었나요?": true } }), "가능"); eq(V(i, {}, NOW, { answers: { "들었나요?": false } }), "해당 없음"); });
t("인용문이 원문과 다르면 확인 필요", () => { const i = note({ deadline_quote: "12월 29일", rules: [rule("age", "lte", 34, { quote: "만 34세 이하인 자" })] }); eq(V(i, { birth_date: "2005-01-01" }, NOW, { sourceText: "12월 29일 만 34세 이하" }), "확인 필요"); });
t("근거 없는 조건으로 탈락시키지 않는다", () => eq(V(note({ deadline_quote: "12월 29일", rules: [rule("level", "eq", "석사", { quote: "석사만" })] }), { level: "학부" }, NOW, { sourceText: "12월 29일" }), "확인 필요"));
t("근거 없는 마감일로 마감 처리하지 않는다", () => eq(V(note({ deadline: "2026-12-01", deadline_quote: "12월 1일" }), {}, NOW, { sourceText: "12월 31일까지" }), "확인 필요"));
t("광고·읽기만", () => { eq(V(note({ kind: "광고" }), {}), "광고"); eq(V(note({ kind: "안내·결과" }), {}), "읽기만"); eq(V(note({ action: null }), {}), "읽기만"); });
t("끝난 행사는 마감", () => eq(V(note({ kind: "행사", deadline: null, deadline_quote: null, event_start: "2026-12-20" }), {}), "마감"));
t("혜택: 열림·상시·마감", () => { eq(V(ben({}, { end: "2026-12-31" }), {}), "가능"); eq(V(ben({}, { status: "rolling" }), {}), "가능"); eq(V(ben({}, { status: "closed" }), {}), "마감"); eq(V(ben({}, { end: "2026-12-25" }), {}), "마감"); });
t("혜택: 예정", () => { const i = ben({ rules: [rule("income_bracket", "lte", 8)] }, { start: "2027-01-05", status: "upcoming" }); const r = G.judge(i, {}, NOW); eq(r.verdict, "예정"); eq(r.opens_in, 10); eq(V(i, { income_bracket: 9 }), "해당 없음"); eq(V(ben({}, { status: "upcoming" }), {}), "예정"); });
t("혜택: 시작일이 지나면 열린 것으로", () => eq(V(ben({}, { start: "2027-01-05", status: "upcoming" }), {}, "2027-01-05T00:00"), "가능"));
t("혜택: 상태를 모르면 확인 필요", () => eq(V(ben({}, { status: "unknown" }), {}), "확인 필요"));
t("혜택: 작년 일정이 지났다고 마감이라 하지 않는다", () => eq(V(ben({}, { end: "2026-12-20", basis: "작년 기준 예상" }), {}), "확인 필요"));

/* 순서·캘린더 */
t("마감순, 마감 없는 것은 뒤로", () => { const mk = (id, dl) => { const item = note({ id, deadline: dl, deadline_quote: dl && "x" }); return { type: "notice", item, res: G.judge(item, {}, NOW) }; }; const s = G.sortForPage([mk("N1", null), mk("N2", "2026-12-31"), mk("N3", "2026-12-27")]); deep(s.todo.map((x) => x.item.id), ["N3", "N2", "N1"]); });
/* 한 장에 싣는 모양 */
const list = (...a) => a.map((item) => ({ type: item.apply ? "benefit" : "notice", item, res: G.judge(item, {}, NOW), hits: [] }));
const sheet = (...a) => G.arrange(G.sortForPage(list(...a)));
const same = (dl, x) => ben(Object.assign({ id: "same", name: "창업학점제 (창업현장실습 1·2)", get: { amount_text: "3학점" } }, x), { end: dl });
t("같은 일인 혜택은 공지에 붙이고 한 번만 보여 준다", () => { const P = sheet(note({ title: "2027학년도 1학기 창업학점제 신청" }), same("2026-12-29")); eq(P.todo.length, 1); eq(P.benefits.length, 0); eq(P.todo[0].same[0].item.id, "same"); });
t("혜택에 물어볼 것이 남아도 공지에 붙어 따라온다", () => { const P = sheet(note({ title: "창업학점제 신청 안내" }), same("2026-12-29", { manual_checks: ["들었나요?"] })); eq(P.check.length, 0); deep(P.todo[0].same[0].res.questions, ["들었나요?"]); });
t("마감이 다르거나 이름이 다르면 합치지 않는다", () => { eq(sheet(note({ title: "창업학점제 신청" }), same("2026-12-30")).benefits.length, 1); eq(sheet(note({ title: "조준장학재단 장학생 선발" }), same("2026-12-29", { name: "용운장학재단 장학생" })).benefits.length, 1); eq(sheet(note({ title: "국가장학금 1차 신청" }), same("2026-12-29", { name: "국가근로장학금 1차" })).benefits.length, 1); });
t("원래 목록은 바꾸지 않는다", () => { const S = G.sortForPage(list(note({ title: "창업학점제 신청" }), same("2026-12-29"))); G.arrange(S); eq(S.benefits.length, 1); eq(S.todo[0].same, undefined); });
t("상시 혜택은 가능한 것부터 ‘언제든’으로, 마감 있는 것은 그대로", () => { const P = sheet(ben({ id: "a", manual_checks: ["들었나요?"] }, { status: "rolling" }), ben({ id: "b" }, { status: "rolling" }), ben({ id: "c", manual_checks: ["들었나요?"] }, { end: "2026-12-31" }), ben({ id: "d" }, { status: "unknown" })); deep(P.anytime.map((x) => x.item.id), ["b", "a"]); deep(P.check.map((x) => x.item.id), ["c", "d"]); });
t("제목 줄과 아래 한 줄", () => { const P = sheet(note({}), ben({ id: "a" }, { status: "rolling" }), ben({ id: "u" }, { status: "upcoming" }), note({ id: "N002", manual_checks: ["들었나요?"] })), h = G.headline(P, 48, 48); eq(h.title.join(""), "공지 48개 중 할 일 1개"); eq(h.sub, "확인하면 되는 것 1개, 언제든 되는 혜택 1개, 곧 열리는 것 1개"); eq(G.headline(P, 0, 0).title.join(""), "지금 조건으로 받을 수 있는 혜택 1개"); });
t("인쇄: 할 일은 줄이지 않고 나머지를 줄인다", () => { const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)); const P = sheet(...many(25, (i) => note({ id: "N" + i })), ...many(20, (i) => ben({ id: "c" + i, manual_checks: ["들었나요?"] }, { end: "2026-12-31" }))); const n = G.printPlan(P); eq(n.todo, 25); eq(n.check, 3); });

const longName = "서울대학교 학생을 위한 아주 긴 이름의 장학금 신청 안내, 세미콜론; 역슬래시\\ 그리고 이모지 📢🎓👩‍💻 까지 전부 들어 있는 제목";
const ics = G.toICS([note({ title: longName, action: "줄\n바꿈", deadline_time: "18:00" }), ben({ name: "종일" }, { end: "2027-01-05" }), note({ deadline: null })], { now: NOW });
t("ics: CRLF, 75바이트", () => { ok(!/[^\r]\n/.test(ics)); ics.split("\r\n").forEach((l) => ok(Buffer.byteLength(l) <= 75, l)); ok(!ics.includes("\uFFFD")); });
t("ics: 접은 줄을 펴면 원래 글자", () => { const u = ics.replace(/\r\n /g, ""); ok(u.includes("안내\\, 세미콜론\\; 역슬래시\\\\ 그리고 이모지 📢🎓👩‍💻 까지")); ok(u.includes("줄\\n바꿈")); });
t("ics: 시각은 UTC로, 종일은 날짜로", () => { ok(ics.includes("DTSTART:20261229T090000Z")); ok(ics.includes("DTSTART;VALUE=DATE:20270105")); ok(ics.includes("DTEND;VALUE=DATE:20270106")); });
t("ics: 알림 D-3·D-1, 마감 없는 것은 뺀다", () => { eq((ics.match(/BEGIN:VALARM/g) || []).length, 4); ok(ics.includes("TRIGGER:-P3D")); ok(ics.includes("TRIGGER:-P2DT15H")); eq((ics.match(/BEGIN:VEVENT/g) || []).length, 2); });
t("ics: 같은 번호의 다른 공지가 서로 덮지 않는다", () => { const u = (x) => /UID:(.+)/.exec(G.toICS([note({ title: x })], { now: NOW }))[1]; ok(u("가") !== u("나")); eq(u("가"), u("가")); });

t("소개말 속 이름을 가린다", () => { const f = (x) => G.maskPII(x).text; eq(f("안녕하세요, 학생회장 김민수입니다."), "안녕하세요, 학생회장 [이름 가림]입니다."); eq(f("010-1234-5678 (39기 회장 이영희)"), "[전화번호 가림] (39기 회장 [이름 가림])"); eq(f("대표 이미지, 학생회장 선거입니다."), "대표 이미지, 학생회장 선거입니다."); });
t("신청서 링크를 소개 자료보다 앞에 둔다", () => { const s = "소개: https://drive.google.com/file/d/abc/view\n홈: https://example.com/home\n지원 링크: https://example.com/apply\n폼 https://forms.gle/xyz"; deep(G.safeLinks({ links: ["https://drive.google.com/file/d/abc/view", "https://example.com/home", "https://example.com/apply", "https://forms.gle/xyz"] }, s), ["https://forms.gle/xyz", "https://example.com/apply", "https://example.com/home", "https://drive.google.com/file/d/abc/view"]); });
t("마감도 조건도 없으면 원문 첫 줄을 근거로", () => { eq(G.evidence({ item: { deadline_quote: null }, res: { reasons: [] }, src: { text: "\n[자유발언자 모집]\n본문" } }), "[자유발언자 모집]"); });

const one = (text, i) => ({ date: "2026-12-2" + i, time: "10:00", sender: "학생회" + i, text });
t("링크 없는 짧은 응답 요청도 공지로 본다", () => { const sk = [], n = G.splitNotices([one("실습비 환불 방식 의견을 12월 28일까지 이 방에 응답해 주세요.", 1)], sk); eq(n.length, 1); eq(sk.length, 0); });
t("짧아서 뺀 글은 따로 남긴다", () => { const sk = [], n = G.splitNotices([one("오늘 과방 청소로 오후에는 문을 닫습니다.", 1), one("네 감사합니다", 2)], sk); eq(n.length, 0); deep(sk.map((x) => x.text), ["오늘 과방 청소로 오후에는 문을 닫습니다."]); });
t("제목 아래 줄에서 공지와 혜택 수를 나눠 적는다", () => { const P = sheet(note({ manual_checks: ["들었나요?"] }), ben({ id: "a", manual_checks: ["들었나요?"] }, { end: "2026-12-31" })); eq(G.headline(P, 1, 1).sub, "확인하면 되는 것 2개(공지 1개·혜택 1개)"); });
t("ics: 자정 마감은 제목에 시각을 적는다", () => { const u = G.toICS([note({ title: "생활비 지원", deadline: "2026-12-31", deadline_time: "24:00" })], { now: NOW }); ok(u.includes("SUMMARY:[마감 24:00] 생활비 지원")); ok(u.includes("DTSTART;VALUE=DATE:20261231")); });

/* 예시 자료 전체 흐름: 여러 날짜에서 */
["2026-12-26T12:00", "2027-02-28T23:50", "2027-12-31T00:10"].forEach((now) => t("예시 전체 흐름 " + now, () => {
  const s = sample(now), n = G.maskNotices(G.splitNotices(G.parseKakao(s.kakao))), a = G.parseAnswer(s.answer);
  eq(n.notices.length, 9); eq(a.items.length, 9); eq(n.counts.phone, 1); eq(a.errors.length, 0); eq(n.notices[0].reposts + n.notices.reduce((x, y) => x + y.reposts, 0) > 0, true);
  const by = {}; const list = n.notices.map((x) => { const item = a.items.find((i) => i.title && G.sourceOf(x).includes((i.links[0] || i.title))) ; const res = G.judge(item, s.profile, now, { sourceText: G.sourceOf(x), postedDate: x.first_date }); eq(item.id, x.id); by[x.id] = res.verdict; return { type: "notice", item, res }; });
  deep(by, { N001: "가능", N002: "가능", N003: "확인 필요", N004: "광고", N005: "해당 없음", N006: "읽기만", N007: "가능", N008: "마감", N009: "확인 필요" });
  deep(G.sortForPage(list).todo.map((x) => x.item.id), ["N001", "N007", "N002"]);
}));

console.log(pass + "/" + (pass + fails.length) + " 통과" + (fails.length ? "\n실패:\n- " + fails.join("\n- ") : ""));
process.exit(fails.length ? 1 : 0);
