import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackendClient } from '../src/api/backendClient.js';
import { BACKEND_ENDPOINTS, resolveEndpoint, findLegacyEndpoint, UnconfiguredEndpointError } from '../src/api/backendContract.js';
import { clearTokenSession, readTokenSession } from '../src/api/tokenSession.js';

function jsonResponse(data, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => data };
}

test('JWT 로그인 요청, Bearer 헤더, 로컬 세션 복원 및 로그아웃', async () => {
  clearTokenSession();
  const calls = [];
  const account = { staffId: '999', staffAdminType: 'POS' };
  const backend = createBackendClient({
    baseUrl: 'http://localhost:1212/api/af3/', profile: 'hr3', authMode: 'bearer',
    fetcher: async (url, options) => {
      calls.push([url, options]);
      return jsonResponse(url.endsWith('/auth/login') ? { token: 'test-token', account } : []);
    },
  });
  assert.equal(await backend.call('session'), null);
  assert.deepEqual(await backend.call('login', { body: { staffId: '999', staffPassword: '1234' } }), account);
  assert.equal(calls[0][0], 'http://localhost:1212/api/af3/auth/login');
  assert.equal(calls[0][1].credentials, 'omit');
  assert.equal(calls[0][1].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(calls[0][1].body), { staffId: '999', staffPassword: '1234' });
  assert.deepEqual(await backend.call('session'), account);
  const original = BACKEND_ENDPOINTS.products;
  try {
    // 주입된 예시 경로이며 실제 HR3 경로로 확인된 값은 아닙니다.
    BACKEND_ENDPOINTS.products = { ...original, path: '/test-inventory', method: 'GET' };
    await backend.call('products');
    assert.equal(calls[1][1].headers.Authorization, 'Bearer test-token');
    assert.equal(calls[1][0], 'http://localhost:1212/api/af3/test-inventory');
  } finally {
    BACKEND_ENDPOINTS.products = original;
  }
  await backend.call('logout');
  assert.equal(readTokenSession(), null);
});

test('미확인 API는 fetch를 호출하지 않으며 기존 계약은 명시적으로 선택해야 함', async () => {
  const backend = createBackendClient({ baseUrl: '/api', profile: 'hr3', fetcher: () => assert.fail('미확인 요청 전송 금지') });
  await assert.rejects(backend.call('stock', { params: { productItemNumber: 4 }, body: { productItemLeft: 3 } }), UnconfiguredEndpointError);
  assert.deepEqual(findLegacyEndpoint('/orders/check', 'GET'), { key: 'orderCheck', params: {} });
  assert.deepEqual(findLegacyEndpoint('/participants/a%2Fb', 'PATCH'), { key: 'participant', params: { staffId: 'a/b' } });
  assert.equal(resolveEndpoint('participant', { profile: 'legacy', params: { staffId: 'a/b' } }).path, '/participants/a%2Fb');
});

test('실제 API 요청 및 응답 변환 지점 검증', async () => {
  const original = BACKEND_ENDPOINTS.productDetails;
  try {
    BACKEND_ENDPOINTS.productDetails = {
      ...original, path: '/test-detail', method: 'GET',
      mapRequest: ({ params }) => ({ query: { productNumber: params.productNumber } }),
      mapResponse: data => data.rows,
    };
    const backend = createBackendClient({ baseUrl: '/api', profile: 'hr3', authMode: 'bearer',
      fetcher: async (url, options) => {
        assert.equal(url, '/api/test-detail?productNumber=12');
        assert.equal(options.body, undefined);
        return jsonResponse({ rows: [{ productNumber: 12 }] });
      },
    });
    assert.deepEqual(await backend.call('productDetails', { params: { productNumber: 12 } }), [{ productNumber: 12 }]);
  } finally { BACKEND_ENDPOINTS.productDetails = original; }
});

test('JWT 누락 또는 401 오류를 성공으로 처리하지 않음', async () => {
  clearTokenSession();
  const account = { staffId: '916', staffAdminType: 'USER' };
  const invalid = createBackendClient({ baseUrl: '/api', profile: 'hr3', authMode: 'bearer', fetcher: async () => jsonResponse(account) });
  await assert.rejects(invalid.call('login'), /JWT/);
  assert.equal(readTokenSession(), null);
  let rejectRequest = false;
  const backend = createBackendClient({ baseUrl: '/api', profile: 'legacy', authMode: 'bearer', fetcher: async () => rejectRequest ? jsonResponse({ message: '만료' }, 401) : jsonResponse({ accessToken: 'token', ...account }) });
  await backend.call('login');
  rejectRequest = true;
  await assert.rejects(backend.call('products'), /만료/);
  assert.equal(readTokenSession(), null);
});
