import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['src/main.jsx'],
            publicDirectory: '../backend/public',
            buildDirectory: 'build',
            refresh: ['../backend/resources/views/**'],
        }),
        react(),
        tailwindcss(),
    ],
});
