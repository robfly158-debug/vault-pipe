const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const XOR_KEY = 0x9a3652d9;
const COUNT = 14;

function u32(n: number): number {
  return n >>> 0;
}

export function decodeRewards(encoded: string): number[] {
  const points: number[] = [];
  let working = 0;
  let offset = 0;
  for (const char of encoded) {
    const idx = ALPHABET.indexOf(char);
    if (idx < 0) continue;
    working = u32(working | (idx << offset));
    offset += 5;
    if (offset >= 32) {
      points.push(u32(working ^ XOR_KEY) | 0);
      offset -= 32;
      working = u32(idx >>> (5 - offset));
    }
  }
  while (points.length < COUNT) points.push(0);
  return points.slice(0, COUNT);
}

export function encodeRewards(pointValues: number[]): string {
  let encoded = "";
  let offset = 0;
  let overflow = 0;
  for (const point of pointValues) {
    const working = u32(Math.max(0, point | 0) ^ XOR_KEY);
    if (offset !== 0) {
      const idx = u32(overflow | (working << (5 - offset))) & 0b11111;
      encoded += ALPHABET[idx]!;
    }
    while (offset <= 32 - 5) {
      encoded += ALPHABET[(working >>> offset) & 0b11111]!;
      offset += 5;
    }
    if (offset === 32) {
      offset = 0;
      overflow = 0;
    } else {
      overflow = working >>> offset;
      offset -= 32 - 5;
    }
  }
  if (offset !== 0) encoded += ALPHABET[overflow & 0b11111]!;
  return encoded;
}

export function rewardDisplay(points: number): number {
  return Math.pow(Math.max(0, points), 0.75);
}

export function rewardPointsFromDisplay(display: number): number {
  if (!Number.isFinite(display) || display <= 0) return 0;
  return Math.round(Math.pow(display, 1 / 0.75));
}
