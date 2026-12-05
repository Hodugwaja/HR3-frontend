import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 25501, // 원하는 포트 번호
    strictPort: true, // 해당 포트가 사용 중일 때 다른 포트로 자동 변경하지 않고 오류 발생
  },
});