/* 예시 자료 — 전부 지어낸 공지다. 실제 사람·행사·기관과 관계없다.
 * 날짜는 오늘을 기준으로 만들어서 언제 열어도 예시가 살아 있다. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
  else root.GJSample = factory(root.GJ);
})(typeof self !== "undefined" ? self : this, function (GJ) {
  "use strict";
  return function build(now) {
    const today = GJ.kstDate(now), d = (n) => GJ.addDays(today, n), wd = "일월화수목금토";
    const w = (s) => wd[new Date(s + "T00:00:00Z").getUTCDay()];
    const md = (n) => { const p = d(n).split("-"); return +p[1] + "/" + +p[2] + "(" + w(d(n)) + ")"; };
    const kr = (n) => { const p = d(n).split("-"); return +p[1] + "월 " + +p[2] + "일(" + w(d(n)) + ")"; };
    const head = (n) => { const p = d(n).split("-"); return "--------------- " + p[0] + "년 " + +p[1] + "월 " + +p[2] + "일 " + w(d(n)) + "요일 ---------------"; };
    const kakao = [
      "예시 공지방 님과 카카오톡 대화", "저장한 날짜 : " + d(0), "",
      head(-6),
      "[예시 학생회] [오전 10:12] [예시] 겨울 코딩 멘토링 멘티 모집\n방학 동안 선배와 함께 파이썬을 처음부터 배워요.\n■ 대상: 학부 재학생 또는 휴학생\n■ 활동: 주 1회 2시간, 총 6주 (4회 이상 참여 시 활동비 10만원)\n■ 신청: " + kr(2) + " 18:00까지 구글폼 제출\nhttps://example.com/form/mentoring\n문의: 홍길동 010-0000-1234",
      "[예시 학생회] [오전 10:15] 사진",
      "[예시 학생 1] [오전 10:20] 감사합니다!",
      head(-5),
      "[예시 장학팀] [오후 2:20] [예시] 한빛예시재단 생활비 장학생 선발 안내\n- 지원 자격: 학부 재학생 중 직전학기 평점 3.3 이상, 학자금 지원구간 8구간 이하\n- 지원 내용: 학기당 생활비 150만원\n- 제출 서류: 신청서, 성적증명서, 자기소개서 1부\n- 접수 마감: " + kr(5) + "까지 이메일 제출\n- 다른 재단의 생활비 장학금과 함께 받을 수 없습니다.\nhttps://example.com/scholarship/hanbit",
      "[예시 학생 2] [오후 2:31] 혹시 휴학생도 되나요?",
      "[예시 학생 3] [오후 3:02] 이모티콘",
      head(-4),
      "[예시 창업센터] [오전 9:00] [예시] 학생 창업팀 시제품 제작비 지원\n만 39세 이하 예비 창업자(사업자등록이 없는 사람)라면 신청할 수 있습니다.\n팀당 최대 300만원의 재료비를 지원하며, 선정 후 결과보고서를 제출해야 합니다.\n창업 관련 교과목 1개 이상 이수자만 지원 가능합니다.\n기한: ~" + md(9) + " 23:59\nhttps://example.com/startup/proto",
      "[예시 광고] [오전 11:40] [예시] 연말 한정! 예시안경원 전 품목 30% 할인 이벤트, 학생증을 보여 주면 추가 5% 할인까지 받아 가세요 https://example.com/ad/glasses",
      head(-3),
      "[예시 대학원] [오후 1:00] [예시] 대학원생 논문 교정비 지원\n석사 또는 박사 과정 재학생에게 영문 교정비를 1인당 30만원까지 지원합니다.\n" + kr(12) + "까지 신청서를 제출해 주세요.\nhttps://example.com/grad/proof",
      "[예시 도서관] [오후 4:10] [예시] 도서관 열람실 운영 시간 변경 안내\n방학 기간에는 평일 9시부터 18시까지 운영합니다. 주말과 공휴일에는 열지 않으니 이용에 참고해 주세요.",
      head(-2),
      "[예시 연구팀] [오후 5:30] [예시] 수면 습관 설문 참여자를 찾습니다\n온라인 설문 15분, 참여하신 분께 커피 쿠폰 5천원권을 드립니다.\n" + md(3) + "까지 선착순 200명입니다.\nhttps://example.com/survey/sleep",
      "[예시 학생회] [오후 8:00] [예시] 지난 학기 물품 대여 보증금 환급 신청\n대여 물품을 반납한 학생은 " + kr(-1) + "까지 환급 신청서를 제출해 주세요. 기간이 지나면 환급이 어렵습니다.\nhttps://example.com/refund",
      head(-1),
      "[예시 학생회] [오전 9:30] [예시] [리마인드] 겨울 코딩 멘토링 멘티 모집\n아직 신청하지 않은 분은 서둘러 주세요!\n■ 신청: " + kr(2) + " 18:00까지 구글폼 제출\nhttps://example.com/form/mentoring",
      "[예시 국제팀] [오전 11:00] [예시] 여름 해외 봉사단 사전 모집\n2주 동안 예시국에서 교육 봉사를 합니다. 항공료와 숙박비를 지원합니다.\n정규학기 2학기 이상 이수한 학부생이면 신청할 수 있고, 출국 전 교육 3회에 모두 참석해야 합니다.\n신청 마감은 " + kr(14) + "입니다.\nhttps://example.com/volunteer"
    ].join("\n");
    const N = (o) => Object.assign({ sender_org: "", kind: "모집·신청", action: null, deadline: null, deadline_time: null, deadline_quote: null, event_start: null, event_end: null, get: "", cost: "", must_do: [], rules: [], manual_checks: [], links: [], summary: "" }, o);
    const answer = [
      N({ id: "N001", title: "겨울 코딩 멘토링 멘티 모집", sender_org: "예시 학생회", action: "구글폼으로 신청하기", deadline: d(2), deadline_time: "18:00", deadline_quote: kr(2) + " 18:00까지 구글폼 제출", get: "파이썬 멘토링 6주, 4회 이상 참여하면 활동비 10만원", must_do: ["주 1회 2시간 참여"], rules: [
        { field: "level", op: "eq", value: "학부", label: "학부생", quote: "학부 재학생 또는 휴학생" }, { field: "status", op: "in", value: ["재학", "휴학"], label: "재학 중이거나 휴학 중", quote: "학부 재학생 또는 휴학생" }], links: ["https://example.com/form/mentoring"], summary: "방학 동안 선배에게 파이썬을 배우는 멘토링이에요." }),
      N({ id: "N002", title: "한빛예시재단 생활비 장학생 선발", sender_org: "예시 장학팀", action: "신청서와 서류를 이메일로 보내기", deadline: d(5), deadline_quote: kr(5) + "까지 이메일 제출", get: "학기당 생활비 150만원", must_do: ["신청서, 성적증명서, 자기소개서 1부 준비", "다른 재단 생활비 장학금과 중복 불가"], rules: [
        { field: "status", op: "eq", value: "재학", label: "학부 재학생", quote: "학부 재학생 중" }, { field: "last_gpa", op: "gte", value: 3.3, label: "직전학기 평점 3.3 이상", quote: "직전학기 평점 3.3 이상" }, { field: "income_bracket", op: "lte", value: 8, label: "학자금 지원구간 8구간 이하", quote: "학자금 지원구간 8구간 이하" }], links: ["https://example.com/scholarship/hanbit"], summary: "한 학기에 생활비 150만원을 주는 장학금이에요." }),
      N({ id: "N003", title: "학생 창업팀 시제품 제작비 지원", sender_org: "예시 창업센터", action: "지원서 내기", deadline: d(9), deadline_time: "23:59", deadline_quote: "~" + md(9) + " 23:59", get: "팀당 최대 300만원 재료비", must_do: ["선정되면 결과보고서 제출"], rules: [
        { field: "age", op: "lte", value: 39, label: "만 39세 이하", quote: "만 39세 이하" }, { field: "business_owner", op: "is_false", value: null, label: "사업자등록이 없는 사람", quote: "사업자등록이 없는 사람" }], manual_checks: ["창업 관련 교과목을 1개 이상 들었나요?"], links: ["https://example.com/startup/proto"], summary: "시제품을 만들 재료비를 지원해요." }),
      N({ id: "N004", title: "예시안경원 연말 할인", sender_org: "예시 광고", kind: "광고", links: ["https://example.com/ad/glasses"], summary: "안경 30% 할인 광고예요." }),
      N({ id: "N005", title: "대학원생 논문 교정비 지원", sender_org: "예시 대학원", action: "신청서 내기", deadline: d(12), deadline_quote: kr(12) + "까지 신청서를 제출해 주세요.", get: "영문 교정비 최대 30만원", rules: [{ field: "level", op: "in", value: ["석사", "박사", "석박통합"], label: "석사 또는 박사 과정", quote: "석사 또는 박사 과정 재학생" }], links: ["https://example.com/grad/proof"], summary: "영문 논문 교정비를 지원해요." }),
      N({ id: "N006", title: "도서관 열람실 운영 시간 변경", sender_org: "예시 도서관", kind: "안내·결과", summary: "방학에는 평일 9시부터 18시까지 열어요." }),
      N({ id: "N007", title: "수면 습관 설문 참여자 모집", sender_org: "예시 연구팀", kind: "설문", action: "15분 온라인 설문에 답하기", deadline: d(3), deadline_quote: md(3) + "까지 선착순 200명", get: "커피 쿠폰 5천원권", links: ["https://example.com/survey/sleep"], summary: "15분 설문에 답하면 커피 쿠폰을 줘요." }),
      N({ id: "N008", title: "물품 대여 보증금 환급 신청", sender_org: "예시 학생회", action: "환급 신청서 내기", deadline: d(-1), deadline_quote: kr(-1) + "까지 환급 신청서를 제출", get: "보증금 환급", links: ["https://example.com/refund"], summary: "빌린 물품의 보증금을 돌려받는 신청이에요." }),
      // 일부러 인용문을 바꿔 두었다: 코드가 원문과 달라진 문장을 잡아내는 모습을 보여 준다
      N({ id: "N009", title: "여름 해외 봉사단 사전 모집", sender_org: "예시 국제팀", action: "봉사단 신청하기", deadline: d(14), deadline_quote: "신청 마감은 " + kr(14) + "입니다.", get: "항공료와 숙박비", must_do: ["출국 전 교육 3회 모두 참석"], rules: [
        { field: "semesters_completed", op: "gte", value: 2, label: "정규학기 2학기 이상 이수", quote: "정규학기를 2학기 넘게 다닌 학부생만 신청 가능" }], links: ["https://example.com/volunteer"], summary: "2주 동안 해외에서 교육 봉사를 해요." })
    ];
    const profile = { birth_date: "2005-05-14", nationality: "KR", level: "학부", status: "재학", semesters_completed: 4, next_year: 3, college: "공과대학", department: null, gpa_total: 3.6, last_gpa: 3.7, last_score100: null, last_credits: 17, income_bracket: 6, sido: "서울", sigungu: "관악구", housing: "자취", homeless: true, employed: "아르바이트", business_owner: false, military: null, low_income: null, multi_child: null, disabled: null, interests: ["AI·개발"] };
    return { kakao, answer: "```json\n" + JSON.stringify(answer, null, 1) + "\n```", profile };
  };
});
