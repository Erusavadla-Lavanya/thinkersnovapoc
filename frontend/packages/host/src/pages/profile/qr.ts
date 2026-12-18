/**
 * Minimal QR encoder for the employee badge: version 2, error level L, byte mode, mask 0.
 * Fixed on purpose (no library needed): an employee code fits easily in its 32 characters.
 */
const SIZE = 25;
const DATA_WORDS = 34;
const EC_WORDS = 10;

/** Reed-Solomon remainder over GF(256), polynomial 0x11d. */
function errorCorrection(data: number[]): number[] {
  const multiply = (a: number, b: number) => {
    let result = 0;
    for (let i = 7; i >= 0; i--) result = ((result << 1) ^ ((result >> 7) * 0x11d)) ^ (((b >> i) & 1) * a);
    return result;
  };
  let generator = [1];
  for (let i = 0, root = 1; i < EC_WORDS; i++, root = multiply(root, 2)) {
    const next = [...generator, 0];
    generator.forEach((value, index) => (next[index + 1] ^= multiply(value, root)));
    generator = next;
  }
  const work = [...data, ...Array(EC_WORDS).fill(0)];
  data.forEach((_, i) => {
    const factor = work[i];
    generator.forEach((value, j) => (work[i + j] ^= multiply(value, factor)));
  });
  return work.slice(data.length);
}

function toBits(bytes: Uint8Array): number[] {
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0');
  bytes.forEach((b) => (bits += b.toString(2).padStart(8, '0')));
  bits += '0000';
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const words = (bits.match(/.{8}/g) || []).map((w) => parseInt(w, 2));
  for (let pad = 0xec; words.length < DATA_WORDS; pad ^= 0xec ^ 0x11) words.push(pad);
  return [...words, ...errorCorrection(words)].flatMap((w) => [...w.toString(2).padStart(8, '0')].map(Number));
}

/** Dark modules as a 25x25 grid, or null when the text does not fit. */
export function qrMatrix(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length === 0 || bytes.length > 32) return null;

  const grid: (boolean | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const square = (row: number, col: number, reach: number, dark: (distance: number) => boolean) => {
    for (let r = -reach; r <= reach; r++)
      for (let c = -reach; c <= reach; c++)
        if (grid[row + r]?.[col + c] !== undefined) grid[row + r][col + c] = dark(Math.max(Math.abs(r), Math.abs(c)));
  };
  for (const [row, col] of [[3, 3], [3, SIZE - 4], [SIZE - 4, 3]]) square(row, col, 4, (d) => d !== 2 && d !== 4);
  square(18, 18, 2, (d) => d !== 1);
  for (let i = 8; i < SIZE - 8; i++) grid[6][i] = grid[i][6] = i % 2 === 0;

  // Format information for level L, mask 0 (a constant from the QR standard), written twice.
  const format = 0b111011111000100;
  for (let i = 0; i < 15; i++) {
    const dark = ((format >> i) & 1) === 1;
    grid[i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i][8] = dark;
    grid[8][i < 8 ? SIZE - 1 - i : i === 8 ? 7 : 14 - i] = dark;
  }
  grid[SIZE - 8][8] = true;

  const bits = toBits(bytes);
  let index = 0;
  let up = true;
  for (let right = SIZE - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5; // skip the timing column
    for (let step = 0; step < SIZE; step++) {
      const row = up ? SIZE - 1 - step : step;
      for (const col of [right, right - 1]) {
        if (grid[row][col] === null) grid[row][col] = ((bits[index++] || 0) === 1) !== ((row + col) % 2 === 0);
      }
    }
  }
  return grid as boolean[][];
}
