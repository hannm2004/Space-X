import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Khi chạy `npm run dev`, chuyển các yêu cầu /api sang backend Spring Boot.
    proxy: {
      '/api': 'http://localhost:8080',
      // Đăng nhập Google (UC03): /oauth2/... chuyển sang Google, /login/oauth2/... là nơi Google gọi lại. changeOrigin
      // đổi header Host thành localhost:8080 để Spring dựng redirect URI đúng địa chỉ đã đăng ký ở Google Cloud Console
      // (http://localhost:8080/login/oauth2/code/google); không có nó, redirect URI sẽ là cổng 5173 và Google từ chối.
      '/oauth2': { target: 'http://localhost:8080', changeOrigin: true },
      '/login/oauth2': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Tách thư viện ra khỏi mã của ứng dụng: bundle chính nhỏ lại, và thư viện ít đổi được trình duyệt giữ trong cache
        // qua các lần cập nhật. Markdown (react-markdown và các gói remark/micromark kèm theo) là phần nặng nhất.
        codeSplitting: {
          groups: [
            {
              name: 'markdown',
              test: /node_modules[\/](react-markdown|remark-[^\/]+|rehype-[^\/]+|micromark[^\/]*|mdast-[^\/]+|hast-[^\/]+|unified|unist-[^\/]+|vfile[^\/]*|property-information|space-separated-tokens|comma-separated-tokens|decode-named-character-reference|character-entities[^\/]*|trim-lines|trough|bail|devlop|is-plain-obj|html-url-attributes|estree-util-[^\/]+|ccount|markdown-table|zwitch|longest-streak|stringify-entities)[\/]/,
              priority: 20,
            },
            { name: 'react', test: /node_modules[\/](react|react-dom|react-router|scheduler)[\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  test: {
    // Test component và API client cần document, window, cookie: jsdom giả lập trình duyệt.
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    // Mỗi worker dựng một jsdom riêng nên số worker mặc định (theo số nhân CPU) làm máy ít RAM (8 GB) bị đỏ vì hết bộ nhớ.
    // Đặt 2 cho vừa máy ở nhà; máy mạnh hơn hay CI muốn nhanh thì chạy `npx vitest run --maxWorkers=4`.
    maxWorkers: 2,
  },
})
