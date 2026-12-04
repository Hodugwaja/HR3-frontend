# 휴머의 릴레이 창작단3 — Frontend V7.1

V6.5에서 프론트엔드만 개편했습니다. Node.js 백엔드 및 MySQL 변경은 포함하지 않습니다.

## 실행

```bash
npm install
npm run dev
npm test
```

Mock 기본값: GUEST는 재고/참가자 조회. 직원 `user / 1234`, POS `999 / 1234`. 같은 브라우저의 두 탭으로 직원/POS를 테스트합니다. 새 Mock 저장소를 사용합니다. 이전 Mock 내역은 자동 이관하지 않습니다. 브라우저 탭 간 동시 저장은 실제 DB 트랜잭션을 대신하지 않습니다.

`.env.example`을 `.env`로 복사한 후 실제 API를 사용할 때 `VITE_USE_MOCK=false`를 설정합니다. 이제 `VITE_BACKEND_PROFILE` 설정은 필요하지 않습니다. 실제 서버에는 새 명세의 25개 API만 호출합니다. `docs/API.md` 참고. 모든 경로는 `/api/af3`를 기본으로 합니다.

## 주요 수정 파일

- `src/hr-design.css`: 시안 공통 그라데이션, 상단 헤더, 흰색 본문, 화면별 반응형 CSS
- `src/components/AppLayout.jsx`: 역할별 상단 메뉴, 계정/설정 메뉴
- `src/components/NewsTicker.jsx` / `src/config/news.json`: 뉴스 자막 무한 반복 및 가중치
- `src/pages/Inventory.jsx`: 제품별 옵션 2열/1열, 옵션 재고 수정 및 헤더 반영
- `src/pages/Participants.jsx`: 9:16 카드 가로 4장/세로 1장, 화살표, SNS, 상태 변경
- `src/pages/Order.jsx`: 3열 계산 관리, 수량 및 재고 제한, 거래 요청/수정/결제 완료
- `src/pages/OrderHistory.jsx`: 계산현황 기본 조회
- `src/pos/CheckoutDisplay.jsx` / `PosScreen.jsx`: 손님 확인, QR, 결제완료 장면
- `src/pos/roster.css` / `light.css`: 기존 로스터 애니메이션 + 은은한 밤하늘/구름 배경
- `src/api/backendContract.js`: 실제 API 주소/메서드
- `src/api/hr3Api.js`: query/body 및 주문 3단계 처리
- `src/api/backendClient.js`: 공통 fetch 및 인증
- `src/api/client.js`: 화면 API와 Mock 분기
- `src/settings/fonts.css` / `fontSettings.js`: 나눔고딕 기본값, 기존 개별 폰트 설정
- `docs/API.md`, `docs/DATABASE_FIELDS.md`: 연동 계약/DB 필드 정리

## 운영 전 확인

실제 이미지와 계좌 QR, Brandfetch 공개 Client ID 및 웹폰트 파일을 직접 등록해야 합니다. 폰트 및 캐릭터 원본은 포함하지 않습니다. 주문번호는 재요청 시 새로 발급합니다. 직원만 실제 결제 완료 버튼을 사용하며, POS는 직전 거래 결과를 확인하고 3초간 완료 화면을 표시합니다. 화면 새로고침 후 활성 주문 자동 복원은 아직 없습니다. API의 주소·응답·권한은 백엔드에 맞춰 검증해야 합니다. npm 설치 오류로 React/Vite 빌드와 실제 기기 통합 테스트는 완료하지 못했습니다.
