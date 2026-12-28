import { newQuickJSWASMModule } from 'quickjs-emscripten';
import releaseVariant from '@jitl/quickjs-singlefile-browser-release-sync';
import { DS_CODE } from './dsSource.js';

let quickJSPromise = null;

function getModule() {
    if (!quickJSPromise) {
        quickJSPromise = newQuickJSWASMModule(releaseVariant);
    }
    return quickJSPromise;
}

function formatValue(val) {
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'string') return val;
    if (typeof val === 'object') {
        try {
            return JSON.stringify(val, null, 2);
        } catch (e) {
            return String(val);
        }
    }
    return String(val);
}

self.onmessage = async (event) => {
    const { code, timeoutMs = 3000 } = event.data;

    if (!code || code.trim() === '') {
        self.postMessage({ error: 'No code provided' });
        return;
    }

    let QuickJS;
    try {
        QuickJS = await getModule();
    } catch (err) {
        self.postMessage({ error: `Failed to initialize QuickJS WebAssembly runtime: ${err.message}` });
        return;
    }

    const start = performance.now();
    const output = [];

    const vm = QuickJS.newContext();

    try {
        // Enforce 16MB WebAssembly Linear Memory Hard Cap
        vm.runtime.setMemoryLimit(16 * 1024 * 1024);

        // Enforce execution timeout via WASM interrupt handler
        const deadline = Date.now() + timeoutMs;
        vm.runtime.setInterruptHandler(() => Date.now() > deadline);

        // Create console object inside QuickJS sandbox
        const logFn = vm.newFunction('log', (...args) => {
            const dumped = args.map(arg => {
                try {
                    return formatValue(vm.dump(arg));
                } catch (e) {
                    return String(arg);
                }
            });
            output.push(dumped.join(' '));
        });

        const errorFn = vm.newFunction('error', (...args) => {
            const dumped = args.map(arg => {
                try {
                    return formatValue(vm.dump(arg));
                } catch (e) {
                    return String(arg);
                }
            });
            output.push(`[ERROR] ${dumped.join(' ')}`);
        });

        const warnFn = vm.newFunction('warn', (...args) => {
            const dumped = args.map(arg => {
                try {
                    return formatValue(vm.dump(arg));
                } catch (e) {
                    return String(arg);
                }
            });
            output.push(`[WARN] ${dumped.join(' ')}`);
        });

        const consoleObj = vm.newObject();
        vm.setProp(consoleObj, 'log', logFn);
        vm.setProp(consoleObj, 'error', errorFn);
        vm.setProp(consoleObj, 'warn', warnFn);
        vm.setProp(consoleObj, 'info', logFn);
        vm.setProp(vm.global, 'console', consoleObj);

        logFn.dispose();
        errorFn.dispose();
        warnFn.dispose();
        consoleObj.dispose();

        // Inject DataStructures bundle into QuickJS
        if (DS_CODE) {
            const dsRes = vm.evalCode(DS_CODE);
            if (dsRes.error) {
                console.warn('DS bundle eval warning:', vm.dump(dsRes.error));
                dsRes.error.dispose();
            } else {
                dsRes.value.dispose();
            }

            const unpackRes = vm.evalCode(`
                var {
                    BinarySearchTree, AvlTree, LinkedList, DoublyLinkedList,
                    MinPriorityQueue, MaxPriorityQueue, PriorityQueue, Queue,
                    Stack, Trie, Graph, DirectedGraph, ListNode, TreeNode,
                    DataStructures
                } = (typeof DSBundle !== 'undefined' ? DSBundle : {});
            `);
            if (unpackRes.error) {
                unpackRes.error.dispose();
            } else {
                unpackRes.value.dispose();
            }
        }

        // Execute user code in QuickJS-Wasm sandbox
        const res = vm.evalCode(code);

        if (res.error) {
            const errorObj = vm.dump(res.error);
            res.error.dispose();

            const errMsg = (errorObj && errorObj.message) ? errorObj.message : String(errorObj);

            if (errMsg.toLowerCase().includes('interrupted')) {
                self.postMessage({
                    error: `Execution Timed Out: Exceeded ${timeoutMs}ms limit. Infinite loop safely terminated by QuickJS WebAssembly interrupt handler.`,
                    output: output.join('\n'),
                    executionTime: `${(performance.now() - start).toFixed(2)} ms`,
                    memoryUsed: 'N/A',
                    engine: 'QuickJS-WASM (Client Zero-Trust Sandbox)'
                });
                return;
            }

            if (errMsg.toLowerCase().includes('out of memory')) {
                self.postMessage({
                    error: `Out of Memory: Exceeded 16MB WebAssembly linear memory cap. Allocation halted safely by QuickJS sandbox.`,
                    output: output.join('\n'),
                    executionTime: `${(performance.now() - start).toFixed(2)} ms`,
                    memoryUsed: '16.00 MB (Capped)',
                    engine: 'QuickJS-WASM (Client Zero-Trust Sandbox)'
                });
                return;
            }

            self.postMessage({
                error: `Runtime Error: ${errMsg}`,
                output: output.join('\n'),
                executionTime: `${(performance.now() - start).toFixed(2)} ms`,
                memoryUsed: 'N/A',
                engine: 'QuickJS-WASM (Client Zero-Trust Sandbox)'
            });
            return;
        }

        let returnedVal;
        try {
            returnedVal = vm.dump(res.value);
        } catch (e) {
            returnedVal = undefined;
        }
        res.value.dispose();

        const end = performance.now();

        // Calculate QuickJS memory footprint
        let memoryUsed = '-- MB';
        try {
            const mem = vm.runtime.computeMemoryUsage();
            const memoryVal = vm.dump(mem);
            mem.dispose();
            if (memoryVal && memoryVal.memory_used_size) {
                memoryUsed = `${(memoryVal.memory_used_size / (1024 * 1024)).toFixed(2)} MB / 16 MB`;
            }
        } catch (e) {
            memoryUsed = '< 1.00 MB / 16 MB';
        }

        let finalOutput = output.join('\n');
        if (!finalOutput && returnedVal !== undefined) {
            finalOutput = formatValue(returnedVal);
        }

        self.postMessage({
            output: finalOutput || 'Code executed successfully with no output.',
            executionTime: `${(end - start).toFixed(2)} ms`,
            memoryUsed,
            engine: 'QuickJS-WASM (Client Zero-Trust Sandbox)'
        });

    } catch (err) {
        self.postMessage({
            error: `Sandbox execution failure: ${err.message}`,
            executionTime: `${(performance.now() - start).toFixed(2)} ms`,
            memoryUsed: 'N/A',
            engine: 'QuickJS-WASM (Client Zero-Trust Sandbox)'
        });
    } finally {
        try {
            vm.dispose();
        } catch (e) {}
    }
};
