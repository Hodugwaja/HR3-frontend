import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER_PHASE, scheduleRosterPhase } from '../src/pos/rosterSequence.js';

// 실제 기다림 없이 장면 전환의 타이밍과 취소를 검사합니다.
function createTimers() {
  const pending = new Map();
  let nextId = 0;
  return {
    pending,
    setTimeout(callback, delay) {
      const id = ++nextId;
      pending.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { pending.delete(id); },
    fire() {
      const [id, task] = pending.entries().next().value;
      pending.delete(id);
      task.callback();
    },
  };
}

test('기수 1.6초 후 로스터 시작, 실제 시작 후 6초 뒤 다음 참가자', () => {
  const timers = createTimers();
  const phases = [ROSTER_PHASE.NUMBER];
  scheduleRosterPhase(ROSTER_PHASE.NUMBER, () => {
    phases.push(ROSTER_PHASE.ROSTER);
    scheduleRosterPhase(ROSTER_PHASE.ROSTER, () => phases.push('NEXT'), timers);
  }, timers);
  assert.equal([...timers.pending.values()][0].delay, 1600);
  timers.fire();
  assert.deepEqual(phases, ['NUMBER', 'ROSTER']);
  assert.equal([...timers.pending.values()][0].delay, 6000);
  timers.fire();
  assert.deepEqual(phases, ['NUMBER', 'ROSTER', 'NEXT']);
});

test('결제 화면으로 이동하면 남은 장면 타이머 취소', () => {
  const timers = createTimers();
  const cancel = scheduleRosterPhase(ROSTER_PHASE.ROSTER, () => assert.fail('취소되지 않음'), timers);
  cancel();
  assert.equal(timers.pending.size, 0);
});
