import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 本地开发 / 预览都在根路径；
// `npm run deploy` 会用 `--base=/five-layers/` 构建，以适配 GitHub Pages 的项目站点地址。
export default defineConfig({
  plugins: [react()],
})
