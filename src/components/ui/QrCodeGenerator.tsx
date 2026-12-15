import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import { Button, Card } from './Primitives';

/* ============================================================================
 * DETERMINISTIC ISO/IEC 18004 QR CODE ENCODER (BYTE MODE, EC LEVEL M, V1–V8)
 * ========================================================================== */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

interface VersionSpec {
  version: number;
  byteCapacity: number;
  ecPerBlock: number;
  blocks: Array<[count: number, dataWords: number]>;
  alignCoords: number[];
}

// Level M specifications for Versions 1 to 8 (up to 152 UTF-8 bytes)
const QR_VERSIONS_M: VersionSpec[] = [
  { version: 1, byteCapacity: 14, ecPerBlock: 10, blocks: [[1, 16]], alignCoords: [] },
  { version: 2, byteCapacity: 26, ecPerBlock: 16, blocks: [[1, 28]], alignCoords: [6, 18] },
  { version: 3, byteCapacity: 42, ecPerBlock: 26, blocks: [[1, 44]], alignCoords: [6, 22] },
  { version: 4, byteCapacity: 62, ecPerBlock: 18, blocks: [[2, 32]], alignCoords: [6, 26] },
  { version: 5, byteCapacity: 84, ecPerBlock: 24, blocks: [[2, 43]], alignCoords: [6, 30] },
  { version: 6, byteCapacity: 106, ecPerBlock: 16, blocks: [[4, 27]], alignCoords: [6, 34] },
  { version: 7, byteCapacity: 122, ecPerBlock: 18, blocks: [[4, 31]], alignCoords: [6, 22, 38] },
  {
    version: 8,
    byteCapacity: 152,
    ecPerBlock: 22,
    blocks: [
      [2, 38],
      [2, 39],
    ],
    alignCoords: [6, 24, 42],
  },
];

function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec =
    QR_VERSIONS_M.find((v) => bytes.length <= v.byteCapacity) ||
    QR_VERSIONS_M[QR_VERSIONS_M.length - 1];
  const payloadBytes = bytes.slice(0, spec.byteCapacity);

  const totalDataWords = spec.blocks.reduce(
    (sum, [count, words]) => sum + count * words,
    0
  );

  // Build bit stream: Mode 0100 (4 bits) + Length (8 bits) + Bytes + Terminator + Pad
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };
  pushBits(0b0100, 4);
  pushBits(payloadBytes.length, 8);
  for (const b of payloadBytes) pushBits(b, 8);

  const maxBits = totalDataWords * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminatorLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(totalDataWords);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let byteVal = 0;
    for (let b = 0; b < 8; b++) {
      byteVal = (byteVal << 1) | bits[i + b];
    }
    dataWords[idx++] = byteVal;
  }
  let padToggle = true;
  while (idx < totalDataWords) {
    dataWords[idx++] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }

  // Split into blocks and compute Reed-Solomon EC
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [count, words] of spec.blocks) {
    for (let b = 0; b < count; b++) {
      const slice = dataWords.slice(offset, offset + words);
      offset += words;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
    }
  }

  // Interleave data and EC codewords
  const finalCodewords: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) finalCodewords.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      finalCodewords.push(blk[i]);
    }
  }

  const size = spec.version * 4 + 17;
  const modules: Array<Array<boolean | null>> = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setFunctionModule = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = dark;
      isFunction[r][c] = true;
    }
  };

  const drawFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setFunctionModule(r, c, dist !== 2 && dist !== 4);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const coords = spec.alignCoords;
  for (const ar of coords) {
    for (const ac of coords) {
      if (
        (ar === 6 && ac === 6) ||
        (ar === 6 && ac === size - 7) ||
        (ar === size - 7 && ac === 6)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunctionModule(ar + dr, ac + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    if (!isFunction[6][i]) setFunctionModule(6, i, dark);
    if (!isFunction[i][6]) setFunctionModule(i, 6, dark);
  }

  // Dark module
  setFunctionModule(size - 8, 8, true);

  // Reserve format info strips
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8][i]) setFunctionModule(8, i, false);
    if (!isFunction[i][8]) setFunctionModule(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunction[8][size - 1 - i]) setFunctionModule(8, size - 1 - i, false);
    if (!isFunction[size - 1 - i][8]) setFunctionModule(size - 1 - i, 8, false);
  }

  // Version info for V7+
  if (spec.version >= 7) {
    let rem = spec.version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    const verBits = (spec.version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((verBits >> i) & 1);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunctionModule(a, b, bit);
      setFunctionModule(b, a, bit);
    }
  }

  // Place data bits in zig-zag
  const allDataBits: boolean[] = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) {
      allDataBits.push(Boolean((cw >> b) & 1));
    }
  }

  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (!isFunction[r][c]) {
          modules[r][c] = bitIdx < allDataBits.length ? allDataBits[bitIdx] : false;
          bitIdx++;
        }
      }
    }
  }

  // Evaluate all 8 masks and apply the lowest penalty mask
  const maskFns = [
    (r: number, c: number) => (r + c) % 2 === 0,
    (r: number) => r % 2 === 0,
    (_r: number, c: number) => c % 3 === 0,
    (r: number, c: number) => (r + c) % 3 === 0,
    (r: number, c: number) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  let bestMask = 0;
  let bestPenalty = Infinity;

  for (let m = 0; m < 8; m++) {
    const grid = modules.map((row, r) =>
      row.map((val, c) => (isFunction[r][c] ? Boolean(val) : Boolean(val) !== maskFns[m](r, c)))
    );
    writeFormatBits(grid, size, m);
    const penalty = computeMaskPenalty(grid, size);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = m;
    }
  }

  const finalGrid = modules.map((row, r) =>
    row.map((val, c) =>
      isFunction[r][c] ? Boolean(val) : Boolean(val) !== maskFns[bestMask](r, c)
    )
  );
  writeFormatBits(finalGrid, size, bestMask);
  return finalGrid;
}

function writeFormatBits(grid: boolean[][], size: number, mask: number): void {
  // EC Level M = 00
  const data = (0b00 << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let i = 0; i <= 5; i++) grid[8][i] = Boolean((bits >> i) & 1);
  grid[8][7] = Boolean((bits >> 6) & 1);
  grid[8][8] = Boolean((bits >> 7) & 1);
  grid[7][8] = Boolean((bits >> 8) & 1);
  for (let i = 9; i < 15; i++) grid[14 - i][8] = Boolean((bits >> i) & 1);

  for (let i = 0; i < 8; i++) grid[size - 1 - i][8] = Boolean((bits >> i) & 1);
  for (let i = 8; i < 15; i++) grid[8][size - 15 + i] = Boolean((bits >> i) & 1);
}

function computeMaskPenalty(grid: boolean[][], size: number): number {
  let penalty = 0;
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const b = grid[r][c];
      if (grid[r][c + 1] === b && grid[r + 1][c] === b && grid[r + 1][c + 1] === b) {
        penalty += 3;
      }
    }
  }
  return penalty;
}

export function buildProviderShareUrl(qrSlug: string): string {
  if (typeof window === 'undefined') {
    return `https://hireme.example/#/pro/${qrSlug}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/pro/${qrSlug}`;
}

/* ============================================================================
 * QR DIGITAL PROFILE SHARE CARD COMPONENT
 * ========================================================================== */
interface QrProfileCardProps {
  qrSlug: string;
  displayName: string;
  headline?: string;
  isVerified?: boolean;
  compact?: boolean;
}

export const QrProfileCard: React.FC<QrProfileCardProps> = ({
  qrSlug,
  displayName,
  headline,
  isVerified = false,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = useMemo(() => buildProviderShareUrl(qrSlug), [qrSlug]);
  const matrix = useMemo(() => encodeQrMatrix(shareUrl), [shareUrl]);
  const quiet = 4;
  const viewSize = matrix.length + quiet * 2;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted preview contexts
    }
  };

  const handleDownloadPngCard = () => {
    const canvas = document.createElement('canvas');
    const width = 720;
    const height = 880;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ivory card background & Sand border
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#E4E0D5';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    // Charcoal top header bar
    ctx.fillStyle = '#242521';
    ctx.fillRect(16, 16, width - 32, 112);

    ctx.fillStyle = '#FAF9F6';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('HIREME™', 48, 78);

    ctx.fillStyle = '#D97736';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(isVerified ? 'VERIFIED PROFESSIONAL' : 'DIRECT DIGITAL PROFILE', 48, 108);

    // QR Code white frame
    const qrBoxSize = 420;
    const qrX = (width - qrBoxSize) / 2;
    const qrY = 172;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
    ctx.strokeStyle = '#E4E0D5';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

    const cellSize = (qrBoxSize - 48) / matrix.length;
    ctx.fillStyle = '#242521';
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(
            qrX + 24 + c * cellSize,
            qrY + 24 + r * cellSize,
            Math.ceil(cellSize),
            Math.ceil(cellSize)
          );
        }
      }
    }

    // Name & CTA footer
    ctx.fillStyle = '#242521';
    ctx.textAlign = 'center';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(displayName.slice(0, 32), width / 2, 655);

    if (headline) {
      ctx.fillStyle = '#5C5D56';
      ctx.font = '22px sans-serif';
      ctx.fillText(headline.slice(0, 44), width / 2, 698);
    }

    ctx.fillStyle = '#38765A';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Scan to view portfolio, rates & hire direct', width / 2, 765);

    ctx.fillStyle = '#5C5D56';
    ctx.font = '15px sans-serif';
    ctx.fillText(shareUrl.slice(0, 64), width / 2, 815);

    const link = document.createElement('a');
    link.download = `HIREME_${qrSlug}_QR_Card.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `View my verified HIREME™ profile & book direct: ${shareUrl}`
  )}`;

  return (
    <Card className="bg-white" padding={compact ? 'sm' : 'md'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-terracotta-dark" aria-hidden="true" />
          <span className="font-display text-sm font-bold text-charcoal">
            QR Digital Profile
          </span>
        </div>
        <span className="text-xs font-medium text-charcoal-muted">
          @{qrSlug}
        </span>
      </div>

      <div className="mt-4 flex justify-center rounded-lg border border-sand bg-ivory p-4">
        <svg
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          className={compact ? 'h-40 w-40' : 'h-48 w-48'}
          role="img"
          aria-label={`QR Code linking to ${displayName}'s HIREME profile`}
        >
          <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
          {matrix.map((row, r) =>
            row.map((dark, c) =>
              dark ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + quiet}
                  y={r + quiet}
                  width={1}
                  height={1}
                  fill="#242521"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      <p className="mt-3 truncate rounded-md bg-sand px-3 py-1.5 text-center text-xs text-charcoal-muted">
        {shareUrl}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-forest" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </>
          )}
        </Button>
        <Button variant="secondary" size="sm" onClick={handleDownloadPngCard}>
          <Download className="h-3.5 w-3.5" />
          QR Card
        </Button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white hover:bg-forest-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        >
          <Share2 className="h-3.5 w-3.5" />
          WhatsApp
        </a>
      </div>
    </Card>
  );
};
