const table = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

/** Same CRC-32 the Borderlands 2 save wrapper stores (init 0xFFFFFFFF, final invert). */
export function crc32(data: Uint8Array): number {
  let hash = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    hash = table[(hash ^ data[i]!) & 0xff]! ^ (hash >>> 8);
  }
  return ~hash >>> 0;
}
