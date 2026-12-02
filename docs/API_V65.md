# V6.5 프론트엔드 API 계약 및 HR3 연동 현황 (2026-12-02)

## 확인 범위와 사용 방법

- 원본: https://github.com/hodugwaja/HR3-backend — 이번 재접근에서 저장소 및 raw 파일 접근 실패. Notion 명세 본문도 접근 실패. 정확한 라우터/메서드/응답 전체를 검증하지 못했습니다. 따라서 이 문서는 **실제 HR3 API 명세의 완성본이 아니라 연동 현황표**입니다.
- 사용자가 기존 CORS 오류에서 제공한 실제 로그인 URL: `http://localhost:1212/api/af3/auth/login`. POST 및 `staffId`, `staffPassword` 요청은 기존 V6.3 계약이며 HR3 원본과 대조 완료되지 않았습니다.
- 초기 검토에서 나온 JWT Bearer 방식에 대응할 수 있도록 전송 모듈을 추가했지만, 정확한 토큰 필드 및 인증 미들웨어는 이번 작업에서 재검증하지 못했습니다. `.env`로 cookie 모드도 선택할 수 있습니다.
- 기본 `VITE_USE_MOCK=true`는 이전 V6.3 전체 기능을 유지합니다. 실제 서버에 요청하려면 `false`로 변경하세요.
- `VITE_BACKEND_PROFILE=hr3`는 `backendContract.js`에서 명시적으로 설정한 경로만 요청합니다. 미확인 API는 오류를 표시하고 네트워크 요청하지 않습니다. `legacy`는 기존 V6.3 계약을 실제로 지원하는 서버에서만 사용하세요. 상세 기존 계약은 [API_V63_LEGACY.md](API_V63_LEGACY.md)를 참고하세요.
- DB 변수명 규칙 및 V6.5 신규 3개 컬럼은 [DATABASE_FIELDS.md](DATABASE_FIELDS.md)를 참고합니다. 새 폰트 설정은 DB에 저장하지 않습니다.

## API 연결 목록

아래 경로는 `/api/af3` 뒤에 붙는 상대 경로입니다. V6.5 화면의 내부 계약 또는 연결 후보이며 실제 HR3 서버 경로로 확인된 것은 아닙니다. 실제 경로와 메서드는 `src/api/backendContract.js`에 등록합니다.

| 기능 | 설정 키 | 기존 경로 또는 후보 | HR3 연동 상태 |
|---|---|---|---|
| 로그인 | login | POST /auth/login | URL만 사용자 제공, 본문/응답 미검증 |
| 세션 조회 | session | GET /auth/session | 미확인; Bearer 로컬 표시 복원만 지원 |
| 로그아웃 | logout | POST /auth/logout | 미확인; Bearer 로컬 토큰 삭제만 지원 |
| 비밀번호 변경 | password | PATCH /auth/password | 미확인 |
| 재고현황 조회 | products | GET /products | 미확인 |
| 재고현황 상세 조회 | productDetails | GET /products/:productNumber/items (후보) | 미확인, 화면 미연결 |
| 재고현황 변경 | stock | PATCH /products/:productItemNumber | 미확인 |
| 재고내역 반영 | applyStock | POST /products/apply (후보) | 미확인, 화면 미연결 |
| 참가자 현황 조회 | participants | GET /participants | 미확인 |
| 참가자 현황 변경 | participant | PATCH /participants/:staffId | 미확인 |
| 참가자 SNS 조회 | participantSns | GET /participants/:staffId/sns (후보) | 미확인, 화면 미연결 |
| 스태프 현황 | staff | GET /staff | 미확인 |
| 결제 처리 | order | POST /orders | 미확인 |
| 기존 주문 상세 및 옵션 삭제 | deleteOrderContents | DELETE /orders/:ordersNumber/contents | 미확인, 수정 화면 연결(Mock) |
| 주문 상세 및 옵션 일괄 재등록 | orderContent | POST /orders/:ordersNumber/contents | 미확인, 수정 화면 연결(Mock) |
| 결제 처리(물품 상세) | orderContentItem | POST /orders/:ordersNumber/contents/:ordersContentNumber/items (후보) | 미확인, 화면 미연결 |
| 결제 내역 조회 | orderDetails | GET /orders/:ordersNumber | 미확인 |
| 결제 내역 조회(물품) | orderContents | GET /orders/:ordersNumber/contents (후보) | 미확인, 화면 미연결 |
| 결제 내역 조회(물품 상세) | orderContentItems | GET /orders/:ordersNumber/contents/:ordersContentNumber/items (후보) | 미확인, 화면 미연결 |
| 결제 수단 변경 | payment | PATCH /orders/:ordersNumber/payment | 미확인 |
| 결제 완료 처리 | complete | POST /orders/:ordersNumber/complete | 미확인 |
| 결제 내역 삭제 | cancel | POST /orders/:ordersNumber/cancel | 미확인 |
| 결제 내역 확인 | orderCheck | GET /orders/check (후보) | 미확인, 화면 미연결 |
| 통장내역 조회 | bankAccount | GET /bank-account (후보) | 미확인, 화면 미연결 |
| POS 상태 | posStatus | GET /pos/status | 미확인 |
| 로스터 | roster | GET /pos/roster | 미확인 |
| POS 주문 확인 | posConfirm | POST /pos/orders/:ordersNumber/confirm | 미확인 |
| POS 결제 수단 변경 | posPayment | PATCH /pos/orders/:ordersNumber/payment | 미확인 |
| POS 결제 완료 | posComplete | POST /pos/orders/:ordersNumber/complete | 미확인 |

## 설정 예시 (가상의 테스트 경로)

실제 라우터 코드가 확인된 뒤에만 `path`/`method`를 변경합니다. 다음은 기능을 설명하기 위한 테스트 예시이지 HR3의 주소가 아닙니다.

```js
// backendContract.js에서 products의 값에 추가하는 예시
path: '/test-inventory',
method: 'GET',
mapRequest: () => ({ query: { eventNumber: 1 } }),
mapResponse: response => response.rows,
```

실제 행사 번호는 인증된 계정/서버 범위에 맞춰 전달해야 합니다. `mapRequest({params, body})`는 `{body, query}`를 반환하고 `mapResponse(data)`는 화면이 요구하는 기존 DB camelCase 구조로 변환합니다. URL에 `:productNumber` 같은 변수 사용 가능. 화면에서 아직 사용하지 않는 기능은 `callBackend(key, {params, body})`로 호출할 수 있으나, 재고 반영/주문 상세 삽입 등은 서버의 트랜잭션 및 멱등성 규칙 확인 후 연결해야 합니다. 신규 거래 요청은 기존 POST /orders 계약을 유지합니다. 수정만 아래의 삭제/일괄 삽입 두 요청으로 처리합니다.

## JWT 로그인 (임시 호환 계약)

```json
{"staffId":"999","staffPassword":"1234"}
```

예상 응답 예시 (실제 필드 미검증):
```json
{"token":"<JWT>","account":{"staffId":"999","staffAdminType":"POS"}}
```

`tokenSession.js`에서 `token`/`accessToken`, `account`/`user`/직접 필드 및 바깥 `data`를 가정하여 지원합니다. 서버가 다른 이름/권한코드를 반환하면 이 함수 또는 `mapResponse`를 변경하세요. 토큰/권한이 없으면 성공으로 처리하지 않습니다. 비밀번호는 저장하지 않습니다. 프론트의 역할 표시가 서버 인증을 대체하지 않습니다.

JWT 모드: `Authorization: Bearer <token>` + `credentials: 'omit'`. JSON과 Authorization CORS 허용 필요. Cookie 모드: `credentials: 'include'`, 서버의 정확한 Origin 및 credentials 허용 필요. 로컬 JWT는 sessionStorage와 탭 메모리에 보관하며 JS에서 접근 가능하므로 XSS 보호가 필수입니다. 운영에서는 HTTPS, 만료/갱신/폐기 정책, 서버 권한검증을 구현해야 합니다. 서버 세션 조회/로그아웃이 없는 상태에서 로컬 복원/삭제는 서버 인증이나 토큰 폐기를 뜻하지 않습니다. 현재 401 발생 시 저장 토큰 삭제; 화면에서는 오류를 표시하며 재로그인이 필요합니다.

## 자료

Notion은 비밀번호 변경, 재고(조회/상세/변경/반영), 참가자(조회/SNS), 결제(생성/물품/물품상세/조회/물품조회/상세조회/수단변경/완료/삭제/확인), 통장내역 조회의 제목만 사용자 메시지에서 확인했습니다. 본문은 확인하지 못했습니다. 저장소 zip 또는 라우터 소스, 명세 Markdown 내보내기를 받으면 위 항목의 실제 계약을 채울 수 있습니다.


## V6.5 거래 확인 및 수정 (프론트엔드 계약)

**백엔드와 DB 소스는 변경하지 않았습니다.** `/api/af3`는 기본 URL에 한 번만 붙입니다. 아래 세부 URL 및 응답은 제안 계약이며 HR3 라우터에서 확인한 값이 아닙니다. 실제 HR3 모드는 이전과 같이 미확인 API를 호출하지 않습니다. `legacy`는 서버가 이 계약을 지원할 때만 사용합니다.

### 거래 상태

| ordersConfrim | 직원 (USER) | 고객 화면 (POS) |
|---|---|---|
| 0 | 주문 편집 및 재요청 | 해당 주문을 대기열에서 제외; 다른 주문이 없으면 로스터 |
| 1 | 손님 확인 대기, 3초마다 주문 조회 | 주문 상세/금액, 확인/수정 요청 버튼 |
| 2 | 결제 화면 | 결제 화면 (QR/계좌/현금) |

`Orders_Confrim`의 철자를 유지한 `ordersConfrim`은 반드시 정수 0/1/2를 반환합니다. `ordersRemittance`는 JSON boolean으로 별도로 반환하며, 2는 결제 완료를 의미하지 않습니다. 기존 `posStage`로 화면을 분기하지 않습니다.

### 신규 거래 요청

`POST /api/af3/orders`

```json
{"ordersConfrim":1,"ordersContents":[{"productNumber":1,"ordersContentItems":[{"productItemNumber":4,"productCount":2}]}]}
```

성공 시 주문 헤더와 상세/옵션이 포함된 주문 객체를 반환합니다. 기존 `docs/API_V63_LEGACY.md`의 주문 응답에서 `posStage` 대신 `ordersConfrim: 1`을 포함합니다.

### 손님 확인 또는 수정 요청

`POST /api/af3/pos/orders/12/confirm`

- 확인: `{"ordersConfrim":2}`
- 수정 요청: `{"ordersConfrim":0}`

성공 응답은 POS 상태 객체 `{ "mode": 1, "order": { ... } }` 또는 다음 주문이 없으면 `{ "mode": 0, "order": null }`입니다. 1에서만 0 또는 2로 전환합니다. POS 상태 API는 0인 주문을 결제 대기열로 반환하지 않습니다. 직원은 `GET /api/af3/orders/12` 응답을 3초 간격으로 읽고 상태를 전환합니다.

### 직원 수정: 상세 삭제 + 일괄 INSERT (총 2회)

1. `DELETE /api/af3/orders/12/contents` — Orders_Content_Item 및 Orders_Content를 해당 주문번호 범위에서 삭제합니다. 헤더 Orders는 남기고 0 상태를 유지합니다. 성공 응답은 204 또는 JSON입니다. Mock은 삭제 시 기존 예약 재고를 복구하고 주문 합계를 0으로 갱신합니다.
2. `POST /api/af3/orders/12/contents` — 아래 JSON으로 전체 상세 및 옵션을 새로 등록합니다. 모든 삽입과 금액 산정이 성공하면 서버가 1로 변경하고 주문 객체를 반환합니다.

```json
{"ordersContents":[{"productNumber":1,"ordersContentItems":[{"productItemNumber":4,"productCount":3}]}],"ordersConfrim":1}
```

두 요청은 하나의 클라이언트 함수 `replaceOrderContents`에서 순차 실행합니다. 두 경로 설정을 먼저 확인하고, 삭제가 실패하면 삽입하지 않습니다. 삭제 성공/삽입 실패 시 0 상태로 유지하고 직원 선택값을 보존하며, 최신 서버 주문/재고를 다시 읽어 동일 번호로 재시도할 수 있게 합니다. 실제 서버는 주문 소유권, 상태 전이, 멱등 삭제, 삽입 전체 트랜잭션, 서버 가격, 재고 예약/복구를 검증해야 합니다. 브라우저의 순차 fetch만으로 두 요청을 원자적으로 실행할 수는 없습니다. 기존 Mock은 주문 생성 시 재고를 예약하는 방식이므로 편집 중인 주문의 예약 수량을 해당 주문의 선택 가능 재고에 더합니다. 실제 HR3 재고 정책이 다르면 이 부분을 조정해야 합니다.

### 로스터 변경

`GET /api/af3/pos/roster` 배열 항목 예시:

```json
{
  "staffId":"916",
  "staffName":"성 이름",
  "staffLastName":"Sung",
  "staffFirstName":"NAME",
  "staffBaseNumber":916,
  "staffProfileImage":"staff-916.png",
  "staffPersonalColor":"777C9E",
  "staffSecondaryColor":"28B8E3",
  "boothName":"부스명"
}
```

`Staff_last_name → staffLastName`, `Staff_first_name → staffFirstName`. 기존 `presentation` 객체는 사용하지 않습니다. 성이 없으면 빈 공간, 이름이 없으면 `staffName`을 사용합니다. 나머지 로스터 설정과 폰트 기능은 유지합니다.
