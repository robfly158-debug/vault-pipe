/**
 * Gearbox save Huffman codec.
 * Bit order is MSB-first. The tree is written before the payload.
 * A single-symbol input uses a leaf root and a zero-length code, which the
 * decoder already accepts.
 */

type Node = {
  symbol: number;
  frequency: number;
  left: Node | null;
  right: Node | null;
  seq: number;
};

class BitBuf {
  private readonly bits: Uint8Array;
  constructor(bitLength: number) {
    this.bits = new Uint8Array(bitLength);
  }
  get length() {
    return this.bits.length;
  }
  get(i: number): boolean {
    if (i < 0 || i >= this.bits.length) throw new Error("huffman bit range");
    return this.bits[i] === 1;
  }
  set(i: number, value: boolean) {
    if (i < 0 || i >= this.bits.length) throw new Error("huffman encode overflow");
    this.bits[i] = value ? 1 : 0;
  }
}

function bytesToBits(data: Uint8Array): BitBuf {
  const bits = new BitBuf(data.length * 8);
  let o = 0;
  for (let i = 0; i < data.length; i++) {
    const byte = data[i]!;
    for (let j = 7; j >= 0; j--) bits.set(o++, (byte & (1 << j)) !== 0);
  }
  return bits;
}

function bitsToBytes(bits: BitBuf): Uint8Array {
  const bytes = new Uint8Array(1 + Math.floor(bits.length / 8));
  let i = 0;
  let o = 0;
  while (i < bits.length) {
    for (let j = 7; j >= 0 && i < bits.length; j--) {
      if (bits.get(i++)) bytes[o]! |= 1 << j;
    }
    o++;
  }
  return bytes;
}

function order(nodes: Node[]): Node[] {
  return nodes.slice().sort((a, b) => a.frequency - b.frequency || a.seq - b.seq);
}

function traverse(node: Node, symbol: number, data: boolean[]): boolean[] | null {
  if (node.left === null && node.right === null) {
    return symbol === node.symbol ? data : null;
  }
  if (node.left) {
    const left = traverse(node.left, symbol, [...data, false]);
    if (left) return left;
  }
  if (node.right) {
    const right = traverse(node.right, symbol, [...data, true]);
    if (right) return right;
  }
  return null;
}

function encodeNode(bits: BitBuf, node: Node, offset: number): number {
  if (node.left === null && node.right === null) {
    bits.set(offset++, true);
    for (let i = 7; i >= 0; i--) bits.set(offset++, (node.symbol & (1 << i)) !== 0);
    return offset;
  }
  bits.set(offset++, false);
  offset = encodeNode(bits, node.left!, offset);
  return encodeNode(bits, node.right!, offset);
}

export function huffmanEncode(input: Uint8Array): Uint8Array {
  if (input.length === 0) throw new Error("empty huffman input");
  const freq = new Map<number, number>();
  for (const b of input) freq.set(b, (freq.get(b) ?? 0) + 1);

  let seq = 0;
  const nodes: Node[] = [];
  for (const [symbol, frequency] of freq) {
    nodes.push({ symbol, frequency, left: null, right: null, seq: seq++ });
  }

  while (nodes.length > 1) {
    const ordered = order(nodes);
    const first = ordered[0]!;
    const second = ordered[1]!;
    const parent: Node = {
      symbol: 0,
      frequency: first.frequency + second.frequency,
      left: first,
      right: second,
      seq: seq++,
    };
    const i1 = nodes.indexOf(first);
    nodes.splice(i1, 1);
    const i2 = nodes.indexOf(second);
    nodes.splice(i2, 1);
    nodes.push(parent);
  }

  const root = nodes[0];
  if (!root) throw new Error("huffman tree failed");

  const codes = new Map<number, boolean[]>();
  for (const symbol of freq.keys()) {
    const bits = traverse(root, symbol, []);
    if (!bits) throw new Error(`huffman missing code ${symbol}`);
    codes.set(symbol, bits);
  }

  let payloadBits = 0;
  for (const b of input) payloadBits += codes.get(b)!.length;
  const bitLength = 64 + 511 * 10 + payloadBits + 64;
  const bits = new BitBuf(bitLength);
  let offset = encodeNode(bits, root, 0);
  for (const b of input) {
    const code = codes.get(b)!;
    for (let i = 0; i < code.length; i++) bits.set(offset + i, code[i]!);
    offset += code.length;
  }

  const used = new BitBuf(Math.max(8, offset));
  for (let i = 0; i < offset; i++) used.set(i, bits.get(i));
  return bitsToBytes(used);
}

type DNode = { symbol: number; isLeaf: boolean; left: number; right: number };

function decodeByte(data: BitBuf, offset: { v: number }): number {
  let value = 0;
  for (let i = 7; i >= 0; i--) {
    if (data.get(offset.v++)) value |= 1 << i;
  }
  return value;
}

function decodeNode(data: BitBuf, offset: { v: number }, tree: DNode[], index: { v: number }): number {
  const current = index.v++;
  const node: DNode = { symbol: 0, isLeaf: false, left: -1, right: -1 };
  tree[current] = node;
  const isLeaf = data.get(offset.v++);
  if (isLeaf) {
    node.isLeaf = true;
    node.symbol = decodeByte(data, offset);
    node.left = -1;
    node.right = -1;
  } else {
    node.left = decodeNode(data, offset, tree, index);
    node.right = decodeNode(data, offset, tree, index);
    node.isLeaf = false;
  }
  return current;
}

export function huffmanDecode(input: Uint8Array, maxLength: number): Uint8Array {
  if (maxLength < 0) throw new Error("bad huffman length");
  if (maxLength === 0) return new Uint8Array();
  const bits = bytesToBits(input);
  const tree: DNode[] = new Array(511);
  const index = { v: 0 };
  const offset = { v: 0 };
  decodeNode(bits, offset, tree, index);

  const output = new Uint8Array(maxLength);
  for (let o = 0; o < maxLength; o++) {
    let branch = tree[0]!;
    while (!branch.isLeaf) {
      const next = bits.get(offset.v++) ? branch.right : branch.left;
      branch = tree[next]!;
    }
    output[o] = branch.symbol;
  }
  return output;
}
