# HR3 Frontend V7 API 계약 (제안)

백엔드와 DB는 수정하지 않았습니다. 아래 주소는 `/api/af3` 뒤에 붙는 **프론트엔드 제안 계약**이며 실제 HR3 라우터에서 검증된 주소가 아닙니다. `src/api/backendContract.js`에서 실제 경로·메서드와 요청/응답 변환을 설정합니다. `VITE_BACKEND_PROFILE=proposed`는 아래 상대 경로를 그대로 호출합니다. `hr3`는 확인되지 않은 경로의 호출을 막습니다. Mock은 기본 활성화되어 있습니다.

## 공통

- 기본 주소: `http://localhost:1212/api/af3` 또는 배포 시 같은 출처 `/api/af3`.
- 인증: Bearer 또는 쿠키는 환경변수 선택. 실제 인증 응답에 맞게 `tokenSession.js`를 조정합니다.
- 요청·응답의 데이터 필드는 DB 우선 camelCase. `Orders_Confrim`의 오탈자도 `ordersConfrim`으로 유지.
- HTTP 오류의 응답은 `{ "message": "오류 내용" }` 권장. 결제/재고/권한은 반드시 서버에서도 검증.

## 경로

| HTTP | 상대 경로 | 요청 / 응답 |
|---|---|---|
| POST | `/auth/login` | `{staffId,staffPassword}` → `{token,account:{staffId,staffAdminType}}` (Bearer 예시) |
| GET | `/auth/session` | `{staffId,staffAdminType}` 또는 401 |
| POST | `/auth/logout` | 204 |
| PATCH | `/auth/password` | `{currentStaffPassword,newStaffPassword}` |
| GET | `/products` | 제품+옵션 평면 배열 또는 제품 헤더 배열 |
| GET | `/products/:productNumber/items` | 옵션 배열 (헤더 배열일 때 자동 호출) |
| PATCH | `/products/:productItemNumber` | `{productItemCost,productItemCount,productItemLeft,productItemMaxCount}` |
| POST | `/products/apply` | `{productNumber}` — 각 옵션 PATCH 성공 후 1회, Product 헤더 반영 |
| GET | `/participants` | 공개용 Staff 및 행사 정보 배열 |
| GET | `/participants/:staffId/sns` | 공개 SNS 배열 |
| PATCH | `/participants/:staffId` | `{staffStatus}` (15자 이하) |
| GET | `/staff` | 기존 스태프 업무 조회 |
| POST | `/orders` | `{ordersConfrim:1,ordersContents:[{productNumber,ordersContentItems:[{productItemNumber,productCount}]}]}` → 전체 주문 |
| GET | `/orders` | 직원 계산현황 주문 배열 (본인 주문으로 가정) |
| GET | `/orders/:ordersNumber` | 전체 주문. 직원 3초 폴링 |
| DELETE | `/orders/:ordersNumber` | 상태 0인 미결제 주문 전체 삭제, 예약 재고 복원, 204 |
| POST | `/orders/:ordersNumber/return` | `{ordersConfrim:0}` — 확정된 미결제 주문을 수정 상태로 되돌림 → 전체 주문 |
| PATCH | `/orders/:ordersNumber/payment` | `{ordersPurchaseType:"CASH"}` 또는 `TRANSFER` → 전체 주문 |
| POST | `/orders/:ordersNumber/complete` | 직원 실제 수금 확인 후 완료 |
| GET | `/pos/status` | `{mode:0,order:null}` 또는 `{mode:1,order:{...}}` (3초) |
| POST | `/pos/orders/:ordersNumber/confirm` | `{ordersConfrim:0}` 또는 `{ordersConfrim:2}` → 최신 POS 상태 |
| GET | `/pos/orders/:ordersNumber/result` | 직전 확정 주문의 `{ordersNumber,ordersRemittance,ordersConfrim}`. 삭제됐다면 null 반환 |
| GET | `/pos/roster` | 기존 V6.5 로스터 배열 |

기존 상세만 삭제/삽입하는 API도 하위 호환용으로 남아 있으나 V7 화면에서는 호출하지 않습니다. `Order.jsx`는 **기존 Orders 헤더와 두 상세 테이블 모두 삭제 → 새로운 Orders 번호와 상세 생성** 순서를 사용합니다. 실제 서버에서는 삭제 권한, 미결제 여부, 상태 0, 재고 예약 복구, FK 삭제 순서, 트랜잭션, 동시 처리, 중복 요청 방지가 필요합니다. 두 HTTP 호출 사이의 실패는 서버에서 원자적으로 처리되지 않으므로 운영 환경에서는 멱등키와 복구 절차가 필요합니다.

## 재고 응답 예시

```json
[
  {"eventNumber":1,"productNumber":1,"productName":"아크릴 키링","productItemNumber":4,"productItemName":"옵션1","productItemCost":8000,"productItemCount":100,"productItemLeft":50,"productItemMaxCount":2,"productMaxCount":null}
]
```

`productItemMaxCount`가 0/null이면 무제한으로 가정하되 남은 수량은 초과할 수 없습니다. 헤더 최대치 `productMaxCount`도 있으면 모든 옵션에 합산 적용. 헤더 반영 API는 백엔드에서 어떤 Product 컬럼을 재계산할지 결정해야 합니다. 가격은 옵션 가격을 최종 단가로 가정합니다.

## 참가자 및 SNS 응답

```json
[
  {"staffId":"916","eventNumber":1,"staffName":"참가자 A","staffBaseNumber":916,"staffProfileImage":"staff-916.png","staffDescription":"Maximum effort!","staffMain":"예시 작품","staffStatus":"부스 대기","staffPersonalColor":"626ADD","staffSecondaryColor":"B7D6C5"}
]
```

```json
[
  {"staffId":"916","snsName":"X","snsNumber":1,"snsShow":true,"snsFullname":"https://x.com","snsLink":"@example","snsFullLink":"https://x.com/example"}
]
```

`staffMain`과 `staffStatus`는 새 Staff 컬럼에 대응합니다. `snsFullname`/`snsFullLink`는 사용자 정의 함수 또는 조인 결과로 가정하며 대문자 원본 응답도 링크 렌더러가 일부 지원합니다. SNS 공개 여부는 서버에서도 필터링합니다. Brandfetch Client ID는 `VITE_BRANDFETCH_CLIENT_ID`에 공개 ID만 입력 (비밀 키 금지). 미설정 또는 로고 로드 실패 시 일반 링크 기호를 사용합니다.

## 주문 응답 예시 (주문 조회, 생성, 돌아가기, 결제 수단 변경)

```json
{
  "ordersNumber":12,"eventNumber":1,"ordersConfrim":1,"ordersRemittance":false,"ordersPurchaseType":"TRANSFER","ordersCost":16000,
  "boothAccountBank":"예시 은행","boothAccountNumber":"000-0000-0000","boothAccountDepositor":"예시 예금주","paymentQrUrl":"payment-qr.png",
  "ordersContents":[{"ordersContentNumber":35,"productNumber":1,"productName":"아크릴 키링","productCost":16000,"productCount":2,"ordersContentItems":[{"ordersContentItemNumber":55,"productItemNumber":4,"productNumber":1,"productName":"아크릴 키링","productItemName":"옵션1","productCost":8000,"productCount":2}]}]
}
```

`ordersConfrim`: 0 수정, 1 확인 대기, 2 거래 확정. `ordersRemittance`는 boolean 또는 MySQL 숫자 0/1. POS 상태는 미결제이며 상태 1/2인 주문만 보여주도록 선택해야 합니다. 상태 0도 미결제일 수 있지만 손님에게 로스터를 보여주도록 제외합니다. 완료 장면은 모드 0만으로 판단하지 않고 직전 확정 주문의 결제 결과를 조회해 실제 완료 확인 후 3초간 보여줍니다. 결제 완료 버튼은 직원에만 표시합니다.

## 로스터

V6.5와 같은 `staffId,staffName,staffLastName,staffFirstName,staffBaseNumber,staffProfileImage,staffPersonalColor,staffSecondaryColor,boothName` 및 선택적 `colors`, `flight`, `trails`를 사용합니다.
