import {
  fieldBytes,
  fieldI32,
  first,
  getI32,
  getMessages,
  getPacked,
  replaceFields,
  setI32,
  setMessages,
  setPacked,
  type PBField,
} from "./pb";

/** Extra values the game hides inside unloadable item rows. Altered from Gibbed.SaveExpansion. */
export type Expansion = {
  overpower: number;
  playedThree: number | null;
  lastOpChoice: number;
};

const HACK_SERIAL = Uint8Array.from([
  0x07, 0x00, 0x00, 0x00, 0x00, 0x39, 0x2a, 0xff, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
]);

function hackParts(item: PBField[]): { id: number; value1: number; value2: number } | null {
  const quantity = getI32(item, 2, 0);
  if (quantity >= 0) return null;
  const dummy = (-quantity) | 0;
  return { id: dummy & 0xff, value1: (dummy >>> 8) & 0x7fffff, value2: getI32(item, 4, 0) };
}

function withoutHacks(fields: PBField[]): { fields: PBField[]; hacks: PBField[][] } {
  const items = getMessages(fields, 53);
  const keep: PBField[][] = [];
  const hacks: PBField[][] = [];
  for (const item of items) {
    if (getI32(item, 2, 0) < 0) hacks.push(item);
    else keep.push(item);
  }
  if (hacks.length === 0) return { fields, hacks };
  return { fields: setMessages(fields, 53, keep), hacks };
}

function addHack(fields: PBField[], id: number, value1: number, value2: number): PBField[] {
  const v1 = Math.max(0, Math.min(0x7fffff, value1 | 0));
  const quantity = -(id | (v1 << 8)) | 0;
  const item = [fieldBytes(1, HACK_SERIAL), fieldI32(2, quantity), fieldI32(4, value2 | 0)];
  return setMessages(fields, 53, [...getMessages(fields, 53), item]);
}

export function openSave(fields: PBField[]): { fields: PBField[]; expansion: Expansion } {
  const split = withoutHacks(fields);
  let next = split.fields;
  const currency = getPacked(next, 6);
  let currencyDirty = false;
  let last = getI32(next, 49, 0);
  let completed = getI32(next, 7, 0);
  let playDirty = false;
  let overpower: number | null = null;
  let playedThree: number | null = null;
  let lastOp: number | null = null;

  for (const hack of split.hacks) {
    const part = hackParts(hack);
    if (!part) continue;
    if (part.id === 1) {
      while (currency.length < 2) currency.push(0);
      currency[1] = (currency[1] ?? 0) + part.value1;
      currencyDirty = true;
    } else if (part.id === 2) {
      last += part.value1;
      completed += part.value2 & 0xff;
      playDirty = true;
    } else if (part.id === 3) playedThree = part.value1;
    else if (part.id === 4) overpower = part.value1;
    else if (part.id === 5) lastOp = part.value1;
  }

  if (currencyDirty) next = setPacked(next, 6, currency);
  if (playDirty) {
    next = setI32(next, 49, last);
    next = setI32(next, 7, completed);
  }
  if (overpower === null && first(next, 60)) overpower = getI32(next, 60, 0);
  if (playedThree === null && first(next, 59)) playedThree = getI32(next, 59, 0);
  if (lastOp === null && first(next, 61)) lastOp = getI32(next, 61, 0);
  next = replaceFields(next, 59, []);
  next = replaceFields(next, 60, []);
  next = replaceFields(next, 61, []);

  return {
    fields: next,
    expansion: { overpower: overpower ?? 0, playedThree, lastOpChoice: lastOp ?? 0 },
  };
}

export function closeSave(fields: PBField[], expansion: Expansion): PBField[] {
  let next = withoutHacks(fields).fields;
  next = replaceFields(next, 59, []);
  next = replaceFields(next, 60, []);
  next = replaceFields(next, 61, []);

  const currency = getPacked(next, 6);
  if (currency.length > 1 && (currency[1] ?? 0) > 99) {
    const extra = (currency[1] ?? 0) - 99;
    currency[1] = 99;
    next = setPacked(next, 6, currency);
    next = addHack(next, 1, extra, 0);
  }

  const completed = getI32(next, 7, 0);
  const last = getI32(next, 49, 0);
  if (completed > 1 && last >= 1 && last <= 0x800000) {
    next = setI32(next, 49, 1);
    next = setI32(next, 7, 1);
    next = addHack(next, 2, last - 1, (completed - 1) & 0xff);
  }

  if (expansion.playedThree !== null) next = addHack(next, 3, expansion.playedThree, 0);
  if (expansion.overpower > 0) next = addHack(next, 4, expansion.overpower, 0);
  if (expansion.lastOpChoice > 0) next = addHack(next, 5, expansion.lastOpChoice, 0);
  return next;
}
