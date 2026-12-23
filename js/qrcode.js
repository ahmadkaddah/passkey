/* =========================================================
   passkey — Zero-Dependency Offline QR Code SVG Generator
   Spec-compliant Byte Mode, Error Correction Level M, Versions 1-10
   ========================================================= */

window.PasskeyQR = (function () {
    // GF(256) log/exp tables with primitive polynomial 0x11D
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    (function initGF() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            EXP[i] = x;
            LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(degree) {
        let poly = [1];
        for (let i = 0; i < degree; i++) {
            const next = new Array(poly.length + 1).fill(0);
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], EXP[i]);
            }
            poly = next;
        }
        return poly;
    }

    function rsComputeECC(data, ecCount) {
        const gen = rsGeneratorPoly(ecCount);
        const rem = new Uint8Array(ecCount);
        for (let i = 0; i < data.length; i++) {
            const factor = data[i] ^ rem[0];
            rem.copyWithin(0, 1);
            rem[ecCount - 1] = 0;
            for (let j = 0; j < ecCount; j++) {
                rem[j] ^= gfMul(gen[j + 1], factor);
            }
        }
        return rem;
    }

    // Version table for ECC Level M: [totalCodewords, ecPerBlock, blocksGroup1, dataPerBlock1, blocksGroup2, dataPerBlock2, alignmentPositions]
    const VERSIONS_M = [
        null,
        [26, 10, 1, 16, 0, 0, []],
        [44, 16, 1, 28, 0, 0, [6, 18]],
        [70, 26, 1, 44, 0, 0, [6, 22]],
        [100, 18, 2, 32, 0, 0, [6, 26]],
        [134, 24, 2, 43, 0, 0, [6, 30]],
        [172, 16, 4, 27, 0, 0, [6, 34]],
        [196, 18, 4, 31, 0, 0, [6, 22, 38]],
        [242, 22, 2, 38, 2, 39, [6, 24, 42]],
        [292, 22, 3, 36, 2, 37, [6, 26, 46]],
        [346, 26, 4, 43, 1, 44, [6, 28, 50]]
    ];

    function chooseVersion(byteLen) {
        for (let v = 1; v < VERSIONS_M.length; v++) {
            const info = VERSIONS_M[v];
            const dataCap = info[2] * info[3] + info[4] * info[5];
            const headerBits = 4 + (v <= 9 ? 8 : 16);
            if (Math.ceil((headerBits + byteLen * 8) / 8) <= dataCap) {
                return v;
            }
        }
        return null;
    }

    function buildCodewords(bytes, version) {
        const info = VERSIONS_M[version];
        const [totalCW, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = info;
        const totalDataCW = g1Blocks * g1Data + g2Blocks * g2Data;

        const bits = [];
        function pushBits(val, count) {
            for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
        }

        // Byte mode indicator (0100)
        pushBits(0b0100, 4);
        pushBits(bytes.length, version <= 9 ? 8 : 16);
        for (const b of bytes) pushBits(b, 8);

        // Terminator & byte alignment
        const maxBits = totalDataCW * 8;
        const term = Math.min(4, maxBits - bits.length);
        pushBits(0, term);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataCW = [];
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
            dataCW.push(b);
        }

        const pads = [0xec, 0x11];
        let pIdx = 0;
        while (dataCW.length < totalDataCW) {
            dataCW.push(pads[pIdx++ & 1]);
        }

        // Split into blocks & compute ECC
        const dataBlocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let i = 0; i < g1Blocks; i++) {
            const blk = dataCW.slice(offset, offset + g1Data);
            offset += g1Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsComputeECC(blk, ecPerBlock));
        }
        for (let i = 0; i < g2Blocks; i++) {
            const blk = dataCW.slice(offset, offset + g2Data);
            offset += g2Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsComputeECC(blk, ecPerBlock));
        }

        // Interleave
        const result = [];
        const maxDataLen = Math.max(g1Data, g2Data);
        for (let i = 0; i < maxDataLen; i++) {
            for (const blk of dataBlocks) {
                if (i < blk.length) result.push(blk[i]);
            }
        }
        for (let i = 0; i < ecPerBlock; i++) {
            for (const ec of ecBlocks) {
                result.push(ec[i]);
            }
        }
        return result.slice(0, totalCW);
    }

    function createMatrix(version, codewords) {
        const size = version * 4 + 17;
        const modules = Array.from({ length: size }, () => new Uint8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

        function setFunc(r, c, val) {
            if (r >= 0 && r < size && c >= 0 && c < size) {
                modules[r][c] = val ? 1 : 0;
                isFunc[r][c] = 1;
            }
        }

        // Finder patterns + separators
        function drawFinder(top, left) {
            for (let r = -1; r <= 7; r++) {
                for (let c = -1; c <= 7; c++) {
                    const rr = top + r, cc = left + c;
                    if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
                    const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
                    const border = r === 0 || r === 6 || c === 0 || c === 6;
                    const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                    setFunc(rr, cc, inOuter && (border || center));
                }
            }
        }
        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Alignment patterns
        const align = VERSIONS_M[version][6];
        for (const r of align) {
            for (const c of align) {
                if (isFunc[r][c]) continue;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                        setFunc(r + dr, c + dc, dark);
                    }
                }
            }
        }

        // Timing patterns
        for (let i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Dark module & reserve format info
        setFunc(size - 8, 8, 1);
        for (let i = 0; i < 9; i++) {
            if (i !== 6) {
                setFunc(8, i, 0);
                setFunc(i, 8, 0);
            }
        }
        for (let i = size - 8; i < size; i++) {
            setFunc(8, i, 0);
            setFunc(i, 8, 0);
        }

        // Version info for >= 7
        if (version >= 7) {
            let rem = version;
            for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
            const vBits = (version << 12) | rem;
            for (let i = 0; i < 18; i++) {
                const bit = (vBits >> i) & 1;
                const a = size - 11 + (i % 3);
                const b = Math.floor(i / 3);
                setFunc(a, b, bit);
                setFunc(b, a, bit);
            }
        }

        // Place data bits in zigzag
        let bitIdx = 0;
        const totalBits = codewords.length * 8;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let vert = 0; vert < size; vert++) {
                const upward = ((right + 1) & 2) === 0;
                const r = upward ? size - 1 - vert : vert;
                for (let j = 0; j < 2; j++) {
                    const c = right - j;
                    if (!isFunc[r][c]) {
                        let bit = 0;
                        if (bitIdx < totalBits) {
                            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
                            bitIdx++;
                        }
                        // Mask pattern 0: (r + c) % 2 === 0
                        if ((r + c) % 2 === 0) bit ^= 1;
                        modules[r][c] = bit;
                    }
                }
            }
        }

        // Format info for ECC Level M (00) + Mask 0 (000) -> data = 0b00000
        const formatData = 0b00000;
        let rem = formatData;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
        const formatBits = ((formatData << 10) | rem) ^ 0x5412;

        for (let i = 0; i <= 5; i++) modules[8][i] = (formatBits >> (14 - i)) & 1;
        modules[8][7] = (formatBits >> 8) & 1;
        modules[8][8] = (formatBits >> 7) & 1;
        modules[7][8] = (formatBits >> 6) & 1;
        for (let i = 0; i <= 5; i++) modules[5 - i][8] = (formatBits >> (5 - i)) & 1;

        for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = (formatBits >> i) & 1;
        for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = (formatBits >> (14 - i)) & 1;

        return modules;
    }

    /**
     * Generate a crisp, scannable SVG string for any UTF-8 text (up to ~180 bytes).
     */
    function generateSVG(text, pixelSize = 220) {
        const bytes = Array.from(new TextEncoder().encode(text));
        const version = chooseVersion(bytes.length);
        if (!version) {
            return null;
        }
        const codewords = buildCodewords(bytes, version);
        const matrix = createMatrix(version, codewords);
        const size = matrix.length;
        const quiet = 4;
        const total = size + quiet * 2;

        let path = '';
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (matrix[r][c]) {
                    path += `M${c + quiet},${r + quiet}h1v1h-1z`;
                }
            }
        }

        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges">
  <rect width="${total}" height="${total}" fill="#ffffff" rx="2"/>
  <path d="${path}" fill="#0f172a"/>
</svg>`;
    }

    return { generateSVG };
})();
