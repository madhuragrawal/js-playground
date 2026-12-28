import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

async function build() {
    console.log('Bundling JS Playground assets with esbuild...');

    // 1. Data Structures Bundle
    await esbuild.build({
        entryPoints: ['src/bundle/ds-entry.js'],
        bundle: true,
        minify: true,
        format: 'iife',
        globalName: 'DSBundle',
        outfile: 'public/dist/ds-bundle.min.js',
    });

    // 2. Generate dsSource.js for QuickJS embed
    const dsBundleContent = fs.readFileSync('public/dist/ds-bundle.min.js', 'utf8');
    fs.writeFileSync('src/worker/dsSource.js', `export const DS_CODE = ${JSON.stringify(dsBundleContent)};\n`);

    // 3. QuickJS-WASM Web Worker Bundle
    await esbuild.build({
        entryPoints: ['src/worker/quickjsWorkerEntry.js'],
        bundle: true,
        minify: true,
        format: 'iife',
        outfile: 'public/dist/quickjs-worker-bundle.min.js',
    });

    // 4. Standard Web Worker Bundle
    await esbuild.build({
        entryPoints: ['src/worker/workerEntry.js'],
        bundle: true,
        minify: true,
        format: 'iife',
        outfile: 'public/dist/worker-bundle.min.js',
    });

    console.log('Bundling completed successfully! Created:');
    console.log('   - public/dist/ds-bundle.min.js');
    console.log('   - public/dist/quickjs-worker-bundle.min.js');
    console.log('   - public/dist/worker-bundle.min.js');
}

build().catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
});
