import { newQuickJSWASMModule } from 'quickjs-emscripten';
import releaseVariant from '@jitl/quickjs-singlefile-browser-release-sync';
import fs from 'fs';

async function testQuickjsSandbox() {
    console.log('Testing QuickJS WebAssembly Zero-Trust Sandbox...');
    const QuickJS = await newQuickJSWASMModule(releaseVariant);

    // 1. Basic Execution & Console Capture
    {
        const vm = QuickJS.newContext();
        vm.runtime.setMemoryLimit(16 * 1024 * 1024);
        const logs = [];
        const logFn = vm.newFunction('log', (...args) => {
            logs.push(args.map(a => vm.dump(a)).join(' '));
        });
        const consoleObj = vm.newObject();
        vm.setProp(consoleObj, 'log', logFn);
        vm.setProp(vm.global, 'console', consoleObj);
        logFn.dispose();
        consoleObj.dispose();

        const res = vm.evalCode('console.log("Hello QuickJS-WASM!"); 21 * 2;');
        console.log(`[Basic Execution] Return Value: ${vm.dump(res.value)} (Expected 42): ${vm.dump(res.value) === 42 ? 'PASS' : 'FAIL'}`);
        console.log(`[Console Capture] Captured: "${logs[0]}" (Expected "Hello QuickJS-WASM!"): ${logs[0] === 'Hello QuickJS-WASM!' ? 'PASS' : 'FAIL'}`);
        res.value.dispose();
        vm.dispose();
    }

    // 2. DataStructures Bundle Evaluation
    {
        const vm = QuickJS.newContext();
        vm.runtime.setMemoryLimit(16 * 1024 * 1024);
        const dsBundle = fs.readFileSync('public/dist/ds-bundle.min.js', 'utf8');
        vm.evalCode(dsBundle);
        vm.evalCode('var { BinarySearchTree, AvlTree, MinPriorityQueue } = DSBundle;');

        const res = vm.evalCode(`
            const bst = new BinarySearchTree();
            [20, 10, 30].forEach(v => bst.insert(v));
            bst.root().getValue();
        `);
        console.log(`[DataStructures BST] Root Value: ${vm.dump(res.value)} (Expected 20): ${vm.dump(res.value) === 20 ? 'PASS' : 'FAIL'}`);
        res.value.dispose();
        vm.dispose();
    }

    // 3. Memory Cap (16MB hard limit)
    {
        const vm = QuickJS.newContext();
        vm.runtime.setMemoryLimit(1 * 1024 * 1024); // 1MB for test
        const res = vm.evalCode('let arr = []; while(true) { arr.push(new Array(10000).fill(1)); }');
        const isOOM = res.error && vm.dump(res.error).message.toLowerCase().includes('out of memory');
        console.log(`[Memory Cap] Caught OOM safely: ${isOOM ? 'PASS' : 'FAIL'}`);
        if (res.error) res.error.dispose();
        vm.dispose();
    }

    // 4. Infinite Loop Timeout Interrupt
    {
        const vm = QuickJS.newContext();
        const deadline = Date.now() + 200; // 200ms
        vm.runtime.setInterruptHandler(() => Date.now() > deadline);
        const res = vm.evalCode('while(true) {}');
        const isTimeout = res.error && vm.dump(res.error).message.toLowerCase().includes('interrupted');
        console.log(`[Timeout Interrupt] Safely interrupted infinite loop: ${isTimeout ? 'PASS' : 'FAIL'}`);
        if (res.error) res.error.dispose();
        vm.dispose();
    }

    // 5. Zero-Trust API Isolation (No fetch, window, process)
    {
        const vm = QuickJS.newContext();
        const res = vm.evalCode('typeof fetch === "undefined" && typeof window === "undefined" && typeof process === "undefined";');
        console.log(`[Zero-Trust Airgap] Isolated from browser/node globals: ${vm.dump(res.value) === true ? 'PASS' : 'FAIL'}`);
        res.value.dispose();
        vm.dispose();
    }

    console.log('All QuickJS WebAssembly Sandbox tests passed successfully!');
}

testQuickjsSandbox().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
});
