import { useState } from "react";
import { SCHEMA, type FieldDef } from "@/lib/vault/schema";
import {
  all,
  fieldBytes,
  fieldFixed32,
  fieldI32,
  getBool,
  getBytes,
  getF32,
  getFixed32,
  getI32,
  getMessage,
  getMessages,
  getPacked,
  getString,
  getStrings,
  replaceFields,
  setBool,
  setBytes,
  setF32,
  setI32,
  setMessage,
  setMessages,
  setPacked,
  setString,
  setStrings,
  type PBField,
} from "@/lib/vault/pb";
import { fromHex, leaf, toHex } from "@/lib/vault/edit";
import { Btn, Row, Stepper, TextInput } from "./ui";

function repeatedNumbers(fields: PBField[], id: number): number[] {
  return all(fields, id)
    .filter((field) => field.wire === 0)
    .map((field) => getI32([field], id, 0));
}

function setRepeatedNumbers(fields: PBField[], id: number, values: number[]): PBField[] {
  return replaceFields(
    fields,
    id,
    values.map((value) => fieldI32(id, value)),
  );
}

function Numbers({
  value,
  onChange,
}: {
  value: number[];
  onChange: (next: number[]) => void;
}) {
  const [text, setText] = useState(value.join(", "));
  return (
    <input
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        const next = text
          .split(/[^0-9-]+/)
          .filter(Boolean)
          .map((part) => Number.parseInt(part, 10))
          .filter((part) => Number.isFinite(part));
        onChange(next);
      }}
      className="min-h-11 w-full border border-line bg-field px-2 font-mono text-xs text-ink"
    />
  );
}

function HexBox({ bytes, onChange }: { bytes: Uint8Array; onChange: (next: Uint8Array) => void }) {
  const [open, setOpen] = useState(bytes.length <= 64);
  const [text, setText] = useState(toHex(bytes));
  const [error, setError] = useState("");
  if (!open) {
    return (
      <Btn onClick={() => setOpen(true)}>
        {`Edit ${bytes.length} bytes`}
      </Btn>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          const parsed = fromHex(text);
          if (!parsed) {
            setError("Hex needs an even number of digits.");
            return;
          }
          setError("");
          onChange(parsed);
        }}
        rows={Math.min(6, Math.max(2, Math.ceil(text.length / 48)))}
        className="w-full border border-line bg-field p-2 font-mono text-xs text-ink"
      />
      {error ? <p className="text-xs text-copper-soft">{error}</p> : null}
    </div>
  );
}

function NestedList({
  typeName,
  items,
  onChange,
}: {
  typeName: string;
  items: PBField[][];
  onChange: (next: PBField[][]) => void;
}) {
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState<number | null>(null);
  const shown = items.slice(0, limit);
  return (
    <div className="flex flex-col gap-2 border border-line-dim p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tracking-wide text-muted uppercase">
          {items.length} {typeName}
        </p>
        <Btn
          onClick={() => {
            onChange([...items, []]);
            setOpen(items.length);
          }}
        >
          Add
        </Btn>
      </div>
      {shown.map((item, index) => {
        const title =
          getString(item, 1) ||
          getString(item, 2) ||
          (getBytes(item, 1).length ? "Serial" : `${typeName} ${index + 1}`);
        return (
          <div key={`${typeName}-${index}`} className="border border-line-dim">
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between px-2 text-left text-sm"
              onClick={() => setOpen(open === index ? null : index)}
            >
              <span className="truncate">{leaf(title) || title}</span>
              <span className="text-xs text-dim">{open === index ? "Hide" : "Edit"}</span>
            </button>
            {open === index ? (
              <div className="flex flex-col gap-2 border-t border-line-dim p-2">
                <FieldsEditor
                  typeName={typeName}
                  fields={item}
                  onChange={(next) => onChange(items.map((row, rowIndex) => (rowIndex === index ? next : row)))}
                />
                <Btn onClick={() => onChange(items.filter((_, rowIndex) => rowIndex !== index))}>Delete</Btn>
              </div>
            ) : null}
          </div>
        );
      })}
      {items.length > limit ? (
        <Btn onClick={() => setLimit((count) => count + 40)}>{`Show more (${items.length - limit} left)`}</Btn>
      ) : null}
    </div>
  );
}

function FieldControl({ def, fields, onChange }: { def: FieldDef; fields: PBField[]; onChange: (next: PBField[]) => void }) {
  const { id, kind } = def;
  if (kind === "i32") {
    return <Stepper value={getI32(fields, id, 0)} onChange={(value) => onChange(setI32(fields, id, value))} />;
  }
  if (kind === "bool") {
    const checked = getBool(fields, id, false);
    return (
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(setBool(fields, id, event.target.checked))}
          className="size-5 accent-copper"
        />
        {checked ? "Yes" : "No"}
      </label>
    );
  }
  if (kind === "str") {
    return <TextInput value={getString(fields, id)} onChange={(value) => onChange(setString(fields, id, value))} />;
  }
  if (kind === "fixed32") {
    return (
      <Stepper
        value={getFixed32(fields, id, 0)}
        min={0}
        max={4294967295}
        onChange={(value) => onChange(replaceFields(fields, id, [fieldFixed32(id, value >>> 0)]))}
      />
    );
  }
  if (kind === "bytes") return <HexBox bytes={getBytes(fields, id)} onChange={(bytes) => onChange(setBytes(fields, id, bytes))} />;
  if (kind === "packed") return <Numbers value={getPacked(fields, id)} onChange={(values) => onChange(setPacked(fields, id, values))} />;
  if (kind === "repI32") {
    return <Numbers value={repeatedNumbers(fields, id)} onChange={(values) => onChange(setRepeatedNumbers(fields, id, values))} />;
  }
  if (kind === "repStr") {
    return (
      <textarea
        value={getStrings(fields, id).join("\n")}
        onChange={(event) => onChange(setStrings(fields, id, event.target.value.split("\n")))}
        rows={4}
        className="w-full border border-line bg-field p-2 font-mono text-xs text-ink"
      />
    );
  }
  if (kind === "msg:float") {
    return (
      <Stepper
        value={getF32(fields, id, 0)}
        digits={2}
        step={1}
        onChange={(value) => onChange(setF32(fields, id, value))}
      />
    );
  }
  if (kind.startsWith("msg:")) {
    const typeName = kind.slice(4);
    if (!SCHEMA[typeName]) {
      return <HexBox bytes={getBytes(fields, id)} onChange={(bytes) => onChange(setBytes(fields, id, bytes))} />;
    }
    return (
      <div className="border border-line-dim p-2">
        <FieldsEditor
          typeName={typeName}
          fields={getMessage(fields, id) ?? []}
          onChange={(next) => onChange(setMessage(fields, id, next))}
        />
      </div>
    );
  }
  if (kind.startsWith("repMsg:")) {
    const typeName = kind.slice(7);
    if (!SCHEMA[typeName]) {
      const blobs = all(fields, id).filter((field) => field.wire === 2);
      return (
        <div className="flex flex-col gap-2">
          {blobs.map((field, index) => (
            <HexBox
              key={`${id}-${index}`}
              bytes={field.data}
              onChange={(bytes) => {
                const next = blobs.map((row, rowIndex) => (rowIndex === index ? fieldBytes(id, bytes) : row));
                onChange(replaceFields(fields, id, next));
              }}
            />
          ))}
          <Btn onClick={() => onChange(replaceFields(fields, id, [...blobs, fieldBytes(id, new Uint8Array())]))}>Add</Btn>
        </div>
      );
    }
    let items: PBField[][] = [];
    try {
      items = getMessages(fields, id);
    } catch {
      return <HexBox bytes={getBytes(fields, id)} onChange={(bytes) => onChange(setBytes(fields, id, bytes))} />;
    }
    return <NestedList typeName={typeName} items={items} onChange={(next) => onChange(setMessages(fields, id, next))} />;
  }
  return <p className="text-xs text-dim">Unsupported {kind}</p>;
}

export function FieldsEditor({
  typeName,
  fields,
  onChange,
}: {
  typeName: string;
  fields: PBField[];
  onChange: (next: PBField[]) => void;
}) {
  const defs = SCHEMA[typeName] ?? [];
  const known = new Set(defs.map((def) => def.id));
  const extras = [...new Set(fields.map((field) => field.id))].filter((id) => !known.has(id)).sort((a, b) => a - b);
  return (
    <div className="flex flex-col gap-3">
      {defs.map((def) => (
        <Row key={`${typeName}-${def.id}`} label={def.name}>
          <FieldControl def={def} fields={fields} onChange={onChange} />
        </Row>
      ))}
      {extras.map((id) => (
        <Row key={`extra-${id}`} label={`Field ${id}`}>
          <HexBox
            bytes={getBytes(fields, id)}
            onChange={(bytes) => onChange(setBytes(fields, id, bytes))}
          />
        </Row>
      ))}
    </div>
  );
}
