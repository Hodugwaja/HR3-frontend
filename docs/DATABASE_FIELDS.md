# DB 컬럼 ↔ API camelCase 매핑 (V6.3)

사용자가 제공한 13개 테이블의 원래 컬럼명을 유지합니다. 대소문자와 약어는 일관된 lower camelCase로 변환합니다. 이 문서는 DB 스키마 변경이나 신규 화면 구현을 뜻하지 않습니다. 모든 컬럼을 API에 공개하라는 의미도 아닙니다. 비밀번호, 비공개 이메일/전화번호 등은 응답에서 제외하거나 공개 여부를 검사해야 합니다.

예: `SNS_name` → `snsName`, `Event_template_num` → `eventTemplateNum`.

## Staff
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Staff_id` | `staffId` |
| `Staff_name` | `staffName` |
| `Staff_last_name` | `staffLastName` |
| `Staff_first_name` | `staffFirstName` |
| `Staff_password` | `staffPassword` |
| `Staff_email` | `staffEmail` |
| `Staff_email_show` | `staffEmailShow` |
| `Staff_phone_number` | `staffPhoneNumber` |
| `Staff_phone_number_show` | `staffPhoneNumberShow` |
| `Staff_sign_date` | `staffSignDate` |
| `Staff_profile_image` | `staffProfileImage` |
| `Staff_description` | `staffDescription` |
| `Staff_admin_type` | `staffAdminType` |
| `Staff_base_number` | `staffBaseNumber` |
| `Staff_personal_color` | `staffPersonalColor` |
| `Staff_secondary_color` | `staffSecondaryColor` |

## Staff_SNS
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Staff_id` | `staffId` |
| `SNS_name` | `snsName` |
| `SNS_number` | `snsNumber` |
| `SNS_link` | `snsLink` |
| `SNS_show` | `snsShow` |

## Booth
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Booth_number` | `boothNumber` |
| `Booth_name` | `boothName` |
| `Booth_description` | `boothDescription` |
| `Booth_leader_id` | `boothLeaderId` |
| `Booth_account_number` | `boothAccountNumber` |
| `Booth_account_bank` | `boothAccountBank` |
| `Booth_account_depositor` | `boothAccountDepositor` |
| `Booth_Image` | `boothImage` |
| `Booth_Banner` | `boothBanner` |

## Event_template
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Event_template_num` | `eventTemplateNum` |
| `Event_template_name` | `eventTemplateName` |
| `Event_template_start_date` | `eventTemplateStartDate` |
| `Event_template_end_date` | `eventTemplateEndDate` |
| `Event_template_start_time` | `eventTemplateStartTime` |
| `Event_template_end_time` | `eventTemplateEndTime` |

## Event
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Event_number` | `eventNumber` |
| `Booth_number` | `boothNumber` |
| `Booth_name` | `boothName` |
| `Event_template_num` | `eventTemplateNum` |
| `Event_name` | `eventName` |
| `Event_description` | `eventDescription` |
| `Event_start_date` | `eventStartDate` |
| `Event_end_date` | `eventEndDate` |
| `Event_start_time` | `eventStartTime` |
| `Event_end_time` | `eventEndTime` |
| `Event_cost_money` | `eventCostMoney` |
| `Event_other_money` | `eventOtherMoney` |
| `Event_sales_money` | `eventSalesMoney` |
| `Event_leader_id` | `eventLeaderId` |
| `Booth_account_number` | `boothAccountNumber` |
| `Booth_account_bank` | `boothAccountBank` |
| `Booth_account_depositor` | `boothAccountDepositor` |
| `Event_Image` | `eventImage` |
| `Event_Banner` | `eventBanner` |

## Event_Staff
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Staff_id` | `staffId` |
| `Staff_name` | `staffName` |
| `Event_number` | `eventNumber` |
| `Event_name` | `eventName` |
| `Event_Staff_status` | `eventStaffStatus` |
| `Event_Staff_admin` | `eventStaffAdmin` |

## Ticket
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Event_number` | `eventNumber` |
| `Event_name` | `eventName` |
| `Ticket_number` | `ticketNumber` |
| `Ticket_name` | `ticketName` |
| `Ticket_code` | `ticketCode` |
| `Ticket_type` | `ticketType` |
| `Ticket_status` | `ticketStatus` |
| `Staff_id` | `staffId` |

## Product
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Product_number` | `productNumber` |
| `Event_number` | `eventNumber` |
| `Event_name` | `eventName` |
| `Product_name` | `productName` |
| `Product_type_number` | `productTypeNumber` |
| `Product_type` | `productType` |
| `Product_Image` | `productImage` |
| `Product_cost` | `productCost` |
| `Product_description` | `productDescription` |
| `Product_max_count` | `productMaxCount` |

## Product_Type
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Product_Type_Number` | `productTypeNumber` |
| `Product_Type_Name` | `productTypeName` |
| `Booth_number` | `boothNumber` |

## Product_Item
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Product_Item_number` | `productItemNumber` |
| `Product_number` | `productNumber` |
| `product_name` | `productName` |
| `Product_Item_name` | `productItemName` |
| `Product_Item_cost` | `productItemCost` |
| `Product_Item_Count` | `productItemCount` |
| `Product_Item_Left` | `productItemLeft` |
| `Product_Item_max_count` | `productItemMaxCount` |

## Orders
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Orders_number` | `ordersNumber` |
| `Event_number` | `eventNumber` |
| `Event_name` | `eventName` |
| `Orders_Cost` | `ordersCost` |
| `Orders_remittance` | `ordersRemittance` |
| `Orders_Confrim` | `ordersConfrim` |
| `Orders_date` | `ordersDate` |
| `Orders_Purchase_Type` | `ordersPurchaseType` |

## Orders_Content
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Orders_Content_number` | `ordersContentNumber` |
| `Orders_number` | `ordersNumber` |
| `Product_number` | `productNumber` |
| `Product_name` | `productName` |
| `Product_cost` | `productCost` |
| `Product_count` | `productCount` |

## Orders_Content_Item
| DB 컬럼 | JavaScript / JSON |
|---|---|
| `Orders_Content_Item_number` | `ordersContentItemNumber` |
| `Orders_Content_number` | `ordersContentNumber` |
| `Orders_number` | `ordersNumber` |
| `Product_number` | `productNumber` |
| `Product_name` | `productName` |
| `Product_Item_Number` | `productItemNumber` |
| `Product_Item_name` | `productItemName` |
| `Product_cost` | `productCost` |
| `Product_count` | `productCount` |

## DB에 없는 API 전용 필드
- `currentStaffPassword`, `newStaffPassword`: 비밀번호 변경 요청. `confirmStaffPassword`는 UI 전용이며 전송하지 않습니다.
- `ordersContents`, `ordersContentItems`: 관계를 나타내는 중첩 배열. 테이블의 컬럼은 아닙니다.
- `mode`, `ordersStatus`, `ownerStaffId`: POS 상태, 취소/대기/완료, 주문 소유자 확인을 위한 API 전용 값. 현재 스키마에는 이를 저장할 컬럼이 없습니다. 실제 서버에서 영속 상태 및 접근 권한을 설계해야 합니다.
- `paymentQrUrl`, `isDemo`: 결제 QR 주소 및 테스트 표시.
- `staffTask`: 선택적인 스태프 업무 표시.
- `colors`, `flight`, `trails`: DB에 없는 로스터 연출용 설정. 영문 성/이름은 `staffLastName`, `staffFirstName`을 직접 사용합니다. `staffName`은 임의로 분리하지 않습니다.
- `role`, `id` 등 일반적인 UI 내부 변수는 DB 레코드 필드가 아니므로 사용할 수 있습니다.

## V6.5 거래 확정 규칙

`Orders_Confrim` (TINYINT) → `ordersConfrim` (JSON 정수 0/1/2). DB 철자 Confrim을 그대로 유지합니다. 0: 직원 수정, 1: 거래 요청/손님 확인 대기, 2: 손님 확정/결제 가능. `Orders_remittance`는 별도의 결제 완료 여부입니다. 기존 화면 제어용 `posStage`와 `presentation`은 제거했습니다.

## V7 추가 필드

| DB / 조회 결과 | camelCase | 설명 |
|---|---|---|
| Staff_main (가정한 DB 표기) | staffMain | 대표작, 화면 최대 15자 |
| Staff_status (가정한 DB 표기) | staffStatus | 현재 위치, 최대 15자 |
| SNSFullname (사용자 정의 함수 결과) | snsFullname | Brandfetch용 도메인/URL |
| SNSLink (조회 결과) | snsLink | 화면에 표시할 SNS 문자열 |
| SNSFullLink (조회 결과) | snsFullLink | 실제 외부 링크 |

DB의 실제 이름은 사용자 제공 camelCase를 기준으로 하며 위 스네이크 케이스는 변환 설명용입니다. 기존 Event_Staff_status는 보존하지만 신규 참가자 수정 화면에서는 staffStatus만 변경합니다. Orders_Confrim → ordersConfrim, Staff_last_name → staffLastName, Staff_first_name → staffFirstName 유지. V7에서는 수정 후 재요청 시 Orders 헤더까지 삭제하고 새 주문을 생성합니다.
