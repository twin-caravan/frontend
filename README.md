# 트윈 캐러밴 · 웹앱

판매자가 물건과 공개할 이야기를 맡기고, 구매자가 루미의 가방에서 물건을 발견해 교환하거나 구매하는 React 웹앱입니다.

## 로컬 실행

Node.js 22.18 이상을 사용합니다. 같은 상위 폴더에 `frontend`, [backend](https://github.com/twin-caravan/backend), [ai](https://github.com/twin-caravan/ai)를 클론합니다.

1. [백엔드 빠른 시작](https://github.com/twin-caravan/backend#새-클론에서-시작하기)에 따라 Python 의존성을 설치하고 `bash scripts/local.sh demo`를 실행합니다.
2. 여기서 `npm ci`, `npm run dev -- --strictPort`를 실행하고 [웹앱](http://127.0.0.1:5173/)을 엽니다.
3. 계정 선택에서 판매자로 등록하고 구매자로 전환해 가방을 열어 봅니다.

기본 API 주소는 `http://127.0.0.1:8080`입니다. 변경할 때는 프론트의 `VITE_API_ORIGIN`과 백엔드의 `FRONTEND_ORIGIN`을 각 서버 주소에 맞춥니다. 실제 Gemini 시연은 백엔드의 Git 제외 파일 `.gemini-key`에 키를 저장하고 `AI_PROVIDER=gemini bash scripts/local.sh demo-live`로 시작합니다. 프론트는 같은 명령으로 실행합니다.

## 구조

웹앱 소스와 API 클라이언트는 `src/`의 TypeScript로 작성합니다. `demo/`의 독립 예제와 `tests/`의 Node 연동 도구는 별도로 실행합니다.

| 코드 | 책임 |
| --- | --- |
| `src/app` | 세션과 화면 전환, 거래 후 화면 갱신 |
| `src/screens`, `src/components` | 화면 단위 동작과 재사용 UI |
| `src/caravan-api.ts` | HTTP 어댑터. 인증, 페이지네이션, 요청 취소, 오류 변환 |
| `src/types/marketplace.ts` | 화면과 HTTP 어댑터가 공유하는 요청·응답 타입 |

화면은 `CaravanApi`를 전달받아 사용합니다. HTTP 경로와 헤더는 어댑터 안에 모여 있어 화면에서 직접 조합할 일이 없습니다. 요청·응답 타입은 컴파일 시 적용되며 서버 계약은 백엔드의 `/docs`에서 확인할 수 있습니다.

계정 전환 시 인증 클라이언트를 다시 만들고 이전 세션의 화면 상태를 비웁니다. 거래 응답이 끊겼을 때는 같은 요청에 같은 멱등성 키를 보내 중복 처리를 방지합니다. 공개 코디와 사연은 서버가 허용한 정보로 표시합니다.

## 검증

- `npm run build`는 TypeScript strict 검사와 프로덕션 번들을 실행합니다.
- `bash tests/run-integration.sh`는 임시 DB와 템플릿 AI로 API 계약과 오류 처리를 검증합니다. 8080·8001 포트를 사용하므로 기존 로컬 시연 서버를 먼저 종료해야 합니다.
- `/demo/`는 Vite 개발 서버에서 열 수 있는 경량 API 예제입니다.
