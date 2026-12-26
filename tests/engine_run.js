/* crosscheck.py가 부른다: node engine_run.js 입력.json 출력.json engine.js — engine.js로 같은 일을 하고 결과를 적는다. */
"use strict";
const fs = require("fs"), [, , inFile, outFile, engine] = process.argv, G = require(engine), q = JSON.parse(fs.readFileSync(inFile, "utf8")), out = {};
const clock = (f) => { const t = process.hrtime.bigint(); const v = f(); return [v, Number(process.hrtime.bigint() - t) / 1e9]; };
out.files = q.files.map((f) => {
  const [msgs, a] = clock(() => G.parseKakao(fs.readFileSync(f.path, "utf8")));
  const [split, b] = clock(() => G.splitNotices(msgs));
  const windows = f.windows.map(([now, days]) => G.maskNotices(G.splitNotices(G.filterRecent(msgs, now, days))));
  return { msgs, split, masked: G.maskNotices(split), windows, seconds: [a, b] };
});
const ids = (P) => Object.keys(P).map((k) => [k, P[k].map((x) => [x.item.id, (x.same || []).map((y) => y.item.id)])]);
const sheet = (list, total, read) => { const P = G.arrange(G.sortForPage(list)), h = G.headline(P, total, read); return [ids(P), h.title, h.sub, G.printPlan(P), P.todo.map(G.evidence)]; };
const page = (list) => { const P = G.sortForPage(list); return Object.keys(P).map((k) => [k, P[k].map((x) => x.item.id)]); };
out.benefits = q.profiles.map((p) => {
  const list = q.benefits.map((item) => ({ type: "benefit", item, res: G.judge(item, p.profile, p.now, { answers: p.answers }), hits: G.interestHits(item, p.profile) }));
  const P = G.sortForPage(list), starts = P.upcoming.map((x) => x.item.id);
  return { res: list.map((x) => x.res), hits: list.map((x) => x.hits), page: page(list), sheet: sheet(list, 0, 0), ics: G.toICS(P.benefits.concat(P.upcoming).map((x) => x.item), { now: p.now, starts }) };
});
out.notices = q.notices.map((c) => {
  const a = G.parseAnswer(c.answer);
  const list = a.items.map((item) => { item.links = G.safeLinks(item, c.source); return { type: "notice", item, res: G.judge(item, c.profile, c.now, { sourceText: c.source, postedDate: c.posted, notice: c.notice, answers: c.answers }), hits: G.interestHits(item, c.profile) }; });
  return { items: a.items, errors: a.errors.length, res: list.map((x) => x.res), page: page(list), ics: G.toICS(a.items, { now: c.now }) };
});
out.sheets = q.sheets.map((c) => sheet(c.notices.map((item) => ({ type: "notice", item, res: G.judge(item, c.profile, c.now), hits: G.interestHits(item, c.profile) }))
  .concat(q.benefits.map((item) => ({ type: "benefit", item, res: G.judge(item, c.profile, c.now, { answers: c.answers }), hits: G.interestHits(item, c.profile) }))), c.notices.length, c.notices.length));
out.marks = q.marks.map((m) => G.compareDeadline(...m));
out.broken = G.checkBenefits(q.broken);
out.names = q.names.map(([a, b]) => G.nameMatch(a, b));
out.texts = q.texts.map((t) => ({ kakao: G.parseKakao(t), plain: G.parsePlain(t), split: G.splitNotices(G.parsePlain(t)), kakaoSplit: G.maskNotices(G.splitNotices(G.parseKakao(t))), mask: G.maskPII(t, { senders: ["홍길동", "김영희 24 컴공"] }) }));
fs.writeFileSync(outFile, JSON.stringify(out));
