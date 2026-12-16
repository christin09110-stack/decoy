import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// Forge serves Custom UI from a relative path, so assets must be relative too.
export default defineConfig({ base: './', plugins: [svelte()], build: { outDir: 'dist', assetsInlineLimit: 0, sourcemap: false } });
