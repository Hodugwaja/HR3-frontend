import { defineConfig } from 'vite';

const proxy = {
    '/api': {
        target: 'http://127.0.0.1:25501',
        changeOrigin: true
    }
};

export default defineConfig({

    server: {
        host: '0.0.0.0',
        port: 25501,
        strictPort: true,
        proxy
    },

    preview: {
        host: '0.0.0.0',
        port: 25501,
        strictPort: true,
        proxy
    }

});