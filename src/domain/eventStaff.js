// DB의 Event_Staff_status에 대응하는 상태 코드입니다.
// 실제 서버가 다른 코드 체계를 쓰면 이 목록과 백엔드 검증을 함께 수정하세요.
export const EVENT_STAFF_STATUSES = ['부스', '특별한 어딘가', '열외', '부재'];

export function eventStaffKey({ eventNumber, staffId }) {
  return JSON.stringify([eventNumber, staffId]);
}
