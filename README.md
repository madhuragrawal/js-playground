# JS Playground & Zero-Trust Sandbox

> **Interactive JavaScript Developer Sandbox, Algorithm Visualizer & WebAssembly Runtime**  
> Powered by Monaco Editor, `@datastructures-js`, compiled **QuickJS WebAssembly (WASM)** zero-trust client sandboxing, and server-side V8 isolates (`isolated-vm`).

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![WebAssembly](https://img.shields.io/badge/WebAssembly-QuickJS--WASM-654FF0.svg)
![Express](https://img.shields.io/badge/express-v5.2.1-informational.svg)
![Monaco Editor](https://img.shields.io/badge/monaco--editor-v0.45.0-blueviolet.svg)

---

## Highlights & Features

* **⚡ Dual Zero-Trust Sandboxing Architecture**:
  * **QuickJS-WASM Client Sandbox**: Executes untrusted code inside a memory-capped WebAssembly linear memory container with a **hard 16MB limit**, **3000ms interrupt timeout**, and **zero DOM/network API access**. Eliminates prototype pollution and browser token leakage client-side.
  * **V8 Isolate Sandbox (`isolated-vm`)**: Secure backend execution with strict memory caps (64MB–128MB) and CPU timeouts (5s) blocking Node.js globals (`process`, `fs`, `require`).
  * **Standard Web Worker**: Zero-latency local execution running in browser background threads.
* **📊 Algo Arena (Interactive Visualizer & Benchmark Suite)**:
  * **Interactive Step Visualizer**: Color-coded bar animations highlighting active comparisons, swaps, pivots, and sorted partitions with play/pause/step telemetry.
  * **Real-World Data Distributions**: Benchmark best-case and worst-case behaviors across **Random**, **Nearly Sorted (90%)**, **Reversed (Worst-Case)**, **Few Unique (Heavy Duplicates)**, and **Already Sorted** arrays.
  * **Algorithms Supported**: QuickSort, HeapSort, InsertionSort, SelectionSort, BubbleSort, Binary Search, and Linear Search.
* **Monaco Editor Integration**: Features VS Code's editor engine with syntax highlighting, custom formatting, and code completion.
* **Native `@datastructures-js` Suite**: Natively includes industry-standard data structures:
  * **Trees**: `BinarySearchTree`, `AvlTree`
  * **Queues & Heaps**: `MinPriorityQueue`, `MaxPriorityQueue`, `PriorityQueue`, `Queue`, `Stack`
  * **Lists**: `LinkedList`, `DoublyLinkedList`, `ListNode`
  * **Search & Graphs**: `Trie`, `Graph`, `DirectedGraph`, `TreeNode`
* **Dynamic Monaco IntelliSense (`/api/types`)**: Real-time TypeScript autocompletion, signature hints, and hover docs.
* **Universal Canvas Visualizer Engine**: Renders interactive HTML5 Canvas graphics for Trees, Linked Lists, Priority Queues, Stacks, Queues, Tries, and Graphs.
* **Multi-Structure Switcher**: Automatically detects user-declared data structure variables and provides instant chip tabs to switch canvas visualizers.
* **Real-time Performance Metrics**: Displays execution time in milliseconds and JS heap memory consumption in megabytes.
* **1-Click Code Presets**: Verified templates for Binary Search Trees, AVL Trees, Priority Queues, Graphs, Tries, and LeetCode problem solving.

---

## Production Project Architecture

```
js-playground/
├── server/                        # Backend Application & Sandboxing
│   ├── app.js                     # Express app setup & server launcher
│   ├── routes/                    # API endpoints (/api/types, /execute)
│   ├── sandbox/                   # V8 isolate manager (isolated-vm context setup)
│   └── utils/                     # Code security validator (isCodeSafe)
│
├── src/                           # Frontend Build Source Inputs
│   ├── bundle/                    # Data Structures Bundle Entry
│   │   └── ds-entry.js            # Exports @datastructures-js + ListNode/TreeNode
│   ├── visualizer/                # Universal Visualizer Engine
│   │   └── visualizerEngine.js    # Canvas rendering engine
│   └── worker/                    # Web Worker Execution Engines
│       ├── quickjsWorkerEntry.js  # QuickJS WebAssembly sandbox worker
│       ├── testQuickjsSandbox.mjs # QuickJS unit test suite
│       └── workerEntry.js         # Dedicated Web Worker source
│
├── public/                        # Production Static Assets & Compiled Outputs
│   ├── css/                       # Glassmorphic Dark IDE Styling System
│   ├── dist/                      # esbuild output targets
│   │   ├── ds-bundle.min.js       # Isomorphic Data Structures bundle
│   │   ├── quickjs-worker-bundle.min.js # Compiled QuickJS-Wasm sandbox bundle
│   │   └── worker-bundle.min.js   # Compiled Web Worker bundle
│   ├── scripts/                   # Production client modules
│   │   ├── algoArena.js           # Visualizer, dataset generators & benchmark race
│   │   ├── editor.js              # Monaco setup & typings loader
│   │   └── visualizerEngine.js    # Client visualizer script
│   └── index.html                 # Clean SPA interface & Algo Arena
│
├── build.js                       # Universal esbuild compilation pipeline
├── package.json                   # Dependencies, build scripts & metadata
└── README.md                      # Open-Source Showcase Documentation
```

---

## Quick Start & Installation

### Prerequisites
* **Node.js** (v18.0.0 or higher)
* **npm**

### Installation Steps

1. **Clone repository**:
   ```bash
   git clone https://github.com/madhuragrawal/js-playground.git
   cd js-playground
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build Bundles & Sandboxes**:
   ```bash
   npm run build
   ```

4. **Run Sandbox Tests**:
   ```bash
   npm run test:sandbox
   ```

5. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3005` in your web browser.
