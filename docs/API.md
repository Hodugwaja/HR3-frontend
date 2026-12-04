# HR3 V7.1 프론트엔드 API 명세

기준: 2026-12-05 사용자가 첨부한 API 표. 백엔드 및 DB 수정 없음.
기본 URL: `http://localhost:1212/api/af3` (`VITE_API_BASE_URL`).
실제 서버 호출은 아래 25개만 허용합니다. `legacyPath`, `VITE_BACKEND_PROFILE` 제거.
경로와 메서드만 첨부 표로 확인되었으며, 정확한 필드/응답 JSON은 아직 확인되지 않았습니다.

| 기능 | Method | 상대 경로 | 첨부 표 전달 방식 | 프론트 구현 |
|---|---|---|---|---|
| 로그인 | POST | /auth/login | body | staffId, staffPassword |
| 세션 확인 | GET | /auth/session | 미표기 | body 없음 |
| 비밀번호 변경 | PATCH | /auth/chpassword | body | currentStaffPassword, newStaffPassword |
| 로그아웃 | POST | /auth/logout | 미표기 | body 없음 |
| 재고 조회 | GET | /product/read | query | 선택 query, 기본 전체 조회 |
| 옵션 조회 | GET | /product/readContent | query | productNumber |
| 옵션 수정 | PATCH | /product/update | body | productItemNumber 및 수정 필드 |
| 재고 반영 | POST | /product/apply | 미표기 | body: productNumber (가정) |
| 참가자 조회 | GET | /staff/read | query | 선택 query, 기본 전체 조회 |
| 참가자 SNS 조회 | GET | /staff/read/sns | query | staffId |
| 참가자 상태 수정 | PATCH | /staff/update | body | staffId, staffStatus |
| 주문 생성 | POST | /order/create | body | ordersConfrim: 0 |
| 주문 물품 생성 | POST | /order/create/content | body | ordersNumber, productNumber |
| 주문 옵션 생성 | POST | /order/create/content/item | body | ordersNumber, ordersContentNumber, productNumber, productItemNumber, productCount |
| 단일 주문 조회 | GET | /order/ | query | ordersNumber |
| 단일 물품 조회 | GET | /order/content | query | ordersNumber |
| 단일 옵션 조회 | GET | /order/content/item | query | ordersNumber |
| 전체 주문 조회 | GET | /orders/ | body | body 없이 조회 (브라우저 제약) |
| 전체 물품 조회 | GET | /orders/content | body | body 없이 조회 (브라우저 제약) |
| 전체 옵션 조회 | GET | /orders/content/item | body | body 없이 조회 (브라우저 제약) |
| 거래 확정 상태 수정 | PATCH | /order/confirm | body | ordersNumber, ordersConfrim |
| 결제 완료 | PATCH | /order/remittance | 미표기 | body: ordersNumber, ordersRemittance: 1 (가정) |
| 주문 삭제 | DELETE | /order/delete | 미표기 | query: ordersNumber (가정) |
| POS 상태 | GET | /pos/status | 미표기 | body 없음 |
| 로스터 | GET | /pos/member | query | 선택 query, 기본 행사 범위는 서버에서 결정 |

## 요청 및 응답 계약 (가정, 실제 백엔드 확인 필요)

기존 DB camelCase 규칙 유지. 경로 `/order/confirm`은 새 표 철자를 그대로 사용하되 DB 컬럼 `Orders_Confrim`에 대응하는 JSON 필드는 `ordersConfrim` 그대로 유지합니다.

- JWT 로그인은 `{token, account:{staffId, staffAdminType}}` 또는 기존 tokenSession.js의 호환 형식. cookie 모드도 지원. 세션은 계정 객체 또는 `account`/`user` 객체. 비밀번호 반환 금지.
- 조회 목록은 JSON 배열 또는 `{data: 배열}`. 단일 주문은 객체 또는 1개 요소 배열. 주문번호/상세번호는 정수.
- Product/옵션은 기존 V7 DB 필드 사용. 재고 반영은 옵션마다 PATCH 성공 후 1회 POST.
- 주문 생성의 첫 응답은 `{ordersNumber:12}` 또는 `{insertId:12}`. 물품 등록 응답은 `{ordersContentNumber:35}` 또는 `{insertId:35}`. 정수 단독 응답도 지원.
- 가격/총액/행사/결제 기본값은 서버에서 결정. 프론트에서 가격을 임의 전송하지 않음.
- 헤더 생성(0) → 물품별 생성 → 옵션별 생성 → PATCH confirm(1) → 단일 주문 조회. 수정 시 기존 주문 전체 DELETE 후 새 주문 생성. 실패 시 자동 재시도/자동 삭제하지 않으며 서버 상태 확인 메시지 표시. 화면 이탈/새로고침 시 주문 자동 복구는 미지원.
- 주문 조회가 중첩 배열을 포함하지 않으면 헤더, 물품, 옵션을 별도 GET하여 ordersNumber 및 ordersContentNumber로 연결. 각각의 응답에 연결 키가 포함되어야 함.
- 손님 수정 요청: `{ordersNumber:12, ordersConfrim:0}`; 손님 확정: `{ordersNumber:12, ordersConfrim:2}`. 직원 돌아가기: 0. 직원 완료: remittance 1.
- POS 상태는 `0/1`, `{mode:0/1, ordersNumber}`, 또는 `{mode:0/1, order}`로 가정. 1만 오면 전체 주문 목록에서 미결제 및 상태 1/2의 가장 작은 거래번호를 선택. 서버가 올바른 행사/포스 범위만 반환해야 함. 직전 거래의 실제 완료 여부는 GET /order/로 확인.
- POS 결제용 계좌 필드 `boothAccountBank`, `boothAccountNumber`, `boothAccountDepositor`, `paymentQrUrl`, `ordersPurchaseType`는 주문 또는 POS 응답에 포함된다는 가정. 새 표에는 `/pos/account`가 없어 호출하지 않음. 별도 API가 필요하면 명세 추가 필요. 실제 결제수단 변경 경로도 없어 버튼은 실제 모드에서 숨김(Mock에는 기존 기능 유지).
- 로스터는 staffId, staffName, staffLastName, staffFirstName, staffBaseNumber, staffProfileImage, staffPersonalColor, staffSecondaryColor, boothName 배열. 선택 연출 필드 colors/flight/trails 유지.

## 변경할 파일
- `src/api/backendContract.js`: 주소, 메서드.
- `src/api/hr3Api.js`: query/body, 응답 결합, 주문 생성 순서. 필드 조정은 여기에서.
- `src/api/backendClient.js`: 공통 fetch, 인증, 응답 래퍼.
- `src/api/rosterApi.js`: 로스터 query 전달.
- `src/pos/roster.css`: 밤하늘과 구름의 색상/투명도.

## 운영 전 검증
GET body가 필수인 경우 서버가 query를 허용해야 합니다. POST 3단계의 트랜잭션/중복 방지, 주문 가격 계산, 인증과 행사 범위, 재고 정합성은 서버에서 보장해야 합니다. 실제 백엔드 연결 테스트 및 Vite 전체 빌드는 수행되지 않았습니다. Mock은 이전 V7 내부 경로를 사용하지만 네트워크로 해당 경로를 보내지 않습니다.
