/**
 * Algo Arena: Sorting & Searching Visualizer and Benchmark Suite (Pure JavaScript)
 */
export class AlgoArena {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.array = [];
        this.originalArray = [];
        this.steps = [];
        this.currentStepIdx = 0;
        this.animationTimer = null;
        this.isPlaying = false;
        this.speedMs = 30; // ms per step

        this.highlightIndices = {
            comparing: [],
            swapping: [],
            pivot: null,
            sorted: new Set(),
            found: null
        };

        this.metrics = {
            comparisons: 0,
            swaps: 0,
            startTime: 0,
            elapsedTime: 0
        };

        this.onStepCallback = null;
        this.onCompleteCallback = null;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = (rect.width || 800) * dpr;
        this.canvas.height = (rect.height || 360) * dpr;
        this.ctx.scale(dpr, dpr);
        this.renderCanvas();
    }

    // =========================================================================
    // DATASET GENERATORS
    // =========================================================================
    static generateDataset(type, size) {
        const arr = new Int32Array(size);
        switch (type) {
            case 'sorted': {
                for (let i = 0; i < size; i++) arr[i] = Math.floor(10 + (i * 480) / size);
                break;
            }
            case 'reversed': {
                for (let i = 0; i < size; i++) arr[i] = Math.floor(490 - (i * 480) / size);
                break;
            }
            case 'nearly-sorted': {
                for (let i = 0; i < size; i++) arr[i] = Math.floor(10 + (i * 480) / size);
                // Perturb ~6% of items
                const swapsCount = Math.max(1, Math.floor(size * 0.06));
                for (let s = 0; s < swapsCount; s++) {
                    const i = Math.floor(Math.random() * size);
                    const j = Math.min(size - 1, Math.max(0, i + (Math.random() > 0.5 ? 2 : -2)));
                    const temp = arr[i];
                    arr[i] = arr[j];
                    arr[j] = temp;
                }
                break;
            }
            case 'few-unique': {
                const uniqueValues = [60, 180, 310, 440];
                for (let i = 0; i < size; i++) {
                    arr[i] = uniqueValues[Math.floor(Math.random() * uniqueValues.length)];
                }
                break;
            }
            case 'random':
            default: {
                for (let i = 0; i < size; i++) {
                    arr[i] = Math.floor(15 + Math.random() * 475);
                }
                break;
            }
        }
        return arr;
    }

    setArray(arr) {
        this.stopAnimation();
        this.originalArray = new Int32Array(arr);
        this.array = new Int32Array(arr);
        this.steps = [];
        this.currentStepIdx = 0;
        this.highlightIndices = {
            comparing: [],
            swapping: [],
            pivot: null,
            sorted: new Set(),
            found: null
        };
        this.metrics = { comparisons: 0, swaps: 0, startTime: 0, elapsedTime: 0 };
        this.renderCanvas();
    }

    reset() {
        this.stopAnimation();
        this.array = new Int32Array(this.originalArray);
        this.currentStepIdx = 0;
        this.highlightIndices = {
            comparing: [],
            swapping: [],
            pivot: null,
            sorted: new Set(),
            found: null
        };
        this.metrics = { comparisons: 0, swaps: 0, startTime: 0, elapsedTime: 0 };
        this.renderCanvas();
    }

    // =========================================================================
    // STEP RECORDER FOR INTERACTIVE VISUALIZER
    // =========================================================================
    recordSteps(algoName, target) {
        const a = Array.from(this.originalArray);
        const steps = [];

        switch (algoName.toLowerCase()) {
            case 'bubble':
            case 'bubblesort':
                this._recordBubbleSort(a, steps);
                break;
            case 'insertion':
            case 'insertionsort':
                this._recordInsertionSort(a, steps);
                break;
            case 'selection':
            case 'selectionsort':
                this._recordSelectionSort(a, steps);
                break;
            case 'quick':
            case 'quicksort':
                this._recordQuickSort(a, 0, a.length - 1, steps);
                for (let i = 0; i < a.length; i++) steps.push({ type: 'sorted', index: i });
                break;
            case 'heap':
            case 'heapsort':
                this._recordHeapSort(a, steps);
                break;
            case 'linearsearch':
                this._recordLinearSearch(a, target, steps);
                break;
            case 'binarysearch':
                this._recordBinarySearch(a, target, steps);
                break;
            default:
                this._recordBubbleSort(a, steps);
        }

        this.steps = steps;
        this.currentStepIdx = 0;
        return steps.length;
    }

    _recordBubbleSort(a, steps) {
        const n = a.length;
        for (let i = 0; i < n; i++) {
            let swapped = false;
            for (let j = 0; j < n - i - 1; j++) {
                steps.push({ type: 'compare', indices: [j, j + 1] });
                if (a[j] > a[j + 1]) {
                    const temp = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = temp;
                    steps.push({ type: 'swap', indices: [j, j + 1], values: [a[j], a[j + 1]] });
                    swapped = true;
                }
            }
            steps.push({ type: 'sorted', index: n - i - 1 });
            if (!swapped) {
                for (let k = 0; k < n - i - 1; k++) steps.push({ type: 'sorted', index: k });
                break;
            }
        }
    }

    _recordInsertionSort(a, steps) {
        const n = a.length;
        steps.push({ type: 'sorted', index: 0 });
        for (let i = 1; i < n; i++) {
            const key = a[i];
            let j = i - 1;
            steps.push({ type: 'pivot', index: i });
            while (j >= 0) {
                steps.push({ type: 'compare', indices: [j, j + 1] });
                if (a[j] > key) {
                    a[j + 1] = a[j];
                    steps.push({ type: 'overwrite', index: j + 1, value: a[j] });
                    j--;
                } else {
                    break;
                }
            }
            a[j + 1] = key;
            steps.push({ type: 'overwrite', index: j + 1, value: key });
            for (let k = 0; k <= i; k++) steps.push({ type: 'sorted', index: k });
        }
    }

    _recordSelectionSort(a, steps) {
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
            let minIdx = i;
            steps.push({ type: 'pivot', index: i });
            for (let j = i + 1; j < n; j++) {
                steps.push({ type: 'compare', indices: [minIdx, j] });
                if (a[j] < a[minIdx]) {
                    minIdx = j;
                    steps.push({ type: 'pivot', index: minIdx });
                }
            }
            if (minIdx !== i) {
                const temp = a[i];
                a[i] = a[minIdx];
                a[minIdx] = temp;
                steps.push({ type: 'swap', indices: [i, minIdx], values: [a[i], a[minIdx]] });
            }
            steps.push({ type: 'sorted', index: i });
        }
        steps.push({ type: 'sorted', index: n - 1 });
    }

    _recordQuickSort(a, low, high, steps) {
        if (low < high) {
            const pivot = a[high];
            steps.push({ type: 'pivot', index: high });
            let i = low;
            for (let j = low; j < high; j++) {
                steps.push({ type: 'compare', indices: [j, high] });
                if (a[j] < pivot) {
                    if (i !== j) {
                        const temp = a[i];
                        a[i] = a[j];
                        a[j] = temp;
                        steps.push({ type: 'swap', indices: [i, j], values: [a[i], a[j]] });
                    }
                    i++;
                }
            }
            if (i !== high) {
                const temp = a[i];
                a[i] = a[high];
                a[high] = temp;
                steps.push({ type: 'swap', indices: [i, high], values: [a[i], a[high]] });
            }
            steps.push({ type: 'sorted', index: i });
            this._recordQuickSort(a, low, i - 1, steps);
            this._recordQuickSort(a, i + 1, high, steps);
        } else if (low === high) {
            steps.push({ type: 'sorted', index: low });
        }
    }

    _recordHeapSort(a, steps) {
        const n = a.length;
        const heapify = (size, idx) => {
            let largest = idx;
            const l = 2 * idx + 1;
            const r = 2 * idx + 2;

            if (l < size) {
                steps.push({ type: 'compare', indices: [l, largest] });
                if (a[l] > a[largest]) largest = l;
            }
            if (r < size) {
                steps.push({ type: 'compare', indices: [r, largest] });
                if (a[r] > a[largest]) largest = r;
            }
            if (largest !== idx) {
                const temp = a[idx];
                a[idx] = a[largest];
                a[largest] = temp;
                steps.push({ type: 'swap', indices: [idx, largest], values: [a[idx], a[largest]] });
                heapify(size, largest);
            }
        };

        for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
            heapify(n, i);
        }
        for (let i = n - 1; i > 0; i--) {
            const temp = a[0];
            a[0] = a[i];
            a[i] = temp;
            steps.push({ type: 'swap', indices: [0, i], values: [a[0], a[i]] });
            steps.push({ type: 'sorted', index: i });
            heapify(i, 0);
        }
        steps.push({ type: 'sorted', index: 0 });
    }

    _recordLinearSearch(a, target, steps) {
        for (let i = 0; i < a.length; i++) {
            steps.push({ type: 'compare', indices: [i, i] });
            if (a[i] === target) {
                steps.push({ type: 'found', index: i });
                return;
            }
        }
    }

    _recordBinarySearch(a, target, steps) {
        let low = 0;
        let high = a.length - 1;
        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            steps.push({ type: 'pivot', index: mid });
            steps.push({ type: 'compare', indices: [mid, mid] });
            if (a[mid] === target) {
                steps.push({ type: 'found', index: mid });
                return;
            }
            if (a[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
    }

    // =========================================================================
    // ANIMATION & PLAYBACK
    // =========================================================================
    step() {
        if (this.currentStepIdx >= this.steps.length) {
            this.stopAnimation();
            if (this.onCompleteCallback) this.onCompleteCallback(this.metrics);
            return false;
        }

        const step = this.steps[this.currentStepIdx++];
        this.highlightIndices.comparing = [];
        this.highlightIndices.swapping = [];

        switch (step.type) {
            case 'compare':
                this.highlightIndices.comparing = step.indices;
                this.metrics.comparisons++;
                break;
            case 'swap':
                this.highlightIndices.swapping = step.indices;
                this.array[step.indices[0]] = step.values[0];
                this.array[step.indices[1]] = step.values[1];
                this.metrics.swaps++;
                break;
            case 'overwrite':
                this.highlightIndices.swapping = [step.index];
                this.array[step.index] = step.value;
                this.metrics.swaps++;
                break;
            case 'pivot':
                this.highlightIndices.pivot = step.index;
                break;
            case 'sorted':
                this.highlightIndices.sorted.add(step.index);
                break;
            case 'found':
                this.highlightIndices.found = step.index;
                break;
        }

        this.renderCanvas();
        if (this.onStepCallback) {
            this.onStepCallback(this.currentStepIdx, this.steps.length, this.metrics);
        }
        return true;
    }

    play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        const tick = () => {
            if (!this.isPlaying) return;
            const hasMore = this.step();
            if (hasMore) {
                this.animationTimer = setTimeout(tick, this.speedMs);
            }
        };
        tick();
    }

    pause() {
        this.stopAnimation();
    }

    stopAnimation() {
        this.isPlaying = false;
        if (this.animationTimer) {
            clearTimeout(this.animationTimer);
            this.animationTimer = null;
        }
    }

    setSpeed(ms) {
        this.speedMs = Math.max(2, ms);
    }

    // =========================================================================
    // CANVAS RENDERING
    // =========================================================================
    renderCanvas() {
        if (!this.ctx || !this.canvas) return;
        const width = this.canvas.clientWidth || 800;
        const height = this.canvas.clientHeight || 360;
        const ctx = this.ctx;

        ctx.clearRect(0, 0, width, height);

        const len = this.array.length;
        if (len === 0) return;

        const maxVal = 500;
        const padding = 12;
        const availableWidth = width - padding * 2;
        const barWidth = Math.max(2, (availableWidth / len) - 1);
        const gap = (availableWidth - (barWidth * len)) / Math.max(1, len - 1);

        for (let i = 0; i < len; i++) {
            const val = this.array[i];
            const barHeight = Math.max(4, (val / maxVal) * (height - 40));
            const x = padding + i * (barWidth + Math.max(0, gap));
            const y = height - barHeight - 10;

            let color = '#38bdf8'; // Default Cyan
            if (this.highlightIndices.found === i) {
                color = '#ec4899'; // Pink Target Found
            } else if (this.highlightIndices.sorted.has(i)) {
                color = '#10b981'; // Emerald Green
            } else if (this.highlightIndices.swapping.includes(i)) {
                color = '#ef4444'; // Red Swapping
            } else if (this.highlightIndices.comparing.includes(i)) {
                color = '#f59e0b'; // Amber Comparing
            } else if (this.highlightIndices.pivot === i) {
                color = '#a855f7'; // Purple Pivot
            }

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x, y, barWidth, barHeight, [2, 2, 0, 0]);
            ctx.fill();

            if (len <= 30) {
                ctx.fillStyle = '#94a3b8';
                ctx.font = '10px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(val, x + barWidth / 2, y - 4);
            }
        }
    }

    // =========================================================================
    // BENCHMARK RUNNER (Pure JavaScript)
    // =========================================================================
    static runSort(algoName, inputArr) {
        const arr = new Int32Array(inputArr);
        let comparisons = 0;
        let swaps = 0;

        const t0 = performance.now();
        switch (algoName.toLowerCase()) {
            case 'bubblesort': {
                const n = arr.length;
                for (let i = 0; i < n; i++) {
                    let swapped = false;
                    for (let j = 0; j < n - i - 1; j++) {
                        comparisons++;
                        if (arr[j] > arr[j + 1]) {
                            const tmp = arr[j];
                            arr[j] = arr[j + 1];
                            arr[j + 1] = tmp;
                            swaps++;
                            swapped = true;
                        }
                    }
                    if (!swapped) break;
                }
                break;
            }
            case 'insertionsort': {
                const n = arr.length;
                for (let i = 1; i < n; i++) {
                    const key = arr[i];
                    let j = i - 1;
                    while (j >= 0) {
                        comparisons++;
                        if (arr[j] > key) {
                            arr[j + 1] = arr[j];
                            swaps++;
                            j--;
                        } else break;
                    }
                    arr[j + 1] = key;
                }
                break;
            }
            case 'selectionsort': {
                const n = arr.length;
                for (let i = 0; i < n - 1; i++) {
                    let minIdx = i;
                    for (let j = i + 1; j < n; j++) {
                        comparisons++;
                        if (arr[j] < arr[minIdx]) minIdx = j;
                    }
                    if (minIdx !== i) {
                        const tmp = arr[i];
                        arr[i] = arr[minIdx];
                        arr[minIdx] = tmp;
                        swaps++;
                    }
                }
                break;
            }
            case 'quicksort': {
                const partition = (low, high) => {
                    const pivot = arr[high];
                    let i = low;
                    for (let j = low; j < high; j++) {
                        comparisons++;
                        if (arr[j] < pivot) {
                            if (i !== j) {
                                const tmp = arr[i];
                                arr[i] = arr[j];
                                arr[j] = tmp;
                                swaps++;
                            }
                            i++;
                        }
                    }
                    if (i !== high) {
                        const tmp = arr[i];
                        arr[i] = arr[high];
                        arr[high] = tmp;
                        swaps++;
                    }
                    return i;
                };
                const qsort = (low, high) => {
                    if (low < high) {
                        const pi = partition(low, high);
                        qsort(low, pi - 1);
                        qsort(pi + 1, high);
                    }
                };
                qsort(0, arr.length - 1);
                break;
            }
            case 'heapsort': {
                const n = arr.length;
                const heapify = (size, idx) => {
                    let largest = idx;
                    const l = 2 * idx + 1;
                    const r = 2 * idx + 2;
                    if (l < size) {
                        comparisons++;
                        if (arr[l] > arr[largest]) largest = l;
                    }
                    if (r < size) {
                        comparisons++;
                        if (arr[r] > arr[largest]) largest = r;
                    }
                    if (largest !== idx) {
                        const tmp = arr[idx];
                        arr[idx] = arr[largest];
                        arr[largest] = tmp;
                        swaps++;
                        heapify(size, largest);
                    }
                };
                for (let i = Math.floor(n / 2) - 1; i >= 0; i--) heapify(n, i);
                for (let i = n - 1; i > 0; i--) {
                    const tmp = arr[0];
                    arr[0] = arr[i];
                    arr[i] = tmp;
                    swaps++;
                    heapify(i, 0);
                }
                break;
            }
            default:
                arr.sort((a, b) => a - b);
        }
        const t1 = performance.now();

        return {
            executionTime: Math.max(0.001, t1 - t0),
            comparisons,
            swaps,
            sortedArray: arr
        };
    }

    static runSearch(algoName, inputArr, target) {
        const arr = new Int32Array(inputArr);
        let comparisons = 0;
        const t0 = performance.now();
        let foundIndex = -1;

        if (algoName.toLowerCase() === 'binarysearch') {
            let low = 0;
            let high = arr.length - 1;
            while (low <= high) {
                const mid = Math.floor((low + high) / 2);
                comparisons++;
                if (arr[mid] === target) {
                    foundIndex = mid;
                    break;
                }
                if (arr[mid] < target) low = mid + 1;
                else high = mid - 1;
            }
        } else {
            for (let i = 0; i < arr.length; i++) {
                comparisons++;
                if (arr[i] === target) {
                    foundIndex = i;
                    break;
                }
            }
        }
        const t1 = performance.now();

        return {
            executionTime: Math.max(0.001, t1 - t0),
            comparisons,
            foundIndex
        };
    }

    // =========================================================================
    // EDUCATIONAL INSIGHT GENERATOR
    // =========================================================================
    static getDistributionExplanation(distribution, winnerAlgo) {
        const insights = {
            'sorted': {
                title: 'Sorted Distribution ($O(n)$ vs $O(n \\log n)$)',
                text: 'Insertion Sort and Bubble Sort run in optimal linear $O(n)$ time on already-sorted arrays, avoiding recursive branching. Naive QuickSort with end-pivot can degrade towards $O(n^2)$ if not randomized.'
            },
            'nearly-sorted': {
                title: 'Nearly Sorted Distribution (Adaptive Algorithms)',
                text: 'Adaptive algorithms like Insertion Sort dominate on nearly-sorted data because elements require an average displacement of only $k$ steps ($O(n \\cdot k)$), beating $O(n \\log n)$ algorithms in raw CPU cycles.'
            },
            'reversed': {
                title: 'Reversed Distribution (Worst-Case Benchmark)',
                text: 'Descending arrays force maximum comparisons and inversions ($n(n-1)/2$). HeapSort and MergeSort shine here with guaranteed $O(n \\log n)$ ceilings, whereas quadratic algorithms suffer catastrophic slowdowns.'
            },
            'few-unique': {
                title: 'Few Unique / Heavy Duplicates Distribution',
                text: 'High duplicate density triggers redundant swaps in standard QuickSort. 3-Way Partitioning and HeapSort maintain logarithmic stability regardless of duplicate volume.'
            },
            'random': {
                title: 'Random Uniform Distribution (General Case)',
                text: 'QuickSort and HeapSort easily outperform quadratic algorithms by several orders of magnitude on uniform random arrays.'
            }
        };

        const distInfo = insights[distribution] || insights['random'];
        return {
            ...distInfo,
            winnerNote: winnerAlgo ? `🏆 **${winnerAlgo}** achieved the fastest runtime on this dataset distribution.` : ''
        };
    }
}
