# 공지한장

카카오톡 공지방 내보내기 파일을 넣으면, 쌓인 공지에서 **내가 할 일**만 마감순 한 장으로 정리해요.
내 조건(학년, 학적, 사는 곳, 지원구간 등)에 맞춰 장학금과 청년 혜택도 가능, 확인 필요, 해당 없음으로 나눠요.
모든 마감과 조건 옆에는 공지 원문 문장이 붙어 있어서 바로 확인할 수 있어요.

![결과 화면. 공지 20개 중 할 일 11개가 남은 날, 할 일, 마감, 근거 원문 순서로 나온다](docs/result-desktop.png)

화면 속 공지는 모두 지어낸 예시예요. [휴대전화 화면](docs/result-mobile.png), [인쇄한 A4 한 장](docs/print-a4.png), [웹 페이지](docs/web-app.png)도 볼 수 있어요.

## 쓰는 법

카카오톡 공지방에서 **대화 내용 내보내기**를 하면 .txt(휴대전화는 .zip일 때도 있음) 파일이 생겨요.

### 1. ChatGPT Edu의 공지한장 스킬 (추천)

1. 서울대 계정으로 로그인한 ChatGPT Edu에서 [공지한장 스킬](https://chatgpt.com/skills?skill_id=6b2f58f729dc81c2bd7cb9bb4c0de68c)을 열고 **+ 추가**를 눌러요. 한 번만 하면 돼요.
2. 새 채팅을 열어 카톡 파일을 올리고 `공지한장으로 이번 주 할 일만 정리해 주세요`라고 보내요.
3. 내 조건을 물으면 아는 것만 답해요. 이름과 학번은 필요 없어요.
4. 한 장을 읽고, 필요하면 `한장.html`(인쇄용)과 `한장.ics`(캘린더)를 받아요.

### 2. Codex 스킬

1. 이 저장소의 `skill` 폴더를 `~/.agents/skills/gongji-hanjang`으로 복사해요.
   ```
   mkdir -p ~/.agents/skills && cp -r skill ~/.agents/skills/gongji-hanjang
   ```
2. 카톡 파일이 있는 폴더에서 Codex를 열고 `$gongji-hanjang 이 카톡 파일에서 이번 주 할 일만 정리해 줘`라고 말해요.
3. `work/한장.html`을 열어요. Python 3.10 이상이면 되고, 따로 설치할 것은 없어요.

### 3. 웹 페이지

1. `web/index.html`을 내려받아 브라우저로 열고 내 조건을 골라요. 혜택은 여기서 바로 나와요.
2. 카톡 파일을 넣고 **GPT에 보낼 글 복사**를 눌러 ChatGPT에 붙여 넣어요.
3. GPT의 답을 다시 붙여 넣고 **한 장 만들기**를 눌러요.

## 원칙: 읽는 일은 AI, 판정은 규칙, 근거는 원문

| 누가 | 하는 일 |
|---|---|
| AI | 공지를 읽고 할 일, 마감, 조건을 정해진 칸에 옮겨요. 근거 문장은 원문 그대로 복사해요. |
| 규칙(코드) | 옮긴 문장이 원문에 정말 있는지 대조하고, 마감이 지났는지와 내가 조건에 맞는지를 판정해요. |
| 나 | 코드가 알 수 없는 것만 답해요. 원문과 다른 문장은 ‘확인하면 되는 것’으로 보내요. |

같은 입력에는 늘 같은 판정이 나와요. AI가 마감의 날짜, 연도, 시각을 원문과 다르게 옮기거나 원문의 요일이 날짜와 안 맞으면 ‘확인하면 되는 것’으로 보내요. “오늘까지” 같은 말은 공지가 올라온 날로 계산해 대조해요.

## 폴더

| 위치 | 내용 |
|---|---|
| `skill/` | Codex 스킬. `scripts/gongji.py`가 나누기, 가리기, 대조, 판정을 모두 해요 |
| `skill/benefits.json` | 혜택 89개 (2026년 12월 26일에 확인) |
| `web/index.html` | 파일 하나로 된 웹 페이지. 소스는 `web/src/` |
| `tests/` | 시험과 지어낸 예시 카톡 |
| `라벨기준.md` | 정확도 시험에서 정답을 매긴 기준 |

## 혜택 더하기

1. `skill/benefits.json` 배열에 항목을 하나 더해요. 공고에서 직접 본 것만 적고, 못 본 값은 `null`로 둬요.
   ```json
   {
    "id": "example-scholarship", "name": "예시재단 장학생 (2027년)", "org": "예시재단", "category": "재단장학",
    "one_line": "한 학기에 생활비 200만원을 받아요.",
    "get": {"type": "돈", "amount_text": "학기당 200만원", "krw_max": 2000000, "duration": "한 학기"},
    "must_do": [], "watch_out": ["다른 재단 장학금과 함께 받을 수 없어요."],
    "apply": {"start": "2027-01-04", "end": "2027-01-15", "end_time": "18:00", "status": "open", "basis": "확정", "note": "", "method": "재단 홈페이지에서 신청", "docs": ["성적증명서"]},
    "rules": [{"field": "gpa_total", "op": "gte", "value": 3.0, "label": "전체 평점 3.0 이상", "quote": "전체 평점 3.0/4.3 이상인 자"}],
    "manual_checks": ["지금 다른 재단 장학금을 안 받고 있나요?"],
    "sources": [{"title": "2027년 장학생 선발 공고", "url": "https://example.com/notice", "publisher": "예시재단", "official": true, "accessed": "2026-12-26"}],
    "verified": "official-text"
   }
   ```
2. `quote`는 공고 문장을 그대로 복사해요. 내 조건 칸으로 판단할 수 없는 것은 `manual_checks`에 “예”라고 답하면 자격이 되는 질문으로 적어요. “아니요”가 자격이 되는 질문은 `{"q": "지금 다른 장학금을 받고 있나요?", "ok": false}`로 적어요.
   - 예외가 있는 조건에는 `unless`를 붙여요. 예: 성적 조건에 `"unless": {"field": "disabled", "op": "is_true"}`를 붙이면 장애 학생에게는 그 조건을 보지 않아요.
3. `python3 web/src/build.py`를 실행하면 형식을 검사하고 `web/index.html`을 다시 만들어요. 틀린 규칙이 있거나 id가 겹치면 만들지 않고 멈춰요. “문제 0건”이 나와야 해요.

`status`는 open, upcoming, rolling(상시), closed, unknown 중 하나예요. 작년 일정만 알면 `basis`를 “작년 기준 예상”으로 적어요. 쓸 수 있는 `field`와 `op`는 `skill/SKILL.md` 끝에 있어요.

## 개인정보

- `gongji.py`와 웹 페이지는 인터넷으로 아무것도 보내지 않아요.
- AI가 읽기 전에 전화번호, 보낸 사람 이름, 담당자 이름, 학번, 계좌번호를 가려요. 규칙으로 찾는 것이라 놓치는 이름이 있을 수 있어요.
- ChatGPT에 파일을 올리면 원본이 ChatGPT에 올라가요. 원본을 올리고 싶지 않으면 웹 페이지를 쓰세요. 가린 글만 직접 복사해 보내게 돼요.
- 웹 페이지에 적은 조건은 그 브라우저에만 저장되고, “적은 내용 모두 지우기”로 지울 수 있어요.
- 이 저장소에는 실제 카톡 내용, 이름, 전화번호가 없어요.

## 한계

- 사진 속 글은 읽지 못해요. 포스터만 올라온 공지는 빠져요.
- 60자보다 짧은 글은 ‘신청’, ‘모집’ 같은 말과 날짜나 링크가 함께 있을 때만 공지로 봐요.
- AI가 조건 하나를 아예 빠뜨리면 코드가 알아챌 수 없어요. 신청하기 전에 원문을 꼭 확인하세요.
- 혜택 정보는 2026년 12월 26일에 확인한 것이에요. “작년 기준 예상”은 올해 일정이 아직 나오지 않은 것이에요.
- 서울대 재학생을 기준으로 만들었어요. 다른 학교에서 쓰려면 교내 혜택을 바꿔야 해요.

## 시험 다시 돌리기

Python 3.10 이상과 Node.js 18 이상이 필요해요.

```
python3 skill/scripts/gongji.py selftest                  # 스크립트 자체 점검
node tests/test.js                                        # 웹 엔진 시험, 세 시간대에서
python3 tests/crosscheck.py tests/sample/카톡_예시.txt    # 파이썬과 웹의 답이 똑같은지 대조
```

예시 카톡으로 한 장을 만들어 볼 수도 있어요.

```
python3 skill/scripts/gongji.py prepare tests/sample/카톡_예시.txt --now 2026-12-26T12:00 --out work
python3 skill/scripts/gongji.py judge tests/sample/items.json --notices work/notices.json --profile tests/sample/profile.json --benefits skill/benefits.json --out work
```

## 라이선스

MIT. 자세한 내용은 [LICENSE](LICENSE)에 있어요. 혜택 정보의 원문 저작권은 각 기관에 있어요.
