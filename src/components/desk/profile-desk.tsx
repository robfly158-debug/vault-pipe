import { useEffect, useMemo, useState } from "react";
import { BAR_STATS } from "@/lib/vault/codes";
import { formatCode, parseCode } from "@/lib/vault/codes";
import {
  GAMES,
  TYPE_NAMES,
  badassRank,
  badassTokens,
  goldenKeys,
  profilePlainSize,
  PS_PROFILE_LIMIT,
  rewardPoints,
  settingName,
  stashBytes,
  withBadassRank,
  withCustomizations,
  withGoldenKeys,
  withRewardPoints,
  withStash,
  upsert,
  type Game,
  type ProfileEntry,
} from "@/lib/vault/profile";
import { rewardDisplay, rewardPointsFromDisplay } from "@/lib/vault/rewards";
import { fromHex, toHex } from "@/lib/vault/edit";
import { Btn, Check, Row, Select, Stepper, TabBar, TextInput } from "./ui";

const OWNERS = ["None", "Online service", "Game"];
const ADS = ["Don't advertise", "Online service", "QOS", "Online service and QOS"];

function prefix(game: Game): string {
  if (game === "BL2") return "BL2";
  if (game === "TPS") return "BLOZ";
  return "BL";
}

function CodeRow({
  label,
  bytes,
  game,
  onChange,
}: {
  label: string;
  bytes: Uint8Array;
  game: Game;
  onChange: (next: Uint8Array) => void;
}) {
  const serial = formatCode(bytes, prefix(game));
  const [text, setText] = useState(serial);
  const [error, setError] = useState("");
  useEffect(() => {
    setText(serial);
    setError("");
  }, [serial]);
  return (
    <Row label={label}>
      <input
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError("");
        }}
        onBlur={() => {
          const parsed = parseCode(text);
          if (!parsed) {
            setError("That code could not be read.");
            return;
          }
          onChange(parsed);
        }}
        className="min-h-11 w-full border border-line bg-field px-2 font-mono text-xs text-ink"
      />
      {error ? <p className="mt-1 text-xs text-copper-soft">{error}</p> : null}
    </Row>
  );
}

function entryText(entry: ProfileEntry): string {
  if (entry.value instanceof Uint8Array) return toHex(entry.value);
  return String(entry.value);
}

export function ProfileDesk({
  game,
  entries,
  compression,
  onGame,
  onCompression,
  onEntries,
}: {
  game: Game;
  entries: ProfileEntry[];
  compression: "zlib" | "lzo";
  onGame: (game: Game) => void;
  onCompression: (compression: "zlib" | "lzo") => void;
  onEntries: (entries: ProfileEntry[]) => void;
}) {
  const [tab, setTab] = useState("main");
  const [advanced, setAdvanced] = useState(false);
  const [query, setQuery] = useState("");
  const points = rewardPoints(entries) ?? Array.from({ length: 14 }, () => 0);
  const keysLabel = game === "AoDK" ? "Skeleton Keys" : "Golden Keys";

  function setStat(index: number, display: number) {
    const next = [...points];
    while (next.length < 14) next.push(0);
    const magnitude = Math.abs(display);
    next[index] = Math.max(0, Math.min(2147483647, rewardPointsFromDisplay(magnitude)));
    onEntries(withRewardPoints(entries, next));
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        if (!needle) return true;
        const name = settingName(game, entry.id, entry.type).toLowerCase();
        return name.includes(needle) || String(entry.id).includes(needle);
      });
  }, [entries, game, query]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TabBar
        tabs={[
          { id: "main", label: "Main" },
          { id: "raw", label: "Raw" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
        {tab === "main" ? (
          <div className="mx-auto flex max-w-3xl flex-col gap-2">
            <Row label="Profile layout">
              <div className="flex flex-col gap-1">
                <Select value={compression} onChange={(value) => onCompression(value as "zlib" | "lzo")}>
                  <option value="lzo">PC / Xbox 360</option>
                  <option value="zlib">PlayStation 4 / Vita</option>
                </Select>
                <p className="text-xs text-dim">
                  {compression === "zlib"
                    ? `Uncompressed size ${profilePlainSize(entries)} / ${PS_PROFILE_LIMIT}. PlayStation 4 and Vita use zlib and reject a larger profile.`
                    : "PC and Xbox 360 profiles use LZO. Switch this to zlib before downloading for PlayStation 4 or Vita."}
                </p>
              </div>
            </Row>
            <Row label="Customizations">
              <div className="grid grid-cols-2 gap-2">
                <Btn onClick={() => onEntries(withCustomizations(entries, true))}>Unlock all</Btn>
                <Btn onClick={() => onEntries(withCustomizations(entries, false))}>Lock all</Btn>
              </div>
            </Row>
            <Row label={keysLabel}>
              <Stepper
                value={goldenKeys(entries) ?? 0}
                min={0}
                max={999999}
                onChange={(value) => onEntries(withGoldenKeys(entries, value))}
              />
            </Row>
            {[0, 1, 2, 3].map((slot) => (
              <CodeRow
                key={slot}
                label={`Stash ${slot + 1}`}
                bytes={stashBytes(entries, slot)}
                game={game}
                onChange={(bytes) => onEntries(withStash(entries, slot, bytes))}
              />
            ))}
            <Row label="Badass Rank">
              <Stepper
                value={badassRank(entries) ?? 0}
                min={0}
                max={429496729}
                onChange={(value) => onEntries(withBadassRank(entries, value))}
              />
            </Row>
            <Row label="Badass Tokens">
              <Stepper
                value={badassTokens(entries) ?? 0}
                min={0}
                onChange={(value) => onEntries(upsert(entries, 138, 1, Math.trunc(value)))}
              />
            </Row>
            {BAR_STATS.map((label, index) => {
              const display = rewardDisplay(points[index] ?? 0);
              const shown = index === 2 ? -display : display;
              return (
                <Row key={label} label={label}>
                  <Stepper
                    value={shown}
                    digits={1}
                    step={Math.abs(shown) >= 20 ? 1 : 0.1}
                    min={index === 2 ? -99999 : 0}
                    max={index === 2 ? 0 : 99999}
                    onChange={(value) => setStat(index, value)}
                  />
                </Row>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto flex max-w-4xl flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-48 flex-1">
                <TextInput value={query} onChange={setQuery} placeholder="Filter settings" />
              </div>
              <Check checked={advanced} onChange={setAdvanced} label="Advanced edits" />
              <Btn
                disabled={!advanced}
                onClick={() => onEntries([...entries, { owner: 2, id: 200, type: 1, value: 0, ad: 0 }])}
              >
                New
              </Btn>
            </div>
            {filtered.map(({ entry, index }) => (
              <article key={`${entry.id}-${entry.type}-${index}`} className="border border-line-dim bg-panel p-3">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{settingName(game, entry.id, entry.type)}</p>
                    <p className="text-xs text-dim">
                      ID {entry.id} · {TYPE_NAMES[entry.type] ?? "Unknown"}
                    </p>
                  </div>
                  <Btn
                    disabled={!advanced}
                    onClick={() => onEntries(entries.filter((_, entryIndex) => entryIndex !== index))}
                  >
                    Delete
                  </Btn>
                </div>
                <EntryValue
                  entry={entry}
                  onChange={(value) =>
                    onEntries(entries.map((row, rowIndex) => (rowIndex === index ? { ...row, value } : row)))
                  }
                />
                {advanced ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Row label="ID">
                      <Stepper
                        value={entry.id}
                        min={0}
                        max={9999}
                        onChange={(id) =>
                          onEntries(entries.map((row, rowIndex) => (rowIndex === index ? { ...row, id } : row)))
                        }
                      />
                    </Row>
                    <Row label="Type">
                      <Select
                        value={String(entry.type)}
                        onChange={(value) =>
                          onEntries(
                            entries.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, type: Number(value), value: 0 } : row,
                            ),
                          )
                        }
                      >
                        {TYPE_NAMES.map((name, type) => (
                          <option key={name} value={type}>
                            {name}
                          </option>
                        ))}
                      </Select>
                    </Row>
                    <Row label="Owner">
                      <Select
                        value={String(entry.owner)}
                        onChange={(value) =>
                          onEntries(
                            entries.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, owner: Number(value) } : row,
                            ),
                          )
                        }
                      >
                        {OWNERS.map((name, owner) => (
                          <option key={name} value={owner}>
                            {name}
                          </option>
                        ))}
                      </Select>
                    </Row>
                    <Row label="Advertisement">
                      <Select
                        value={String(entry.ad)}
                        onChange={(value) =>
                          onEntries(
                            entries.map((row, rowIndex) => (rowIndex === index ? { ...row, ad: Number(value) } : row)),
                          )
                        }
                      >
                        {ADS.map((name, ad) => (
                          <option key={name} value={ad}>
                            {name}
                          </option>
                        ))}
                      </Select>
                    </Row>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-line-dim px-3 py-2">
        <span className="text-sm text-muted">Game</span>
        <div className="w-36">
          <Select value={game} onChange={(value) => onGame(value as Game)}>
            {GAMES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}

function EntryValue({ entry, onChange }: { entry: ProfileEntry; onChange: (value: ProfileEntry["value"]) => void }) {
  if (entry.type === 4) {
    return <TextInput value={String(entry.value)} onChange={onChange} />;
  }
  if (entry.type === 6) {
    const bytes = entry.value instanceof Uint8Array ? entry.value : new Uint8Array();
    return (
      <textarea
        defaultValue={toHex(bytes)}
        key={entryText(entry)}
        onBlur={(event) => {
          const parsed = fromHex(event.target.value);
          if (parsed) onChange(parsed);
        }}
        rows={3}
        className="w-full border border-line bg-field p-2 font-mono text-xs text-ink"
      />
    );
  }
  if (entry.type === 0) return <p className="text-sm text-muted">Empty</p>;
  if (entry.type === 2 || entry.type === 7) {
    return <TextInput mono value={String(entry.value)} onChange={onChange} />;
  }
  return (
    <Stepper
      value={Number(entry.value) || 0}
      digits={entry.type === 3 || entry.type === 5 ? 4 : 0}
      step={entry.type === 3 || entry.type === 5 ? 0.1 : 1}
      onChange={onChange}
    />
  );
}
