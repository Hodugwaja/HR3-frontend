# V6.3 API 명세 (DB 우선)

기본 주소 예시: `http://localhost:1212/api/af3`. 아래 경로는 기본 주소 뒤에 붙입니다. 기존 HTTP 메서드와 URL 구조는 유지하되 경로 매개변수의 의미와 JSON 필드를 변경했습니다. V6.2 응답과 호환되지 않습니다. 요청 및 응답의 DB 필드는 [DATABASE_FIELDS.md](DATABASE_FIELDS.md)를 따릅니다.

- JSON의 DB INT 값은 숫자, VARCHAR는 문자열, BOOLEAN은 true/false로 반환합니다. 날짜/시간은 문자열로 반환합니다. MySQL 드라이버가 BOOLEAN을 0/1로 반환하면 서버에서 변환합니다.
- 서버가 현재 행사 범위를 결정한다는 기존 단일 행사 UI 가정을 유지합니다. 다중 행사 선택 UI는 아직 없습니다. 수정/주문 시 해당 행사 소속인지 서버가 확인해야 합니다.
- 인증은 쿠키 세션(`credentials: 'include'`)을 사용합니다. CORS 허용 origin은 실제 프론트 주소로 지정하고 credentials를 허용합니다. `*` 사용 불가.
- 401: 미인증/로그인 실패, 403: 권한 없음, 400: 요청 오류, 409: 재고/주문 상태 충돌 등. 현재 프론트는 HTTP 상태 코드 기반 오류를 표시합니다.

## 인증

| Method | Path | Request | Response |
|---|---|---|---|
| POST | /auth/login | `{staffId, staffPassword}` | 계정 |
| GET | /auth/session | 없음 | 계정 또는 null/401 |
| POST | /auth/logout | 없음 | 204 |
| PATCH | /auth/password | `{currentStaffPassword, newStaffPassword}` | 204 |

로그인 요청:
```json
{"staffId":"999","staffPassword":"1234"}
```
로그인/세션 성공:
```json
{"staffId":"999","staffAdminType":"POS"}
```
일반 계정은 `staffAdminType: "USER"`. 비로그인은 null 또는 401. `GUEST`는 프론트 내부 역할입니다. DB 권한 코드가 다른 경우 서버에서 USER/POS로 변환하거나 `permissions.js`와 서버를 함께 수정합니다. 999는 예시 계정 ID이며 실제 권한은 검증된 DB 권한을 기준으로 합니다. `staffPassword`는 응답에 절대 포함하지 않습니다.

비밀번호 변경 요청:
```json
{"currentStaffPassword":"1234","newStaffPassword":"5678"}
```
프론트는 입력값을 서버에 전달하며 SHA-256으로 변환하지 않습니다. 실제 서버에서는 HTTPS, 안전한 비밀번호 해시(Argon2id/bcrypt), 세션 재발급/저장, CSRF 보호, 로그인 시도 제한, API 권한 검사를 적용하세요. 기존 SHA-256 스키마는 변경하지 않았으나 단순 SHA-256은 비밀번호 저장에 적합하지 않습니다.

SQL alias 예시:
```sql
SELECT Staff_id AS staffId, Staff_name AS staffName,
       Staff_password AS staffPassword, Staff_admin_type AS staffAdminType
FROM Staff WHERE Staff_id = ?;
```
비밀번호 검증 후 응답은 `staffId`, `staffAdminType`만 선별합니다.

## 재고 (Product + Product_Item)

| Method | Path | Request | Response |
|---|---|---|---|
| GET | /products | 없음 | 옵션별 상품 배열 |
| PATCH | /products/:productItemNumber | `{productItemLeft}` | 수정된 옵션별 상품 객체 |

GET 응답 예시:
```json
[
  {
    "eventNumber":1,
    "productNumber":1,
    "productName":"아크릴 키링",
    "productItemNumber":4,
    "productItemName":"다른 디자인",
    "productItemCost":8000,
    "productItemCount":30,
    "productItemLeft":25,
    "productMaxCount":null,
    "productItemMaxCount":null
  }
]
```
`productItemCount`는 시작 재고, `productItemLeft`는 남은 재고. 옵션별 재고를 관리하므로 PATCH 경로는 제품 번호가 아니라 옵션 번호입니다. 기존 `/products` URL은 유지합니다. 옵션 가격은 최종 단가로 가정하며 `Product_cost`를 더하지 않습니다. 상품별 옵션이 없을 때 기본 옵션 행을 생성하는 것으로 가정합니다. 최대 구매 수량이 null/0이면 제한 없음으로 처리합니다. 실제 가격 정책이 다르면 서버와 `Order.jsx`의 표시 금액 계산을 함께 수정하세요.

```sql
SELECT p.Event_number AS eventNumber,
       p.Product_number AS productNumber, p.Product_name AS productName,
       i.Product_Item_number AS productItemNumber,
       i.Product_Item_name AS productItemName,
       i.Product_Item_cost AS productItemCost,
       i.Product_Item_Count AS productItemCount,
       i.Product_Item_Left AS productItemLeft,
       p.Product_max_count AS productMaxCount,
       i.Product_Item_max_count AS productItemMaxCount
FROM Product p JOIN Product_Item i ON p.Product_number = i.Product_number
WHERE p.Event_number = ?;
```

## 참가자 및 스태프

| Method | Path | Request | Response |
|---|---|---|---|
| GET | /participants | 없음 | 공개 참가자 배열 |
| PATCH | /participants/:staffId | `{eventNumber, eventStaffStatus}` | 수정 참가자 |
| GET | /staff | 없음 | 스태프 배열 (`staffTask` 선택) |

```json
[{"staffId":"916","staffName":"참가자 A","eventNumber":1,"eventStaffStatus":"부스"}]
```
PATCH 요청 예시: `{"eventNumber":1,"eventStaffStatus":"열외"}`. Event_Staff 복합 PK인 `staffId`와 `eventNumber` 모두 사용합니다. `부스`, `특별한 어딘가`, `열외`, `부재`를 상태 코드로 가정했습니다. 실제 DB 코드가 다르면 `src/domain/eventStaff.js`와 서버 검증을 맞추세요. `eventStaffAdmin`은 행사별 권한이며 로그인 계정의 `staffAdminType`과 구분합니다.

## 주문 / 결제

| Method | Path | Request | Response |
|---|---|---|---|
| POST | /orders | `{ordersContents}` | 주문 객체 |
| GET | /orders/:ordersNumber | 없음 | 주문 객체 |
| PATCH | /orders/:ordersNumber/payment | `{ordersPurchaseType}` | 주문 객체 |
| POST | /orders/:ordersNumber/complete | 없음 | 주문 객체 또는 204 |
| POST | /orders/:ordersNumber/cancel | 없음 | 주문 객체 또는 204 |

생성 요청 (가격/결제 여부/소유자 등은 서버 결정):
```json
{
  "ordersContents":[
    {"productNumber":1,"ordersContentItems":[
      {"productItemNumber":1,"productCount":2}
    ]}
  ]
}
```
주문 응답 예시:
```json
{
  "ordersNumber":1,
  "eventNumber":1,
  "eventName":"예시 행사",
  "ordersCost":16000,
  "ordersRemittance":false,
  "ordersDate":"2026-12-01T10:00:00Z",
  "ordersPurchaseType":"TRANSFER",
  "ordersContents":[{
    "ordersContentNumber":1,
    "ordersNumber":1,
    "productNumber":1,
    "productName":"아크릴 키링",
    "productCost":16000,
    "productCount":2,
    "ordersContentItems":[{
      "ordersContentItemNumber":1,
      "ordersContentNumber":1,
      "ordersNumber":1,
      "productNumber":1,
      "productName":"아크릴 키링",
      "productItemNumber":1,
      "productItemName":"기본",
      "productCost":8000,
      "productCount":2
    }]
  }],
  "boothAccountBank":"예시 은행",
  "boothAccountNumber":"000-0000-0000",
  "boothAccountDepositor":"예시 예금주",
  "paymentQrUrl":null,
  "ordersStatus":"PENDING",
  "posStage":"REVIEW"
}
```
`Orders_Content.productCost`는 상품 전체 합계, `Orders_Content_Item.productCost`는 옵션 단가로 가정했습니다. `ordersPurchaseType`은 기존 UI의 `TRANSFER`(계좌)/`CASH`(현금) 코드 유지. `ordersRemittance`는 결제 완료 여부이며 true가 완료입니다. `ordersStatus`는 PENDING/COMPLETED/CANCELLED, `posStage`는 REVIEW/PAYMENT. 이 두 값과 주문 소유자(`ownerStaffId`)는 현재 DB에 없는 운영 상태입니다. 서버에서 안전하게 영속 관리할 방법을 별도로 정해야 합니다. 실제 입금 검증, 주문 소유자 확인, 재고 트랜잭션, 취소 시 재고 복구 및 완료 중복 방지는 백엔드 책임입니다. 기존 일반 유저 완료 버튼은 유지했지만 서버는 실제 결제 확인 없이 결제 완료 처리하지 않아야 합니다.

## POS (999)

| Method | Path | Request | Response |
|---|---|---|---|
| GET | /pos/status | 없음 | `{mode, order}` |
| GET | /pos/roster | 없음 | 참가자 배열 |
| POST | /pos/orders/:ordersNumber/confirm | 없음 | `{mode, order}` |
| PATCH | /pos/orders/:ordersNumber/payment | `{ordersPurchaseType}` | `{mode, order}` |
| POST | /pos/orders/:ordersNumber/complete | 없음 | `{mode, order}` |

대기: `{"mode":0,"order":null}`. 결제: `{"mode":1,"order": ...}` (위 주문 응답 객체). 모든 POS 변경 API는 최신 POS 상태 전체를 반환합니다. 3초 간격 조회를 유지합니다.

로스터 응답:
```json
[
  {
    "staffId":"916",
    "staffName":"성 이름",
    "staffBaseNumber":916,
    "staffProfileImage":"staff-916.png",
    "staffPersonalColor":"777C9E",
    "staffSecondaryColor":"28B8E3",
    "boothName":"부스명",
    "presentation":{"surname":"Sung","givenName":"NAME"},
    "flight":{"direction":"UP","durationMs":3000},
    "colors":{"background":"#000000","numberFlash":"#FFFFFF"},
    "trails":[{"color":"#28B8E3","angle":-90,"duration":2400,"opacity":0.55}]
  }
]
```
`staffProfileImage`는 public/images의 파일명 또는 상대 경로. DB의 HEX CHAR(6)은 CSS에서 #을 붙입니다. 퍼스널 색은 성/기수/라벨, 세컨더리 색은 이름/기본 광선/하단에 사용합니다. 개별 광선 색은 `colors.trails` 또는 `trails`로 추가 지정 가능. `presentation`, `flight`, `colors`, `trails`는 DB 컬럼이 아닌 선택적 연출 설정입니다. `staffName`을 임의로 성/이름으로 분리하지 않습니다.

## 권한

| 기능 | GUEST | USER | POS |
|---|---|---|---|
| 재고/참가자 조회 | O | O | O |
| 재고 수정 | X | O | O |
| 참가자 수정 | X | O | X |
| 일반 주문/결제 | X | O | X |
| 스태프 현황 메뉴 | X | O | X |
| POS 전광판/결제 | X | X | O |
| 비밀번호 변경 | X | O | O |

프론트 메뉴 숨김은 보안 기능이 아닙니다. 모든 보호 API는 서버에서 인증, 권한, 행사 범위를 검사하세요.
