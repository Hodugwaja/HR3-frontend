# Booth Frontend V6.2 — 원거리 광선 배경

기존 1ms CSS visibility 애니메이션은 실제 연속 재생에서 finished 이후에도 hidden 상태가 유지되는 문제가 재현되었습니다. 이제 `RosterCard`가 NUMBER / ROSTER를 직접 전환하고 장면을 조건부 마운트합니다. 로스터 장면의 이동은 즉시 시작하고, 6초 재생 종료 후에만 다음 참가자로 넘어갑니다. 시간과 취소 처리는 `rosterSequence.js`에서 공유합니다. 기존 API 및 색상 설정은 변경하지 않았습니다.

## 실행

```bash
npm install
npm run dev
npm test
```

999 / 1234로 로그인하면 전광판이 나타납니다. 일반 유저는 user / 1234입니다. 기존 공개 조회와 결제 흐름, 3초 POS 상태 조회, 3회 터치 전체화면 해제를 유지합니다.

## V6.2 애니메이션 타임라인

| 시간 | 장면 |
|---|---|
| 0–0.7초 | 화면 중앙 큰 기수 카운트업 |
| 0.7–1.6초 | 기수 발광, 확대 및 페이드아웃 |
| 1.6–3.2초 | 로스터 이미지와 이름이 이동하면서 페이드인 |
| 1.6–7.6초 | 인물 뒤쪽의 가느다란 광선 5개가 반복 통과 (기본 3초 주기) |
| 1.6–6.6초 | 성씨 왼쪽, 이름 오른쪽 이동 |
| 6.6–7.6초 | 이동하면서 로스터 페이드아웃 |

한 명당 7.6초, 마지막 명단 이후 GET /pos/roster를 다시 호출합니다. 결제 요청이 들어오면 소개가 중단됩니다. 시간은 `src/pos/config.js`에서 수정합니다.

## 백엔드 연결

`.env.example`을 `.env`로 복사하고 실제 서버 주소를 설정합니다.

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_USE_MOCK=false
```

`src/api/rosterApi.js`의 `fetchRoster()`에서 실제 `fetch` 요청을 수행합니다. 서버는 999 인증 쿠키를 검증해야 합니다. 다른 오리진이라면 credentials를 허용하는 CORS 설정이 필요합니다.

### GET /pos/roster 응답 예시

```json
[
  {
    "id": 1,
    "number": 916,
    "surname": "Sung",
    "givenName": "NAME",
    "name": "성 이름",
    "boothName": "부스명",
    "image": "staff-916.png",
    "flight": { "direction": "UP", "durationMs": 3000 },
    "colors": {
      "background": "#000000",
      "text": "#777C9E",
      "number": "#AAB6D9",
      "numberFlash": "#FFFFFF",
      "surname": "#777C9E",
      "givenName": "#9CA3CE",
      "label": "#AAB6D9",
      "lineCore": "#FFFFFF",
      "lineCores": ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"],
      "line": "#28B8E3",
      "trails": ["#249DD8", "#35BAEA", "#8DEEFF", "#35BAEA", "#249DD8"],
      "footer": "#666989",
      "footerText": "#08090E"
    }
  }
]
```

색상은 HEX 6자리입니다. `lineCores`와 `colors.trails`는 왼쪽 바깥, 왼쪽 안쪽, 선두, 오른쪽 안쪽, 오른쪽 바깥 순서입니다. 누락/오류 값에는 기본 색상을 사용합니다. 기존 `text`, `line`, `lines`, `lineCore`도 호환됩니다. 비행 방향은 `UP`, `UP_LEFT`, `UP_RIGHT`, 시간은 1200~5000ms 범위입니다. 실제 이미지는 `public/images`에 넣습니다.

## 주요 파일

| 파일 | 역할 |
|---|---|
| `src/api/rosterApi.js` | 명단 fetch, 응답 검증 |
| `src/api/posMock.js` | 테스트용 명단 및 결제 |
| `src/pos/RosterDisplay.jsx` | 큰 기수 및 로스터 장면 |
| `src/pos/LightTrailBackground.jsx` | 원거리 광선 레이어 |
| `src/pos/light.css` | 광선 및 잔상 애니메이션
| `src/pos/lightTrailSettings.js` | 개별 광선 설정 및 검증 |
| `src/pos/roster.css` | 기수, 인물, 이름, 페이드 |
| `src/pos/rosterTheme.js` | 색상 검증 및 CSS 변수 |
| `src/pos/flightSettings.js` | 방향 및 속도 검증 |
| `src/pos/config.js` | 전체 타임라인 |

### 개별 광선 설정 (선택)

참가자 객체의 최상위 `trails` 배열을 사용하면 광선 수(최대 7), 위치, 색상, 각도, 길이(px), 두께(px), 투명도, 주기(ms), 지연(ms), 흐림(px)을 각각 지정할 수 있습니다. 생략하면 기존 `flight`와 `colors.trails`를 사용하며, 빈 배열은 광선을 표시하지 않습니다. `angle`은 수평 오른쪽을 0도로 보는 진행 방향이며, -90은 수직 상승, -135는 좌상단, -45는 우상단입니다.

```json
"trails": [
  { "color": "#28B8E3", "left": 72, "top": 34, "angle": -135, "duration": 2400, "opacity": 0.55 },
  { "color": "#78E7FF", "left": 84, "top": 45, "length": 120, "thickness": 2, "delay": 200 }
]
```

전투기 SVG는 제거했습니다. 참가자 원본 이미지가 없는 경우 기본 실루엣을 표시합니다.

## 기존 기능 참고 (이전 문서, 애니메이션 및 명단 응답은 위 V6.2 명세 우선)

# 부스 운영 프론트엔드 V3 — 999 계산대

React + Vite / JavaScript / CSS. 기본값은 Mock 모드입니다.

## 실행

```bash
npm install
npm run dev
```

접속 즉시 재고 현황을 조회합니다. 로그인 없이 참가자 현황도 조회할 수 있습니다.
테스트 계정: 일반 `user / 1234`, 포스기 `999 / 1234`.

## 권한

| 기능 | 비로그인 | USER | POS(999) |
|---|---|---|---|
| 재고 조회 | O | O | O |
| 재고 수정 | X | O | O |
| 참가자 조회 | O | O | O |
| 참가자 수정 | X | O | X |
| 주문 생성 / 기존 결제 | X | O | X |
| POS 주문 확인 / 결제 처리 | X | X | O |
| 스태프 현황 | X | O | X |
| 참가자 소개 전광판 | X | X | O |
| 비밀번호 변경 | X | O | O |

## 코드 위치

- `src/main.jsx`: 앱 시작
- `src/App.jsx`: 세션 및 화면 전환
- `src/auth/permissions.js`: 메뉴 및 역할 권한
- `src/components/AppLayout.jsx`: 상단바 및 메뉴
- `src/components/common.jsx`: 오류 메시지와 금액 표시
- `src/hooks/useLoad.js`: 데이터 조회 및 주기 갱신
- `src/pages/`: 로그인, 재고, 참가자, 주문, 결제, 스태프 페이지
- `src/api/client.js`: fetch 및 API 함수
- `src/api/mock.js`: 개발용 가상 서버
- `src/styles.css`: 모바일 우선 반응형 CSS

## 실제 서버 연결

`.env.example`을 `.env`로 복사합니다.

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_USE_MOCK=false
```

쿠키 기반 세션을 전제로 합니다. 서버에서 CORS, 쿠키, CSRF 보호를 구성하세요.
`GET /products` 및 `GET /participants`는 인증 없이 허용하고 공개 가능한 필드만 반환하세요.
`GET /auth/session`은 비로그인일 때 null 또는 HTTP 401을 반환할 수 있습니다.
그 외 운영 API는 서버에서 인증과 역할을 검증해야 합니다. 프론트 권한 제어는 보안 경계가 아닙니다.

| Method | Path | 요청 / 응답 |
|---|---|---|
| GET | /products | [{id,name,price,stock}] |
| PATCH | /products/:id | {stock} → 수정 상품 |
| GET | /participants | [{id,name,status}] |
| PATCH | /participants/:id | {status} → 수정 참가자 |
| POST | /auth/login | {id,password} → {id,role} |
| GET | /auth/session | {id,role} 또는 null |
| POST | /auth/logout | 204 또는 null |
| PATCH | /auth/password | {current,next} |
| GET | /staff | [{id,name,task}] |
| POST | /orders | {items:[{id,quantity}]} → 주문 |
| PATCH | /orders/:id/payment | {method} → 주문 |
| POST | /orders/:id/complete | 결제 완료 |
| POST | /orders/:id/cancel | 주문 취소 |

주문 응답: id, items, total, method, status, bank, account, qrUrl. 실제 입금 검증과 동시 재고 처리는 서버 책임입니다. QR은 서버에서 전달해야 합니다. 앱인토스 SDK 연동 및 새로고침 후 미결제 주문 복구는 포함하지 않았습니다.

Mock 데이터와 암호는 브라우저 저장소에만 저장됩니다. 실제 비밀번호나 결제에 사용하지 마세요. V1에서 생성된 미결제 Mock 주문에는 소유자 필드가 없으므로 테스트 저장소 초기화 후 사용을 권장합니다. 초기화 시 기존 테스트 데이터도 삭제됩니다.

## 검증

`npm test`로 Node 내장 테스트를 실행할 수 있습니다. 브라우저 및 실제 서버 연동 테스트는 별도 필요합니다.


## V3: 999 계산대 테스트

1. `npm run dev` 실행 후 같은 브라우저의 서로 다른 탭을 엽니다(같은 origin).
2. 첫 번째 탭에서 `999 / 1234`로 로그인하면 전광판 모드로 전환됩니다.
3. 두 번째 탭에서 `user / 1234`로 로그인하고 상품을 선택하여 주문을 생성합니다.
4. 일반 유저 결제 화면은 그대로 둡니다. 999가 최대 다음 상태 조회 시 주문을 표시합니다.
5. 999에서 확인 → QR/계좌 → 현금 → 계좌 이체 → 현금 → 완료를 눌러봅니다.
6. 다음 주문이 있다면 표시하고, 없다면 소개 화면으로 돌아갑니다. 일반 유저 주문 화면도 상태를 주기적으로 확인합니다.
7. 999 화면의 버튼이 아닌 빈 영역을 750ms 이내에 세 번 누르면 Header와 메뉴가 나타납니다. Header의 전체화면 버튼으로 복귀합니다. Esc도 지원합니다.

Mock의 QR은 `DEMO ONLY - NOT A PAYMENT QR` 문구만 담은 테스트용 QR입니다. 실제 송금 기능이 없습니다.
기존 V2에서 저장된 미결제 주문이 있으면 999 로그인 즉시 계산 화면이 나타날 수 있습니다. 새로 테스트하려면 기존 주문을 완료하거나 개발용 브라우저 저장소만 초기화하세요.

### 전체화면 동작

브라우저 Fullscreen API를 로그인 성공 직후 요청합니다. 사용자 활성화가 만료됐거나 모바일/앱 웹뷰에서 API를 허용하지 않으면 CSS로 화면을 채우고 Header를 숨깁니다. 이 경우 브라우저 주소창까지 숨길 수는 없습니다. 세 번 탭 후 Header의 전체화면 버튼을 누르면 직접 사용자 조작으로 다시 요청합니다. POS 모드는 세션 복구 시에도 시작합니다.

### 소개 화면 파일과 애니메이션

`public/images/` 안에 투명 배경 PNG/WebP를 넣습니다. `image` 응답은 파일명 또는 `images/파일명`입니다. 예시 파일은 기본 실루엣입니다. 시안에는 문자와 그림이 합성되어 있어 캐릭터 원본을 추출하지 않았습니다.

| 시점 | 효과 |
|---|---|
| 0–0.7초 | 0부터 기수까지 카운트업 (기본 916) |
| 0–1.6초 | 이미지, 이름, 광선, 하단 부스명 페이드인과 이동 동시 시작 |
| 0–5초 | 이름 좌우 이동 및 광선 방향 전진 |
| 5–6초 | 이동을 유지하면서 전체 카드 페이드아웃 |

가로/세로는 CSS 컨테이너의 실제 가로세로 비율을 기준으로 분기합니다. 명단 마지막 카드가 끝나면 명단 API를 다시 호출합니다. 실패하면 이전 명단을 반복하며 빈 명단도 주기적으로 재요청합니다. 전광판 애니메이션은 모션 감소 설정과 별개로 재생합니다.

- `src/pos/config.js`: 상태, 시간, 이미지 경로
- `src/pos/useKioskMode.js`: 전체화면/세 번 탭
- `src/pos/usePosStatus.js`: 3초 조회 및 결제 요청 동기화
- `src/pos/useRoster.js`: 소개 명단 조회, 반복
- `src/pos/RosterDisplay.jsx`: 카운트업/이미지/텍스트/선
- `src/pos/CheckoutDisplay.jsx`: 주문 확인, 결제 UI
- `src/pos/PosScreen.jsx`: 0/1에 따른 화면 분기
- `src/pos/pos.css`: 전체화면 및 계산 화면 스타일
- `src/pos/roster.css`: 가로/세로 소개 애니메이션
- `src/api/pos.js`: 999 전용 fetch 래퍼
- `src/api/posMock.js`: 999 전용 Mock API 구현

## V3 API 임시 명세

아래 API는 백엔드 명세가 없는 상태에서 정의한 프론트엔드 계약입니다. 실제 Node.js/MySQL 서버에서 구현하거나 `src/api/pos.js`에서 연결 경로를 변경하세요.

| Method | Path | 요청 / 응답 |
|---|---|---|
| GET | /pos/status | 상태 응답, 3초 간격 (요청 중/변경 중이면 중복 조회하지 않음) |
| GET | /pos/roster | 참가자 소개 배열, 대기 진입 및 마지막 카드 종료 시 |
| POST | /pos/orders/:id/confirm | 주문 확인 → 최신 상태 응답 |
| PATCH | /pos/orders/:id/payment | `{method: "CASH"}` 또는 `"TRANSFER"` → 최신 상태 응답 |
| POST | /pos/orders/:id/complete | 결제 완료 → 다음 주문 또는 대기 상태 응답 |
| GET | /orders/:id | 일반 유저 소유 주문 상세 (기존 화면 동기화용) |

`GET /pos/status`, POS 변경 API 응답 예시:

```json
{ "mode": 0, "order": null }
```

```json
{
  "mode": 1,
  "order": {
    "id": "order-1",
    "number": "001",
    "stage": "REVIEW",
    "status": "PENDING",
    "method": "TRANSFER",
    "items": [{ "id": 1, "name": "아크릴 키링", "quantity": 2, "price": 8000 }],
    "total": 16000,
    "bank": "예시 은행",
    "account": "000-0000-0000",
    "accountHolder": "예시 예금주",
    "qrUrl": "/images/demo-payment-qr.png"
  }
}
```

`stage`는 `REVIEW`(주문 확인 전) 또는 `PAYMENT`(주문 확인 후)입니다. 확인/결제 방식은 서버에 저장하여 3초 조회가 와도 화면이 초기화되지 않도록 합니다. 다음 주문이 있으면 서버가 그 주문을 반환합니다.

`GET /pos/roster` 응답 예시:

```json
[
  {
    "id": 1,
    "number": 916,
    "surname": "Sung",
    "givenName": "NAME",
    "name": "성 이름",
    "boothName": "부스명을 넣을 거예요",
    "image": "staff-916.png"
  }
]
```

실제 서버에서는 999 인증/권한, 주문 선점 및 대기열, 단계 전이, 완료 요청 멱등성, 재고 트랜잭션, 결제 확인 및 CSRF를 검증해야 합니다. 현재 일반 유저의 V2 결제 기능은 유지되어 있으므로 두 화면에서 동시에 완료하지 않도록 백엔드에서 원자적으로 처리해야 합니다. 실제 운영에서 POS만 결제하도록 하려면 일반 유저 결제 기능을 별도로 잠그는 정책이 필요합니다. 서버가 준 QR은 실제 이체 가능한 이미지여야 하며 버튼을 누르는 것 자체가 자동 입금 검증을 의미하지 않습니다.

### 검증 결과

Node 내장 테스트 4개 통과(기존 권한/공개 조회, 주문 생성/결제, POS 단계/대기열, 데이터 형식 및 이미지 경로). JavaScript/JSX 구문 검사 25개 파일 통과. npm 패키지 저장소 DNS 연결 실패로 Vite 빌드 및 React 브라우저 통합 테스트는 수행하지 못했습니다. 실제 가로/세로 실기기, 앱인토스 웹뷰 및 실제 결제 서버도 별도 검증 필요합니다.
