<div align="center">

# 트윈 캐러밴 · 프론트엔드

**React · TypeScript · Vite**

<p>
<a href="https://twin-caravan.github.io/.github/"><img src="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/chip-video.png" alt="시연영상 보기" width="139"></a> &nbsp; <a href="https://github.com/twin-caravan/backend#새-클론에서-시작하기"><img src="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/chip-quickstart.png" alt="로컬에서 실행하기" width="154"></a>
</p>

</div>


판매자는 물건과 공개할 사연을 맡기고, 구매자는 루미의 가방에서 물건을 찾아 교환하거나 구매해요.

<table>
<tr><th scope="col">상인의 가방</th><th scope="col">이전 주인의 이야기</th><th scope="col">내 코디에 더하기</th></tr>
<tr>
<td align="center"><a href="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/bag.jpg"><img src="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/bag.jpg" width="210" alt="5장을 열면 나머지 카드가 잠겨요"></a></td>
<td align="center"><a href="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/story.jpg"><img src="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/story.jpg" width="210" alt="공개 코디와 사연을 한 카드에서 읽어요"></a></td>
<td align="center"><a href="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/gemini.jpg"><img src="https://raw.githubusercontent.com/twin-caravan/.github/main/profile/images/gemini.jpg" width="210" alt="두 코디와 Gemini의 맞춤 멘트를 함께 봐요"></a></td>
</tr>
</table>

## 로컬에서 실행하기

Node.js 22.18 이상을 사용해요. [백엔드 빠른 시작](https://github.com/twin-caravan/backend#새-클론에서-시작하기)에 따라 백엔드와 AI를 먼저 실행한 뒤, 이 저장소에서 아래 명령을 실행해요.

```sh
npm ci
npm run dev -- --strictPort
```

[웹앱](http://127.0.0.1:5173/)을 열고 상단의 계정 선택으로 판매자와 구매자를 전환해요. 기본 API 주소는 `http://127.0.0.1:8080`이에요. 포트를 바꿀 때는 프론트의 `VITE_API_ORIGIN`을 백엔드 주소로, 백엔드의 `FRONTEND_ORIGIN`을 프론트 주소로 지정해요.

## 코드 구조

| 경로 | 담당 |
| --- | --- |
| [`src/app`](src/app) | 계정 전환, 화면 이동, 거래 후 데이터 갱신 |
| [`src/screens`](src/screens) · [`src/components`](src/components) | 판매자 등록과 동의, 상품 상세, 거래와 옷장 UI |
| [`src/caravan-api.ts`](src/caravan-api.ts) | 인증, 요청 취소, 페이지네이션이 포함된 HTTP 클라이언트 |
| [`src/types/marketplace.ts`](src/types/marketplace.ts) | 화면과 클라이언트가 공유하는 API 타입 |

계정 전환 시 세션과 화면 상태를 갱신해요. 거래를 재시도할 때는 같은 멱등성 키를 사용하고, 코디와 사연은 서버에서 공개한 내용으로 표시해요.

## 검증

- `npm run build` — TypeScript strict 검사와 프로덕션 빌드
- `npm run lint` · `npm run format:check` — oxlint 검사(React 훅 의존성 포함)와 Prettier 형식 검사. `npm run format`으로 형식을 맞춰요.
- `npm test` — 서버 없이 실행하는 단위 테스트
- `bash tests/run-integration.sh` — 임시 DB와 템플릿 AI를 사용한 API 연동 검사. 로컬 8080·8001 포트를 사용해요.
- `/demo/` — Vite에서 확인할 수 있는 별도 API 예제
