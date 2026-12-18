// @ts-check
import { defineConfig } from 'astro/config';

const base = '/';

// https://astro.build/config
export default defineConfig({
  site: 'https://software-architecture-explained.github.io',
  base,
  output: 'static',
});
