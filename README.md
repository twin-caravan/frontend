# frontend
트윈 캐러밴 프론트엔드 — 떠돌이 상인 방문, 취향 대화, 아이템 추천 및 교환 화면

## 로컬 API 연결

[src/caravan-api.mjs](src/caravan-api.mjs)를 UI에서 import해 사용합니다.
백엔드에서 `bash scripts/local.sh`로 서버를 시작한 뒤 세션을 발급합니다.

```js
import { createCaravanApi } from "./src/caravan-api.mjs";

const origin = "http://127.0.0.1:8080";
const { accessToken } = await createCaravanApi({ origin }).session("u_buyer");
const api = createCaravanApi({ origin, token: accessToken });
const { items } = await api.listings();
const key = crypto.randomUUID();
await api.trade({ listingId: items[0].id, mode: "PURCHASE" }, key);
await Promise.all([api.me(), api.inventory(), api.listing(items[0].id)]);
```

위 예제는 초기 데모 재고를 사용합니다. 거래 응답을 받지 못해 재시도할 때는 같은 key와 요청 본문을 사용합니다. 계정 전환 시 클라이언트를 새로 만들고 화면 캐시를 초기화합니다. 이미지 주소는 `api.assetUrl(path)`로 해석합니다. 전체 계약은 백엔드 서버의 `/openapi.json`에 있습니다.

세 저장소를 나란히 클론하고 백엔드 가상환경을 준비하면 프론트에서 `bash tests/run-integration.sh`로 연동을 검사할 수 있습니다. 이 명령은 빈 로컬 포트 8080·8001에서 템플릿 AI와 임시 DB를 사용합니다. PR 검사도 같은 스크립트를 실행합니다. 테스트용 백엔드와 AI 커밋은 워크플로에 기록되어 있습니다.

화면을 벗어날 때 `api.listings({ signal, limit: 10 })`, `api.myListings({ signal })`, `api.trades({ signal })`에 전달한 `signal`의 `AbortController.abort()`를 호출하면 이전 조회를 중단할 수 있습니다. 취소된 조회의 `AbortError`는 화면 오류로 표시할 필요가 없습니다.

상품 상세, 계정 조회, 코디 분석, 상인 멘트 요청도 `{ signal }`을 받습니다. 코디 분석에는 두 번째 인자로, 상인 멘트에는 세 번째 인자로 전달합니다. 화면을 벗어나거나 선택한 상품이 바뀔 때 이전 요청을 취소할 수 있습니다.

백엔드의 기본 허용 프론트 주소는 `http://localhost:5173`과 `http://127.0.0.1:5173`입니다. 다른 주소로 시연할 때는 백엔드 실행 전에 `FRONTEND_ORIGIN`을 브라우저 주소의 origin에 맞춥니다.

## 브라우저 시연

1. 백엔드에서 `bash scripts/local.sh demo`로 초기 시연 데이터를 준비합니다.
2. 프론트 저장소에서 `python3 -m http.server 5173 --bind 127.0.0.1`을 실행합니다.
3. 브라우저에서 [로컬 시연 화면](http://127.0.0.1:5173/demo/)을 엽니다.

시연 화면은 구매자 계정으로 접속해 상인의 가방, 이전 주인의 공개 코디, 맞춤 멘트, 교환과 모의 구매를 보여줍니다. 초기 상품은 하나이므로 교환과 구매를 각각 촬영하려면 백엔드 데모를 다시 시작한 뒤 화면을 새로고침합니다.
