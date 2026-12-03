import { concat } from "./bytes";

export type Wire = 0 | 1 | 2 | 5;

export type PBField = {
  id: number;
  wire: Wire;
  data: Uint8Array;
};

function readVarint(buf: Uint8Array, offset: number): { value: bigint; next: number } {
  let value = 0n;
  let shift = 0n;
  let i = offset;
  for (;;) {
    if (i >= buf.length) throw new Error("truncated varint");
    const byte = buf[i]!;
    i++;
    value |= BigInt(byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) break;
    shift += 7n;
    if (shift > 70n) throw new Error("varint too long");
  }
  return { value, next: i };
}

export function writeVarint(value: bigint): Uint8Array {
  let v = value;
  if (v < 0n) v += 1n << 64n;
  const out: number[] = [];
  for (;;) {
    let byte = Number(v & 0x7fn);
    v >>= 7n;
    if (v !== 0n) byte |= 0x80;
    out.push(byte);
    if (v === 0n) break;
  }
  return Uint8Array.from(out);
}

function i32ToVarint(n: number): Uint8Array {
  const i = n | 0;
  const v = i < 0 ? BigInt(i) + (1n << 64n) : BigInt(i >>> 0);
  return writeVarint(v);
}

export function varintToI32(v: bigint): number {
  const n = Number(v & 0xffffffffn);
  return n > 0x7fffffff ? n - 0x100000000 : n;
}

export function decodeMessage(buf: Uint8Array): PBField[] {
  const fields: PBField[] = [];
  let i = 0;
  while (i < buf.length) {
    const key = readVarint(buf, i);
    i = key.next;
    const id = Number(key.value >> 3n);
    const wire = Number(key.value & 7n) as Wire;
    if (wire === 0) {
      const start = i;
      const v = readVarint(buf, i);
      i = v.next;
      fields.push({ id, wire, data: buf.slice(start, i) });
    } else if (wire === 1) {
      if (i + 8 > buf.length) throw new Error("truncated 64-bit field");
      fields.push({ id, wire, data: buf.slice(i, i + 8) });
      i += 8;
    } else if (wire === 2) {
      const len = readVarint(buf, i);
      i = len.next;
      const n = Number(len.value);
      if (n < 0 || i + n > buf.length) throw new Error("truncated length-delimited field");
      fields.push({ id, wire, data: buf.slice(i, i + n) });
      i += n;
    } else if (wire === 5) {
      if (i + 4 > buf.length) throw new Error("truncated 32-bit field");
      fields.push({ id, wire, data: buf.slice(i, i + 4) });
      i += 4;
    } else {
      throw new Error(`unsupported wire type ${wire}`);
    }
  }
  return fields;
}

export function encodeMessage(fields: PBField[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const field of fields) {
    parts.push(writeVarint(BigInt((field.id << 3) | field.wire)));
    if (field.wire === 2) parts.push(writeVarint(BigInt(field.data.length)));
    parts.push(field.data);
  }
  return concat(parts);
}

export function replaceFields(msg: PBField[], id: number, next: PBField[]): PBField[] {
  const out: PBField[] = [];
  let inserted = false;
  for (const field of msg) {
    if (field.id !== id) {
      out.push(field);
      continue;
    }
    if (!inserted) {
      out.push(...next);
      inserted = true;
    }
  }
  if (!inserted) out.push(...next);
  return out;
}

export function fieldI32(id: number, n: number): PBField {
  return { id, wire: 0, data: i32ToVarint(n) };
}

export function fieldBool(id: number, value: boolean): PBField {
  return fieldI32(id, value ? 1 : 0);
}

export function fieldBytes(id: number, data: Uint8Array): PBField {
  return { id, wire: 2, data };
}

export function fieldString(id: number, text: string): PBField {
  return fieldBytes(id, new TextEncoder().encode(text));
}

export function fieldF32(id: number, value: number): PBField {
  const data = new Uint8Array(4);
  new DataView(data.buffer).setFloat32(0, value, true);
  return { id, wire: 5, data };
}

export function fieldFixed32(id: number, value: number): PBField {
  const data = new Uint8Array(4);
  new DataView(data.buffer).setUint32(0, value >>> 0, true);
  return { id, wire: 5, data };
}

export function fieldMessage(id: number, msg: PBField[]): PBField {
  return fieldBytes(id, encodeMessage(msg));
}

export function readI32Field(data: Uint8Array): number {
  return varintToI32(readVarint(data, 0).value);
}

export function readPackedI32(data: Uint8Array): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < data.length) {
    const v = readVarint(data, i);
    i = v.next;
    out.push(varintToI32(v.value));
  }
  return out;
}

export function fieldPackedI32(id: number, values: number[]): PBField {
  return fieldBytes(id, concat(values.map((n) => i32ToVarint(n))));
}

export function first(msg: PBField[], id: number): PBField | undefined {
  return msg.find((f) => f.id === id);
}

export function all(msg: PBField[], id: number): PBField[] {
  return msg.filter((f) => f.id === id);
}

export function getI32(msg: PBField[], id: number, fallback = 0): number {
  const field = first(msg, id);
  if (!field || field.wire !== 0) return fallback;
  return readI32Field(field.data);
}

export function getBool(msg: PBField[], id: number, fallback = false): boolean {
  const field = first(msg, id);
  if (!field || field.wire !== 0) return fallback;
  return readI32Field(field.data) !== 0;
}

export function getString(msg: PBField[], id: number, fallback = ""): string {
  const field = first(msg, id);
  if (!field || field.wire !== 2) return fallback;
  return new TextDecoder().decode(field.data);
}

export function getBytes(msg: PBField[], id: number): Uint8Array {
  const field = first(msg, id);
  if (!field || field.wire !== 2) return new Uint8Array();
  return field.data;
}

export function getPacked(msg: PBField[], id: number): number[] {
  const field = first(msg, id);
  if (!field || field.wire !== 2) return [];
  return readPackedI32(field.data);
}

export function getMessage(msg: PBField[], id: number): PBField[] | null {
  const field = first(msg, id);
  if (!field || field.wire !== 2) return null;
  return decodeMessage(field.data);
}

export function getMessages(msg: PBField[], id: number): PBField[][] {
  return all(msg, id)
    .filter((f) => f.wire === 2)
    .map((f) => decodeMessage(f.data));
}

export function getStrings(msg: PBField[], id: number): string[] {
  return all(msg, id)
    .filter((f) => f.wire === 2)
    .map((f) => new TextDecoder().decode(f.data));
}

export function getF32(msg: PBField[], id: number, fallback = 0): number {
  const field = first(msg, id);
  if (!field || field.data.length < 4) return fallback;
  return new DataView(field.data.buffer, field.data.byteOffset, 4).getFloat32(0, true);
}

export function getFixed32(msg: PBField[], id: number, fallback = 0): number {
  const field = first(msg, id);
  if (!field || field.data.length < 4) return fallback;
  return new DataView(field.data.buffer, field.data.byteOffset, 4).getUint32(0, true);
}

export function setI32(msg: PBField[], id: number, n: number): PBField[] {
  return replaceFields(msg, id, [fieldI32(id, n)]);
}

export function setBool(msg: PBField[], id: number, value: boolean): PBField[] {
  return replaceFields(msg, id, [fieldBool(id, value)]);
}

export function setString(msg: PBField[], id: number, text: string): PBField[] {
  return replaceFields(msg, id, [fieldString(id, text)]);
}

export function setBytes(msg: PBField[], id: number, data: Uint8Array): PBField[] {
  return replaceFields(msg, id, [fieldBytes(id, data)]);
}

export function setPacked(msg: PBField[], id: number, values: number[]): PBField[] {
  if (values.length === 0) return replaceFields(msg, id, []);
  return replaceFields(msg, id, [fieldPackedI32(id, values)]);
}

export function setMessage(msg: PBField[], id: number, sub: PBField[] | null): PBField[] {
  if (!sub) return replaceFields(msg, id, []);
  return replaceFields(msg, id, [fieldMessage(id, sub)]);
}

export function setMessages(msg: PBField[], id: number, subs: PBField[][]): PBField[] {
  return replaceFields(
    msg,
    id,
    subs.map((sub) => fieldMessage(id, sub)),
  );
}

export function setStrings(msg: PBField[], id: number, values: string[]): PBField[] {
  return replaceFields(
    msg,
    id,
    values.map((value) => fieldString(id, value)),
  );
}

export function setF32(msg: PBField[], id: number, value: number): PBField[] {
  return replaceFields(msg, id, [fieldF32(id, value)]);
}

export function withMessage(
  msg: PBField[],
  id: number,
  edit: (sub: PBField[]) => PBField[],
): PBField[] {
  return setMessage(msg, id, edit(getMessage(msg, id) ?? []));
}
