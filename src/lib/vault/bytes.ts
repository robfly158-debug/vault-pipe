export function concat(parts: Uint8Array[]): Uint8Array {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function u32(value: number, endian: "LE" | "BE"): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, value >>> 0, endian === "LE");
  return b;
}

export function i32(value: number, endian: "LE" | "BE"): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setInt32(0, value | 0, endian === "LE");
  return b;
}

export function readU32(buf: Uint8Array, offset: number, endian: "LE" | "BE"): number {
  return new DataView(buf.buffer, buf.byteOffset + offset, 4).getUint32(0, endian === "LE");
}

export function readI32(buf: Uint8Array, offset: number, endian: "LE" | "BE"): number {
  return new DataView(buf.buffer, buf.byteOffset + offset, 4).getInt32(0, endian === "LE");
}

export function ascii(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

export async function sha1(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data);
  const hash = await crypto.subtle.digest("SHA-1", copy);
  return new Uint8Array(hash);
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
