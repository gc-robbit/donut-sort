import { defineConfig } from 'vite';

// Project-site GitHub Pages URL: https://gc-robbit.github.io/donut-sort/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/donut-sort/' : '/',
}));
