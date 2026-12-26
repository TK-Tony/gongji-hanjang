(function () {
  "use strict";
  // ChatGPT Edu에 공유한 공지한장 스킬의 주소. 비우면 버튼이 숨는다.
  const GPT_URL = "https://chatgpt.com/skills?skill_id=6b2f58f729dc81c2bd7cb9bb4c0de68c";
  const K_ME = "gongji-hanjang.me.v1", K_WORK = "gongji-hanjang.work.v1";
  const $ = (id) => document.getElementById(id);
  const now = () => Date.now();

  /* 모든 글자는 textContent로만 넣는다(공지·GPT 답에 태그가 섞여 있어도 실행되지 않는다) */
  function h(tag, attrs) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "on") for (const n in v) e.addEventListener(n, v[n]);
      else if (k === "class") e.className = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (let i = 2; i < arguments.length; i++) put(e, arguments[i]);
    return e;
  }
  function put(e, c) {
    if (c == null || c === false || c === "") return;
    if (Array.isArray(c)) c.forEach((x) => put(e, x)); else e.append(c.nodeType ? c : String(c));
  }
  const btn = (label, fn, cls) => h("button", { type: "button", class: cls || "btn", on: { click: fn } }, label);
  let toastT;
  function toast(s) { $("toast").textContent = s; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 2600); }
  const store = {
    get(area, k) { try { return JSON.parse(window[area].getItem(k)); } catch (e) { return null; } },
    set(area, k, v) { try { window[area].setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(area, k) { try { window[area].removeItem(k); } catch (e) { /* 저장소를 막아 둔 브라우저 */ } }
  };

  let BENEFITS = [], WARN = [];
  try { const r = GJ.checkBenefits(JSON.parse($("gj-benefits").textContent)); BENEFITS = r.list; WARN = r.warnings; } catch (e) { WARN = ["혜택 목록을 읽지 못했어요. 파일을 다시 내려받아 주세요."]; }

  const blankWork = () => ({ msgCount: 0, notices: [], counts: {}, items: {}, days: 30, badLinks: 0 });
  let S = { me: {}, answers: {}, work: blankWork(), sample: false };
  let RAW = []; // 읽어 온 메시지 원본. 메모리에만 두고 저장하지 않는다
  let stash = null;

  const saved = store.get("localStorage", K_ME);
  if (saved && typeof saved === "object") { S.me = saved.me || {}; S.answers = saved.answers || {}; }
  const savedWork = store.get("sessionStorage", K_WORK);
  if (savedWork && Array.isArray(savedWork.notices)) S.work = Object.assign(blankWork(), savedWork);
  function saveMe() { if (!S.sample) store.set("localStorage", K_ME, { me: S.me, answers: S.answers }); }
  function saveWork() { if (!S.sample) store.set("sessionStorage", K_WORK, S.work); }

  /* ---------- 1. 내 조건 ---------- */
  const yn = (y, n) => [[true, y], [false, n]];
  const range = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, f(a + i)]);
  const list = (s) => s.split(" ").map((x) => [x, x]);
  const FORM = [
    { k: "birth_date", l: "생년월일", t: "birth", ph: "예: 20050314" },
    { k: "nationality", l: "국적", t: "chips", o: [["KR", "한국"], ["foreign", "외국"]] },
    { k: "level", l: "과정", t: "chips", o: list("학부 석사 박사 석박통합") },
    { k: "status", l: "학적", t: "chips", o: list("재학 휴학 졸업예정 졸업") },
    { k: "semesters_completed", l: "마친 학기", hint: "정규학기만", t: "select", o: range(0, 12, (n) => (n ? n + "학기" : "아직 없음 (첫 학기)")) },
    { k: "next_year", l: "다음 학기 학년", t: "select", o: range(1, 6, (n) => n + "학년") },
    { k: "income_bracket", l: "학자금 지원구간", hint: "한국장학재단에서 확인", t: "select", o: range(0, 10, (n) => (n ? n + "구간" : "기초·차상위")) },
    { k: "gpa_total", l: "전체 평점", hint: "4.3 만점", t: "num", min: 0, max: 4.3, ph: "예: 3.52" },
    { k: "last_gpa", l: "직전학기 평점", hint: "4.3 만점", t: "num", min: 0, max: 4.3, ph: "예: 3.7" },
    { k: "last_credits", l: "직전학기 학점", hint: "이수한 학점", t: "num", int: true, min: 0, max: 30, ph: "예: 15" },
    { k: "sido", l: "사는 시·도", hint: "주민등록 기준", t: "select", o: list("서울 경기 인천 부산 대구 광주 대전 울산 세종 강원 충북 충남 전북 전남 경북 경남 제주") },
    { k: "sigungu", l: "사는 시·군·구", hint: "주민등록 기준", t: "text", ph: "예: 관악구" },
    { more: true },
    { k: "college", l: "단과대학", t: "select", o: ["인문대학", "사회과학대학", "자연과학대학", "간호대학", "경영대학", "공과대학", "농업생명과학대학", "미술대학", "사범대학", "생활과학대학", "수의과대학", "약학대학", "음악대학", "의과대학", "자유전공학부", "첨단융합학부", "학부대학", "대학원·기타"].map((x) => [x, x]) },
    { k: "department", l: "학과(학부)", t: "text", ph: "예: 국어국문학과" },
    { k: "last_score100", l: "직전학기 백분위", hint: "100점 만점", t: "num", min: 0, max: 100, ph: "예: 92.5" },
    { k: "housing", l: "사는 형태", t: "chips", o: list("본가 자취 기숙사") },
    { k: "homeless", l: "내 이름의 집", t: "chips", o: yn("없음", "있음") },
    { k: "employed", l: "하는 일", t: "chips", o: list("없음 아르바이트 재직") },
    { k: "business_owner", l: "사업자등록", t: "chips", o: [[false, "없음"], [true, "있음"]] },
    { k: "military", l: "병역", t: "chips", o: [["필", "마침"], ["미필", "아직"], ["복무중", "복무 중"], ["해당없음", "해당 없음"]] },
    { k: "low_income", l: "기초·차상위", t: "chips", o: yn("해당", "아님") },
    { k: "multi_child", l: "다자녀 가구", t: "chips", o: yn("해당", "아님") },
    { k: "disabled", l: "장애 등록", t: "chips", o: yn("있음", "없음") },
    { k: "interests", l: "관심 분야", hint: "마감이 없는 것 중 먼저 보여 줘요", t: "multi", wide: true, o: GJ.INTERESTS.map((x) => [x, x]) }
  ];

  function setMe(k, v) {
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) delete S.me[k]; else S.me[k] = v;
    saveMe(); renderSheet();
  }
  function field(f) {
    const id = "f-" + f.k, cur = S.me[f.k], hint = f.hint && h("span", { class: "hint" }, f.hint);
    const err = h("p", { class: "err", id: id + "-e", hidden: true });
    const bad = (input, m) => { err.textContent = m || ""; err.hidden = !m; if (m) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", id + "-e"); } else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); } };
    if (f.t === "chips" || f.t === "multi") {
      const multi = f.t === "multi", chosen = multi ? cur || [] : null;
      const opts = multi ? f.o : f.o.concat([["", "모름"]]);
      return h("div", { class: "f" + (f.wide ? " wide" : ""), id: "w-" + f.k, role: multi ? "group" : "radiogroup", "aria-labelledby": id },
        h("div", { class: "lg", id }, f.l, hint),
        h("div", { class: "chips" }, opts.map(([v, label], i) => {
          const input = h("input", { type: multi ? "checkbox" : "radio", name: f.k, value: v === "" ? "" : String(v), id: id + i });
          input.checked = multi ? chosen.includes(v) : v === "" ? cur == null : cur === v;
          input.addEventListener("change", () => setMe(f.k, multi ? f.o.map((o) => o[0]).filter((x, j) => $(id + j).checked) : v === "" ? null : v));
          return h("label", {}, input, h("span", {}, label));
        })));
    }
    let input;
    if (f.t === "select") {
      input = h("select", { id }, h("option", { value: "" }, "모름"), f.o.map(([v, l]) => h("option", { value: v }, l)));
      input.value = cur == null ? "" : String(cur);
      input.addEventListener("change", () => { const o = f.o.find((x) => String(x[0]) === input.value); setMe(f.k, o ? o[0] : null); });
    } else {
      input = h("input", { type: "text", id, placeholder: f.ph, inputmode: f.t === "birth" ? "numeric" : f.t === "num" ? "decimal" : null, maxlength: 20 });
      input.value = cur == null ? "" : String(cur);
      const read = (final) => {
        const s = input.value.trim();
        if (!s) { bad(input); return setMe(f.k, null); }
        if (f.t === "text") return setMe(f.k, s);
        if (f.t === "birth") {
          const n = s.replace(/\D/g, ""), d = n.length === 8 ? n.slice(0, 4) + "-" + n.slice(4, 6) + "-" + n.slice(6) : "";
          if (GJ.isDate(d) && d >= "1940-01-01" && d < GJ.kstDate(now())) { bad(input); if (final) input.value = d; return setMe(f.k, d); }
          if (final || n.length >= 8) { bad(input, "여덟 자리 숫자로 적어 주세요. 예: 20050314"); setMe(f.k, null); }
          return;
        }
        const n = Number(s);
        if (/^\d+(\.\d*)?$/.test(s) && n >= f.min && n <= f.max && (!f.int || Number.isInteger(n))) { bad(input); return setMe(f.k, n); }
        bad(input, f.min + "부터 " + f.max + " 사이의 숫자로 적어 주세요."); setMe(f.k, null);
      };
      input.addEventListener("input", () => read(false));
      input.addEventListener("change", () => read(true));
    }
    return h("div", { class: "f", id: "w-" + f.k }, h("label", { for: id }, f.l, hint), input, err);
  }
  function renderForm() {
    const cut = FORM.findIndex((f) => f.more), a = FORM.slice(0, cut), b = FORM.slice(cut + 1);
    const wasOpen = $("more") && $("more").open;
    $("form").replaceChildren(h("div", { class: "grid" }, a.map(field)),
      h("details", { class: "more", id: "more", open: wasOpen || b.some((f) => S.me[f.k] != null) }, h("summary", {}, "더 정확하게 보려면 " + b.length + "가지 더 적기"), h("div", { class: "grid" }, b.map(field))));
  }
  function goField(k) {
    const w = $("w-" + k); if (!w) return;
    if (w.closest("details")) w.closest("details").open = true;
    w.scrollIntoView({ block: "center", behavior: "instant" });
    const t = w.querySelector("input:checked,select,input"); if (t) t.focus({ preventScroll: true });
    w.classList.add("flash"); setTimeout(() => w.classList.remove("flash"), 1800);
  }

  /* ---------- 2. 공지 넣기 ---------- */
  async function readFile(file) {
    const buf = await file.arrayBuffer();
    try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { return new TextDecoder("euc-kr").decode(buf); }
  }
  function addText(text) {
    let m = GJ.parseKakao(text);
    if (!m.length) m = GJ.parsePlain(text);
    const key = (x) => [x.date, x.time, x.sender, x.text].join("\u0001"), have = new Set(RAW.map(key));
    RAW = RAW.concat(m.filter((x) => !x.sender || !have.has(key(x))));
    return m.length;
  }
  function digest() {
    const w = S.work, msgs = GJ.filterRecent(RAW, now(), w.days);
    const short = [], r = GJ.maskNotices(GJ.splitNotices(msgs, short));
    const before = w.notices.map((n) => n.text).join("\u0001");
    w.short = GJ.maskNotices(short.map((m) => Object.assign({ original: null }, m))).notices.map((m) => m.text.slice(0, 120)); w.msgCount = msgs.length; w.notices = r.notices; w.counts = r.counts; w.all = RAW.length;
    if (before !== r.notices.map((n) => n.text).join("\u0001")) { w.items = {}; $("ans").value = ""; $("ans-msg").replaceChildren(); }
    saveWork(); renderPut(); renderSheet();
  }
  function renderPut() {
    const w = S.work, box = $("found"), n = w.notices.length;
    box.replaceChildren();
    if (w.msgCount || RAW.length) {
      const c = w.counts, rep = w.notices.reduce((a, x) => a + x.reposts, 0);
      const hid = [c.phone && "전화번호 " + c.phone + "개", c.name && "이름 " + c.name + "개", c.student_id && "학번 " + c.student_id + "개", c.account && "계좌 " + c.account + "개"].filter(Boolean).join(", ");
      put(box, h("p", { class: "result" }, "메시지 " + w.msgCount + "개 → 공지 " + n + "개" + (hid ? ", " + hid + " 가림" : "")));
      if (rep) put(box, h("p", { class: "note" }, "다시 올라온 글 " + rep + "개는 하나로 합쳤어요."));
      if (RAW.length) {
        put(box, h("div", { class: "period", role: "radiogroup", "aria-label": "볼 기간" }, h("span", {}, "볼 기간"),
          h("div", { class: "chips" }, [[14, "최근 2주"], [30, "최근 한 달"], [0, "전부"]].map(([v, l]) => {
            const i = h("input", { type: "radio", name: "days", value: v }); i.checked = w.days === v;
            i.addEventListener("change", () => { w.days = v; digest(); });
            return h("label", {}, i, h("span", {}, l));
          }))));
      }
      if (!n) put(box, h("p", { class: "note bad" }, w.days && w.all > w.msgCount ? "이 기간에는 공지가 없어요. ‘전부’를 눌러 보세요." : "공지처럼 보이는 글을 찾지 못했어요. 60자가 넘거나 링크가 있는 글, 또는 ‘신청’과 날짜가 함께 적힌 글을 공지로 봐요."));
      put(box, btn("넣은 공지 비우기", () => { RAW = []; S.work = blankWork(); store.del("sessionStorage", K_WORK); $("raw").value = ""; $("ans").value = ""; $("ans-msg").replaceChildren(); renderPut(); renderSheet(); }, "link"));
    }
    const p = $("parts"); p.replaceChildren();
    const parts = n ? GJ.buildPromptParts(w.notices, now()) : [];
    if (!n) return put(p, h("p", { class: "note" }, "위에서 공지를 찾으면 여기에 복사 버튼이 생겨요."));
    if (parts.length > 1) put(p, h("p", { class: "note" }, "공지가 많아서 " + parts.length + "묶음으로 나눴어요. 묶음마다 새 대화에 붙여 넣고, 받은 답은 아래에 차례로 넣어 주세요."));
    put(p, h("div", { class: "row" }, parts.map((x, i) => {
      const label = "GPT에 보낼 글 복사" + (parts.length > 1 ? " (" + (i + 1) + "/" + parts.length + ")" : "");
      const b = btn(label, async () => { if (await copy(x.text)) { b.textContent = "복사했어요" + (parts.length > 1 ? " (" + (i + 1) + "/" + parts.length + ")" : ""); b.className = "btn done"; setTimeout(() => { b.textContent = label; }, 2600); } }, "btn main");
      return b;
    })));
    put(p, h("details", { class: "peek" }, h("summary", {}, "어떤 글이 전달되는지 미리 보기"), h("pre", { tabindex: 0 }, parts.map((x) => x.text).join("\n\n\n"))));
  }
  function takeAnswer() {
    const w = S.work, msg = $("ans-msg"), say = (t, bad) => put(msg, h("p", { class: "note" + (bad ? " bad" : "") }, t));
    msg.replaceChildren();
    if (!w.notices.length) return say("먼저 1번에서 공지를 넣어 주세요. 원문이 있어야 GPT의 답을 대조할 수 있어요.", true);
    const r = GJ.parseAnswer($("ans").value), known = r.items.filter((i) => w.notices.some((n) => n.id === i.id));
    known.forEach((i) => {
      const src = GJ.sourceOf(w.notices.find((n) => n.id === i.id));
      i.links = GJ.safeLinks(i, src); w.items[i.id] = i;
    });
    saveWork(); renderSheet();
    r.errors.forEach((e) => say(e, true));
    if (r.items.length > known.length) say("번호가 맞지 않는 답 " + (r.items.length - known.length) + "개는 뺐어요. 지금 넣은 공지로 받은 답인지 확인해 주세요.", true);
    if (!known.length) return;
    const left = w.notices.filter((n) => !w.items[n.id]);
    const wrong = notices().reduce((a, x) => a + x.res.quote_failures.length, 0);
    say("공지 " + w.notices.length + "개 중 " + (w.notices.length - left.length) + "개를 읽었어요." + (left.length ? " 아직 " + left.length + "개가 남았어요 (" + left.slice(0, 4).map((n) => n.id).join(", ") + (left.length > 4 ? " …" : "") + ")." : ""));
    if (wrong) say("원문과 다른 문장 " + wrong + "개를 찾아서 ‘확인하면 되는 것’으로 옮겼어요.");
    if (!left.length && !r.errors.length) go("sheet"); else if (left.length) $("ans").value = "";
  }
  function go(id) { $(id).scrollIntoView({ behavior: "instant" }); $(id).focus({ preventScroll: true }); }

  /* ---------- 3. 한 장 ---------- */
  function notices() {
    const w = S.work;
    return w.notices.filter((n) => w.items[n.id]).map((n) => {
      const item = w.items[n.id];
      return { type: "notice", item, src: n, res: GJ.judge(item, S.me, now(), { sourceText: GJ.sourceOf(n), postedDate: n.first_date, notice: n, answers: S.answers }), hits: GJ.interestHits(item, S.me) };
    });
  }
  const benefits = () => BENEFITS.map((item) => ({ type: "benefit", item, res: GJ.judge(item, S.me, now(), { answers: S.answers }), hits: GJ.interestHits(item, S.me) }));
  const nameOf = (x) => x.item.title || x.item.name;
  const getOf = (x) => (x.type === "benefit" ? (x.item.get && x.item.get.amount_text) || "" : x.item.get || "");
  const short = (d) => { const p = d.split("-"); return +p[1] + "/" + +p[2]; };

  function answer(q, v) { if (v == null) delete S.answers[q]; else S.answers[q] = v; saveMe(); renderSheet(); }

  const dueText = (x) => (x.res.deadline ? GJ.dateLabel(x.res.deadline, x.res.deadline_time) : "마감 안 적힘");
  const dueNote = (x) => (x.res.estimated && x.res.deadline ? "작년 기준 예상" : x.res.deadline_doubt ? "확인 필요" : "");
  const sameGet = (x) => getOf(x) || (x.same || []).map(getOf).find(Boolean) || "";
  const askLine = (x) => { const q = x.res.questions; return q.length ? "확인" + (q.length > 1 ? " " + q.length + "가지" : "") + ": " + q[0] : ""; };
  const MK = { 충족: ["y", "✓"], 불충족: ["n", "✗"], 모름: ["q", "?"] };
  function cond(r) {
    const line = [h("span", { class: "mk " + MK[r.result][0], "aria-label": r.result, role: "img" }, MK[r.result][1]),
      h("span", {}, r.label, r.mine && [" ", h("span", { class: "mine" }, "나: " + r.mine)], r.unverified && [" ", h("span", { class: "mine" }, "원문에 없는 문장")])];
    if (r.manual && r.result !== "모름") return h("li", { class: "flat" }, line, btn("다시 답하기", () => answer(r.label, null), "link"));
    return r.quote ? h("li", {}, h("details", {}, h("summary", {}, line), h("blockquote", {}, r.unverified ? "GPT가 옮긴 문장: " : "", "“" + r.quote + "”"))) : h("li", { class: "flat" }, line);
  }
  const bul = (a) => (a.length > 1 ? h("ul", {}, a.map((x) => h("li", {}, x))) : a[0]);
  function facts(x, k) {
    const i = x.item, r = x.res, b = x.type === "benefit", ap = i.apply || {}, L = [];
    const add = (t, ...c) => { const v = c.filter((y) => y && (!Array.isArray(y) || y.length)); if (v.length) L.push(h("div", {}, h("dt", {}, t), h("dd", {}, v))); };
    if (b) add("받는 것", (i.get.amount_text || i.get.type) && h("p", { class: "big" }, i.get.amount_text || i.get.type), i.get.duration && h("p", { class: "warn" }, i.get.duration));
    else add("받는 것", i.get && h("p", { class: "big" }, i.get), (x.same || []).map((y) => [h("p", { class: "big" }, getOf(y)), h("p", { class: "warn" }, "혜택 목록의 ‘" + nameOf(y) + "’과(와) 같은 일이라 하나로 합쳤어요." + (y.res.verdict === "예정" && y.res.start ? " 신청 시작: " + GJ.dateLabel(y.res.start) : ""))]));
    if (b) add("해야 할 것", ap.method && h("p", {}, ap.method), (ap.docs || []).filter(Boolean).length > 0 && h("p", {}, "서류: " + ap.docs.filter(Boolean).join(", ")), (i.must_do || []).filter(Boolean).length > 0 && h("p", {}, "받은 뒤: " + i.must_do.filter(Boolean).join(" / ")));
    else add("해야 할 것", bul([i.action].concat(i.must_do).filter(Boolean)), i.cost && h("p", {}, "드는 돈: " + i.cost));
    const conds = r.reasons.filter((c) => k !== "check" || !(c.manual && c.result === "모름")); // 물어볼 것은 위 질문 칸에 이미 있다
    const waiting = r.reasons.length - conds.length;
    add("내가 되는지", conds.length ? h("ul", { class: "cond" }, conds.map(cond)) : !waiting && h("p", { class: "warn" }, "따로 적힌 조건이 없어요."));
    const dl = r.deadline ? GJ.dateLabel(r.deadline, r.deadline_time) + (r.estimated ? " (작년 기준 예상)" : "") : b ? (ap.status === "rolling" ? "언제든 신청할 수 있어요" : r.start ? GJ.dateLabel(r.start) + "부터" + (r.estimated ? " (작년 기준 예상)" : "") : "날짜를 찾지 못했어요") : "공지에 적혀 있지 않아요";
    add("마감", h("p", {}, dl), !b && i.deadline_quote && !r.deadline_doubt && h("p", { class: "warn" }, "원문: “" + i.deadline_quote + "”"), b && ap.note && h("p", { class: "warn" }, ap.note));
    if (b) add("조심할 것", (i.watch_out || []).filter(Boolean).length > 0 && bul(i.watch_out.filter(Boolean)));
    if (b && i.verified !== "official-text") add("참고", h("p", { class: "warn" }, i.verified === "image-only" ? "공고가 이미지여서 글자를 그대로 대조하지 못했어요. 원문을 꼭 확인해 주세요." : "공식 공고가 아닌 곳에서 확인한 내용이에요. 원문을 꼭 확인해 주세요."));
    return h("dl", {}, L);
  }
  function feet(x, k) {
    const links = (y) => (y.type === "benefit" ? (y.item.sources || []).map((s) => [s.url, "출처: " + (s.title || s.publisher || "출처")]) : y.item.links.map((u, n) => [u, "신청·안내 링크" + (y.item.links.length > 1 ? " " + (n + 1) : "")])).filter((u) => /^https?:\/\//i.test(u[0] || ""));
    const seen = (x.same || []).reduce((a, y) => a.concat(links(y)), links(x));
    const cal = k === "upcoming" ? x.res.start : x.res.deadline;
    return [h("div", { class: "foot" }, seen.map((u) => h("a", { href: u[0], target: "_blank", rel: "noopener noreferrer" }, u[1])),
      cal && btn("캘린더에 넣기", () => saveIcs([x], k === "upcoming"), "link"),
      x.src && h("details", { class: "src" }, h("summary", {}, "공지 원문 보기"), h("pre", { tabindex: 0 }, GJ.sourceOf(x.src))))];
  }
  function asks(x) {
    return h("ul", { class: "ask" }, x.res.details.filter((d) => x.res.questions.includes(d.text)).map((d) => h("li", {}, h("p", {}, d.text),
      d.kind === "field" ? h("div", { class: "row" }, btn("내 조건에 적기", () => goField(d.field)))
        : d.ok === false ? h("div", { class: "row" }, btn("예", () => answer(d.text, true)), btn("아니요", () => answer(d.text, false))) // '아니요'가 자격이 되는 질문
        : d.answerable && h("div", { class: "row" }, // '네/아니요'는 "받고 있지 않나요?" 같은 질문에서 뜻이 뒤집히므로 쓰지 않는다
        btn(d.kind === "apply" || /확인했나요\?$/.test(d.text) ? "확인했어요" : d.kind === "deadline" ? "마감일이 맞아요" : "조건에 맞아요", () => answer(d.text, true)),
        d.kind !== "apply" && d.kind !== "deadline" && btn("안 맞아요", () => answer(d.text, false))))));
  }
  const openCards = new Set(), shown = { todo: 30, benefits: 12, check: 12, anytime: 12, upcoming: 8 }, folds = new Set();
  const HEADS = { todo: ["남은 날", "할 일", "마감", "근거 원문"], benefits: ["남은 날", "혜택과 신청 방법", "마감", "받는 것"], check: ["남은 날", "이름과 확인할 것", "마감", "받는 것"], anytime: ["혜택", "받는 것", "지금 상태"], upcoming: ["시작", "이름과 받는 것", "남은 날", "마감"] };
  function cells(x, k) {
    const i = x.item, r = x.res, n = r.questions.length;
    const dd = (t, c) => h("span", { class: "dd" + (c || "") }, t), text = (a) => h("span", { class: "t" }, h("b", {}, nameOf(x)), a && h("span", {}, a));
    if (k === "anytime" || k === "undated") return [text(), h("span", { class: "ev" }, getOf(x)), h("span", { class: n || k === "undated" ? "du" : "du ok" }, k === "undated" ? "날짜 미정" : n ? "확인 " + n + "가지" : "바로 가능")];
    if (k === "upcoming") return [dd(r.start ? short(r.start) : "미정"), text(getOf(x)), h("span", { class: "du" }, r.start ? r.opens_in + "일 뒤 시작" : "시작일 미정", r.estimated && h("small", {}, "작년 기준 예상")), h("span", { class: "ev" }, r.deadline ? "마감 " + dueText(x) : "마감 안 적힘")];
    const ev = GJ.evidence(x);
    return [r.deadline ? dd(GJ.ddayLabel(r.dday), r.dday >= 0 && r.dday <= 3 ? " near" : "") : dd("미정", " none"), text(k === "check" ? askLine(x) : x.type === "benefit" ? i.apply.method : i.action),
      h("span", { class: "du" }, dueText(x), dueNote(x) && h("small", {}, dueNote(x))), h("span", { class: "ev" }, k === "todo" ? ev && "“" + ev + "”" : sameGet(x))];
  }
  function row(x, k) {
    const i = x.item, b = x.type === "benefit", id = b ? i.id : "n:" + i.id;
    const org = b ? [i.org, i.category] : [i.sender_org, i.kind], line = b ? i.one_line : i.summary, ask = k !== "upcoming" && k !== "undated";
    return h("details", { class: "it", open: openCards.has(id), on: { toggle: (e) => { if (e.target.classList.contains("it")) openCards[e.target.open ? "add" : "delete"](id); } } }, h("summary", {}, cells(x, k)),
      h("div", { class: "body" }, h("p", { class: "by" }, org.concat(x.hits.map((t) => "관심: " + t)).filter(Boolean).join(" · ")), line && h("p", { class: "one" }, line),
        ask && [x].concat(x.same || []).filter((y) => y.res.questions.length).map(asks), facts(x, k === "anytime" ? "check" : k), feet(x, k)));
  }
  const rows = (k, a) => h("div", { class: "rows" + (k === "anytime" || k === "undated" ? " any" : "") }, HEADS[k] && h("div", { class: "hd", "aria-hidden": "true" }, HEADS[k].map((t) => h("span", {}, t))), a.map((x) => row(x, k)));

  const why = {
    none: (x) => x.res.reasons.filter((r) => r.result === "불충족").map((r) => "✗ " + r.label + (r.mine && r.mine !== "모름" ? " (나: " + r.mine + ")" : "")).join(", "),
    closed: (x) => (x.res.deadline ? GJ.dateLabel(x.res.deadline, x.res.deadline_time) + "에 끝났어요" : x.type === "benefit" ? (x.item.apply.note || "지금은 신청을 받지 않아요") : "이미 끝난 행사예요"),
    read: (x) => x.item.summary || "할 일이 없는 안내예요", ad: (x) => x.item.summary || "광고예요"
  };
  function fold(k, title, items, reason) {
    if (!items.length) return null;
    return h("details", { class: "fold", open: folds.has(k), on: { toggle: (e) => folds[e.target.open ? "add" : "delete"](k) } }, h("summary", {}, title, h("span", {}, items.length + "개")),
      h("ul", {}, items.map((x) => {
        const url = x.type && (x.type === "benefit" ? ((x.item.sources || [])[0] || {}).url : x.item.links[0]);
        const redo = x.res && x.res.reasons.filter((r) => r.manual && r.result === "불충족");
        return h("li", {}, h("b", {}, x.type ? nameOf(x) : x.title), h("p", {}, reason(x), /^https?:/i.test(url || "") && [" ", h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "원문")]), redo && redo.map((r) => btn("다시 답하기", () => answer(r.label, null), "link")));
      })));
  }

  let PAGE = null;
  const heading = (P) => GJ.headline(P, S.work.notices.length, Object.keys(S.work.items).length);
  function renderSheet() {
    const all = GJ.sortForPage(notices().concat(benefits())), P = PAGE = GJ.arrange(all), box = $("sheet"), w = S.work;
    const read = Object.keys(w.items).length, filled = Object.keys(S.me).length;
    const lost = w.notices.filter((n) => !w.items[n.id]).map((n) => ({ title: n.id + " " + ((n.original || n.text).split("\n")[0] || "").slice(0, 60) }));
    const today = GJ.kstDate(now());
    $("nav-count").textContent = read ? "할 일 " + P.todo.length + "개" : "혜택 " + all.benefits.length + "개";
    $("live").textContent = !BENEFITS.length ? "" : filled ? "지금 조건으로 받을 수 있는 혜택 " + all.benefits.length + "개, 확인하면 되는 혜택 " + all.check.filter((x) => x.type === "benefit").length + "개" : "고르기 시작하면 받을 수 있는 혜택이 여기에 나와요.";
    const keep = document.activeElement && box.contains(document.activeElement);
    box.replaceChildren();
    put(box, h("p", { class: "when" }, today.slice(0, 4) + "년 " + GJ.dateLabel(today) + " 기준" + (S.sample ? " · 예시" : "")));
    if (WARN.length) put(box, h("p", { class: "tip", id: "bad-benefits" }, "혜택 목록에 고칠 것이 " + WARN.length + "건 있어요. " + WARN.join(" ")));
    if (S.sample) put(box, h("p", { class: "tip", style: "margin:.6rem 0 1.25rem" }, h("b", {}, "예시예요. "), "공지와 학생은 지어낸 것이고, 혜택은 이 도구에 담긴 목록이에요. ", btn("예시 닫기", closeSample, "link")));
    if (!filled && !read) {
      put(box, [h("h2", { class: "top", id: "h-sheet" }, "내 조건을 하나만 골라도 바로 채워져요"),
        h("p", { class: "empty" }, BENEFITS.length ? "준비된 혜택 " + BENEFITS.length + "개를 내 조건과 맞춰 볼게요. 공지는 나중에 넣어도 괜찮아요." : "아직 담긴 혜택이 없어요. 2번에서 공지를 넣으면 할 일을 정리해 드려요."),
        h("div", { class: "tools" }, btn("내 조건 고르러 가기", () => goField("birth_date"), "btn main"), !S.sample && btn("예시로 보기", openSample))]);
      renderPrint(P); return;
    }
    const head = heading(P);
    put(box, h("h2", { class: "top", id: "h-sheet" }, head.title.map((t, n) => (n % 2 ? h("em", {}, t) : t))));
    if (head.sub) put(box, h("p", { class: "more-line" }, head.sub.split(", ").map((t, i) => [i > 0 && " ", h("span", {}, t + (i < head.sub.split(", ").length - 1 ? "," : ""))])));
    put(box, h("div", { class: "tools" }, btn("캘린더 저장 (.ics)", () => saveIcs()), btn("인쇄 · PDF", () => window.print()), btn("텍스트 복사", async () => { if (await copy(asText(P))) toast("한 장을 글로 복사했어요."); })));
    if (w.notices.length && !read) put(box, h("p", { class: "tip" }, "공지 " + w.notices.length + "개를 찾아 두었어요. GPT의 답을 붙여 넣으면 할 일이 여기에 나와요."));

    // 하나만 채우면 가장 많이 풀리는 조건을 알려 준다
    const miss = {}; P.check.concat(P.anytime).forEach((x) => x.res.missing.forEach((m) => (miss[m] = (miss[m] || 0) + 1)));
    const best = Object.keys(miss).sort((a, b) => miss[b] - miss[a])[0];
    if (best && miss[best] >= 2) put(box, h("p", { class: "tip" }, "‘" + GJ.FIELDS[best][0] + "’ 하나를 적으면 " + miss[best] + "개의 조건이 풀려요. ", btn("적으러 가기", () => goField(best), "link")));

    const sec = (k, title, say, empty) => {
      if (!P[k].length && !empty) return;
      const lim = shown[k], a = k === "upcoming" ? P[k].filter(GJ.isDated) : P[k], late = k === "upcoming" ? P[k].filter((x) => !GJ.isDated(x)) : [];
      put(box, h("section", { class: "sec", id: "s-" + k }, h("h3", {}, title, h("span", {}, P[k].length + "개")), say && a.length > 0 && h("p", { class: "say" }, say),
        a.length ? rows(k, a.slice(0, lim)) : !late.length && h("p", { class: "empty" }, empty),
        a.length > lim && h("div", { class: "row" }, btn("나머지 " + (a.length - lim) + "개 더 보기", () => { shown[k] = 999; renderSheet(); })),
        late.length > 0 && h("details", { class: "fold", open: folds.has("late"), on: { toggle: (e) => { if (e.target.classList.contains("fold")) folds[e.target.open ? "add" : "delete"]("late"); } } }, h("summary", {}, "날짜가 아직 안 나온 것", h("span", {}, late.length + "개")), rows("undated", late))));
    };
    sec("todo", "지금 할 일", null, read ? "조건에 맞고 마감이 남은 일이 없어요. 아래 ‘확인하면 되는 것’도 살펴봐 주세요." : null);
    sec("benefits", "받을 수 있는 혜택", null, BENEFITS.length ? null : "아직 담긴 혜택이 없어요.");
    sec("check", "확인하면 되는 것", "줄을 누르고 질문에 답하면 바로 다시 나눠 드려요.");
    sec("anytime", "언제든 신청할 수 있는 것", null);
    sec("upcoming", "곧 열리는 것", null);
    const f = [fold("none", "해당 없음", P.none, why.none), fold("closed", "마감", P.closed, why.closed), fold("read", "읽기만", P.read, why.read), fold("ad", "광고", P.ad, why.ad),
      read > 0 && fold("lost", "GPT가 아직 읽지 않은 공지", lost, () => "2번에서 이 공지가 든 답을 더 붙여 넣어 주세요."),
      fold("short", "짧아서 공지로 보지 않은 글", (w.short || []).map((title) => ({ title })), () => "할 일이 있는지 직접 봐 주세요.")].filter(Boolean);
    if (f.length) put(box, h("section", { class: "sec" }, h("h3", {}, "뺀 것과 그 이유"), f));
    if (keep) box.focus({ preventScroll: true });
    renderPrint(P);
  }

  /* ---------- 내보내기 ---------- */
  function saveIcs(only, begin) {
    const pick = only || PAGE.todo.concat(PAGE.benefits, PAGE.upcoming);
    const starts = (begin ? only : PAGE.upcoming).map((x) => x.item.id);
    const items = pick.filter((x) => (starts.includes(x.item.id) && x.res.start) || x.res.deadline);
    if (!items.length) return toast("날짜가 있는 항목이 아직 없어요.");
    const url = URL.createObjectURL(new Blob([GJ.toICS(items.map((x) => x.item), { now: now(), starts })], { type: "text/calendar;charset=utf-8" }));
    const a = h("a", { href: url, download: "공지한장-" + GJ.kstDate(now()) + ".ics" }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast("일정 " + items.length + "개를 저장했어요. 파일을 열면 캘린더에 들어가요.");
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 아래 방법으로 한 번 더 */ }
    const t = h("textarea", { class: "vh", readonly: true }); t.value = text; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    t.remove(); if (!ok) toast("복사하지 못했어요. ‘미리 보기’를 열어 직접 복사해 주세요.");
    return ok;
  }
  const whenText = (x) => (x.res.deadline ? GJ.ddayLabel(x.res.dday) + ", " + GJ.dateLabel(x.res.deadline, x.res.deadline_time) : "마감 안 적힘");
  const linkOf = (x) => (x.type === "benefit" ? ((x.item.sources || [])[0] || {}).url : x.item.links[0]) || "";
  function asText(P) {
    const head = heading(P), L = ["공지한장 (" + GJ.kstDate(now()) + " 기준" + (S.sample ? ", 예시" : "") + ")", head.title.join(""), head.sub].filter(Boolean);
    const sec = (t, a, f) => { if (a.length) { L.push("", "[" + t + "]"); a.forEach((x) => f(x).filter(Boolean).forEach((s, i) => L.push((i ? "  " : "- ") + s))); } };
    const also = (x) => (x.same || []).reduce((a, y) => a.concat("받는 것: " + getOf(y), y.res.questions.map((q) => "확인: " + q), linkOf(y)), []);
    const base = (x) => [nameOf(x) + " (" + whenText(x) + ")", getOf(x) && "받는 것: " + getOf(x), x.type === "benefit" ? x.item.apply.method && "해야 할 것: " + x.item.apply.method : "해야 할 것: " + x.item.action, linkOf(x)].concat(also(x));
    sec("지금 할 일", P.todo, base); sec("받을 수 있는 혜택", P.benefits, base);
    sec("확인하면 되는 것", P.check, (x) => [nameOf(x) + " (" + whenText(x) + ")"].concat(x.res.questions.map((q) => "확인: " + q), linkOf(x), also(x)));
    sec("언제든 신청할 수 있는 것", P.anytime, (x) => [nameOf(x) + ": " + getOf(x) + (x.res.questions.length ? " (확인 " + x.res.questions.length + "가지)" : " (바로 가능)"), linkOf(x)]);
    sec("곧 열리는 것", P.upcoming.filter(GJ.isDated), (x) => [nameOf(x) + " (" + (x.res.start ? GJ.dateLabel(x.res.start) + " 시작" + (x.res.estimated ? ", 작년 기준 예상" : "") : "날짜 미정") + ")", getOf(x), linkOf(x)]);
    const late = P.upcoming.filter((x) => !GJ.isDated(x)); if (late.length) L.push("", "날짜가 아직 안 나온 것 " + late.length + "개: " + late.map(nameOf).join(", "));
    return L.join("\n");
  }
  // 인쇄용: 화면과 따로 만든 촘촘한 A4 한 장
  function renderPrint(P) {
    const box = $("print"), n = GJ.printPlan(P), head = heading(P), s = (...c) => h("span", {}, c);
    box.replaceChildren();
    put(box, [h("header", {}, h("b", {}, "공지한장"), h("span", {}, GJ.kstDate(now()) + " 기준" + (S.sample ? " (예시)" : ""))), h("h1", {}, head.title.join("")), head.sub && h("p", {}, head.sub)]);
    [["todo", "지금 할 일", "todo"], ["benefits", "받을 수 있는 혜택", "two"], ["check", "확인하면 되는 것", "two"], ["anytime", "언제든 신청할 수 있는 것", "one"], ["upcoming", "곧 열리는 것", "one soon"]].forEach(([k, title, cls]) => {
      if (!P[k].length) return;
      put(box, h("section", { class: cls }, h("h2", {}, title, s(P[k].length + "개")), P[k].slice(0, n[k]).map((x) => {
        const r = x.res, name = h("b", {}, nameOf(x)), q = r.questions.length, ev = GJ.evidence(x);
        return h("div", { class: "p" }, h("i"), k === "anytime" ? [name, h("small", {}, getOf(x)), s(q ? "확인 " + q + "가지" : "바로 가능")]
          : k === "upcoming" ? [s((r.start ? short(r.start) : "미정") + (r.estimated ? " 예상" : "")), name, h("small", {}, getOf(x))]
          : [h("b", {}, r.deadline ? GJ.ddayLabel(r.dday) : "미정"), s(s(name), s(k === "todo" ? x.item.action : k === "check" ? askLine(x) : x.item.apply.method || "출처에서 신청 방법 확인")), s(dueText(x).replace("월 ", "/").replace("일(", "(")), h("small", {}, k === "todo" ? ev && "“" + ev + "”" : sameGet(x))]);
      }), n[k] < P[k].length && h("p", { class: "rest" }, "이 밖에 " + (P[k].length - n[k]) + "개는 화면에서 볼 수 있어요.")));
    });
    put(box, h("p", { class: "end" }, "신청하기 전에 원문을 한 번 더 확인해 주세요."));
  }

  /* ---------- 예시 ---------- */
  function openSample() {
    if (S.sample) return go("sheet");
    stash = { S, RAW, raw: $("raw").value, ans: $("ans").value };
    const s = window.GJSample(now());
    S = { me: s.profile, answers: {}, work: blankWork(), sample: true }; RAW = [];
    addText(s.kakao); renderForm(); digest();
    $("raw").value = s.kakao; $("ans").value = s.answer; takeAnswer();
    $("sample-bar").hidden = false; $("btn-sample").hidden = true;
    go("sheet");
  }
  function closeSample() {
    S = stash.S; RAW = stash.RAW; $("raw").value = stash.raw; $("ans").value = stash.ans; stash = null;
    $("ans-msg").replaceChildren(); $("sample-bar").hidden = true; $("btn-sample").hidden = false;
    renderForm(); renderPut(); renderSheet(); window.scrollTo(0, 0);
  }

  /* ---------- 시작 ---------- */
  $("form").addEventListener("submit", (e) => e.preventDefault());
  $("btn-sample").addEventListener("click", openSample);
  $("btn-sample-close").addEventListener("click", closeSample);
  $("btn-wipe").addEventListener("click", () => {
    if (!window.confirm("이 브라우저에 저장된 내 조건, 답, 공지를 모두 지울까요?")) return;
    store.del("localStorage", K_ME); store.del("sessionStorage", K_WORK);
    S.me = {}; S.answers = {}; S.work = blankWork(); RAW = []; $("raw").value = ""; $("ans").value = ""; $("ans-msg").replaceChildren();
    renderForm(); renderPut(); renderSheet(); toast("모두 지웠어요.");
  });
  $("btn-raw").addEventListener("click", () => {
    if (!$("raw").value.trim()) return toast("먼저 공지를 붙여 넣어 주세요.");
    addText($("raw").value); digest();
  });
  async function files(fs) {
    for (const f of fs) {
      if (/\.zip$/i.test(f.name)) { toast("압축을 푼 뒤 안에 있는 .txt 파일을 넣어 주세요."); continue; }
      try { addText(await readFile(f)); } catch (e) { toast("파일을 읽지 못했어요. .txt 파일인지 확인해 주세요."); }
    }
    digest();
  }
  $("file").addEventListener("change", (e) => { files(Array.from(e.target.files)).then(() => { $("file").value = ""; }); });
  const drop = $("drop");
  ["dragover", "drop"].forEach((n) => window.addEventListener(n, (e) => e.preventDefault())); // 빗나가 놓아도 페이지가 바뀌지 않게
  ["dragenter", "dragover"].forEach((n) => drop.addEventListener(n, () => drop.classList.add("over")));
  ["dragleave", "drop"].forEach((n) => drop.addEventListener(n, () => drop.classList.remove("over")));
  drop.addEventListener("drop", (e) => files(Array.from(e.dataTransfer.files)));
  $("btn-ans").addEventListener("click", takeAnswer);
  if (GPT_URL) { $("gpt-open").hidden = false; $("gpt-open").href = GPT_URL; }
  const seen = BENEFITS.reduce((a, b) => (b.sources || []).reduce((x, s) => (s.accessed > x ? s.accessed : x), a), "");
  if (seen) $("bdate").textContent = "혜택 정보는 " + seen + "에 확인한 내용이에요.";
  let day = GJ.kstDate(now());
  document.addEventListener("visibilitychange", () => { if (!document.hidden && GJ.kstDate(now()) !== day) { day = GJ.kstDate(now()); renderSheet(); } });
  renderForm(); renderPut(); renderSheet();
})();
