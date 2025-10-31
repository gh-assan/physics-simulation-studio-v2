import path from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, './src/core'),
      '@plugins': path.resolve(__dirname, './src/plugins'),
      '@interfaces': path.resolve(__dirname, './src/interfaces'),
      '@studio': path.resolve(__dirname, './src/studio'),
      '@rendering': path.resolve(__dirname, './src/rendering'),
    },
  },
})
