import { useMemo, useState } from "react";
import gemsRaw from "@/lib/vault/data/gemstone-weapons.json";
import xcierRaw from "@/lib/vault/data/xcier-saves.json";
import { Btn, Select, TabBar, TextInput } from "./ui";

type Era = "lilith" | "dated";
type Kind = "sav" | "zip";
type XcierSave = {
  era: Era;
  platform: string;
  group: string;
  title: string;
  file: string;
  bytes: number;
  path: string;
  kind: Kind;
};
type GemWeapon = { gem: string; type: string; name: string; codes: string[] };

const XCIER = (xcierRaw as [Era, string, string, string, string, number, string, Kind][]).map(
  ([era, platform, group, title, file, bytes, path, kind]) => ({
    era,
    platform,
    group,
    title,
    file,
    bytes,
    path,
    kind,
  }),
) satisfies XcierSave[];

const GEMS = gemsRaw as GemWeapon[];

const PLATFORMS = ["PC", "Xbox360", "PS3", "PS4", "PSVita", "Switch-Shield"] as const;

const PLATFORM_LABEL: Record<string, string> = {
  PC: "PC",
  Xbox360: "Xbox 360",
  PS3: "PlayStation 3",
  PS4: "PlayStation 4",
  PSVita: "Vita",
  "Switch-Shield": "Switch / Shield",
};

const GEMS_ORDER = ["Aquamarine", "Diamond", "Emerald", "Garnet", "Citrine", "Quartz", "Cubic Zirconia", "Rock"];

const GEM_LABEL: Record<string, string> = {
  Aquamarine: "Sapphire",
  Diamond: "Diamond",
  Emerald: "Emerald",
  Garnet: "Garnet",
  Citrine: "Citrine",
  Quartz: "Quartz",
  "Cubic Zirconia": "Cubic Zirconia",
  Rock: "Rock",
};

const TYPES = ["Assault Rifle", "Pistol", "Shotgun", "SMG", "Sniper"];

function sizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 shrink-0 px-3 text-xs font-semibold tracking-wide uppercase ${
        on ? "bg-copper text-ink" : "border border-line-dim text-muted"
      }`}
    >
      {label}
    </button>
  );
}

export function LibraryDesk({
  busy,
  onOpenSave,
  onDownloadSave,
  onAddCodes,
}: {
  busy: boolean;
  onOpenSave: (path: string, fileName: string) => void;
  onDownloadSave: (path: string, fileName: string) => void;
  onAddCodes: (codes: string[], dest: "backpack" | "bank") => void;
}) {
  const [tab, setTab] = useState("saves");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TabBar
        tabs={[
          { id: "saves", label: "Xcier saves" },
          { id: "gems", label: "Sapphire weapons" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "saves" ? (
        <XcierPane busy={busy} onOpenSave={onOpenSave} onDownloadSave={onDownloadSave} />
      ) : (
        <GemPane onAddCodes={onAddCodes} />
      )}
    </div>
  );
}

function XcierPane({
  busy,
  onOpenSave,
  onDownloadSave,
}: {
  busy: boolean;
  onOpenSave: (path: string, fileName: string) => void;
  onDownloadSave: (path: string, fileName: string) => void;
}) {
  const [era, setEra] = useState<Era>("lilith");
  const [platform, setPlatform] = useState("PC");
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(40);

  const groups = useMemo(() => {
    const names = new Set<string>();
    for (const row of XCIER) {
      if (row.era === era && row.platform === platform) names.add(row.group);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [era, platform]);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return XCIER.filter((row) => {
      if (row.era !== era || row.platform !== platform) return false;
      if (group !== "all" && row.group !== group) return false;
      if (!needle) return true;
      return `${row.title} ${row.file} ${row.group}`.toLowerCase().includes(needle);
    });
  }, [era, platform, group, query]);

  const page = matches.slice(0, shown);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <section className="border border-line-dim bg-panel">
          <h2 className="bg-copper-deep px-3 py-2 text-xs font-semibold tracking-widest text-ink uppercase">
            Xcier · Borderlands 2
          </h2>
          <div className="flex flex-col gap-3 p-3">
            <p className="text-sm leading-6 text-muted">
              Released saves from Xcier / ProtoBuffers. PC, Xbox 360, PlayStation 3, Vita, and Switch files open in the
              character desk. PlayStation 4 files download as Save Wizard packages.
            </p>
            <div className="flex gap-2 overflow-x-auto">
              <Chip on={era === "lilith"} label="Commander Lilith" onClick={() => { setEra("lilith"); setGroup("all"); setShown(40); }} />
              <Chip on={era === "dated"} label="Pre-2019" onClick={() => { setEra("dated"); setGroup("all"); setShown(40); }} />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {PLATFORMS.map((item) => (
                <Chip
                  key={item}
                  on={platform === item}
                  label={PLATFORM_LABEL[item] ?? item}
                  onClick={() => {
                    setPlatform(item);
                    setGroup("all");
                    setShown(40);
                  }}
                />
              ))}
            </div>
            <Select
              value={groups.includes(group) ? group : "all"}
              onChange={(value) => {
                setGroup(value);
                setShown(40);
              }}
            >
              <option value="all">All folders</option>
              {groups.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <TextInput
              value={query}
              placeholder="Search saves"
              onChange={(value) => {
                setQuery(value);
                setShown(40);
              }}
            />
            <p className="text-xs text-dim">{matches.length} saves</p>
          </div>
        </section>
        {page.map((row) => (
          <article key={row.path} className="border border-line-dim bg-panel px-3 py-3">
            <h3 className="text-sm font-semibold text-ink">{row.title || row.group}</h3>
            <p className="mt-1 text-xs text-dim">
              {PLATFORM_LABEL[row.platform] ?? row.platform} · {row.file} · {sizeLabel(row.bytes)}
              {row.kind === "zip" ? " · Save Wizard package" : ""}
            </p>
            <div className="mt-2">
              {row.kind === "sav" ? (
                <Btn disabled={busy} onClick={() => onOpenSave(row.path, row.file)}>
                  Open
                </Btn>
              ) : (
                <Btn disabled={busy} onClick={() => onDownloadSave(row.path, row.file)}>
                  Download
                </Btn>
              )}
            </div>
          </article>
        ))}
        {shown < matches.length ? (
          <Btn onClick={() => setShown((count) => count + 40)}>More</Btn>
        ) : null}
      </div>
    </div>
  );
}

function GemPane({ onAddCodes }: { onAddCodes: (codes: string[], dest: "backpack" | "bank") => void }) {
  const [gem, setGem] = useState("Aquamarine");
  const [type, setType] = useState("all");
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return GEMS.filter((weapon) => {
      if (gem !== "all" && weapon.gem !== gem) return false;
      if (type !== "all" && weapon.type !== type) return false;
      if (!needle) return true;
      return `${weapon.name} ${weapon.gem} ${weapon.type}`.toLowerCase().includes(needle);
    });
  }, [gem, type, query]);

  function addList(dest: "backpack" | "bank") {
    const codes = matches.flatMap((weapon) => weapon.codes);
    if (codes.length === 0) return;
    if (codes.length > 40 && !window.confirm(`Add ${codes.length} codes to the ${dest}?`)) return;
    onAddCodes(codes, dest);
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <section className="border border-line-dim bg-panel">
          <h2 className="bg-copper-deep px-3 py-2 text-xs font-semibold tracking-widest text-ink uppercase">
            Imgur · Sapphire weapons
          </h2>
          <div className="flex flex-col gap-3 p-3">
            <p className="text-sm leading-6 text-muted">
              Dragon Keep gemstone guns from Sparfire's Imgur album. Sapphire is the blue set. In the game that
              gem is named Aquamarine. Each row is one gun and its prefix variants. They need Tiny Tina's Assault
              on Dragon Keep, and a character save open.
            </p>
            <div className="flex gap-2 overflow-x-auto">
              <Chip on={gem === "all"} label="All gems" onClick={() => setGem("all")} />
              {GEMS_ORDER.map((item) => (
                <Chip key={item} on={gem === item} label={GEM_LABEL[item] ?? item} onClick={() => setGem(item)} />
              ))}
            </div>
            <div className="flex gap-2 overflow-x-auto">
              <Chip on={type === "all"} label="All guns" onClick={() => setType("all")} />
              {TYPES.map((item) => (
                <Chip key={item} on={type === item} label={item} onClick={() => setType(item)} />
              ))}
            </div>
            <TextInput value={query} placeholder="Search weapons" onChange={setQuery} />
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => addList("backpack")}>Add list to backpack</Btn>
              <Btn onClick={() => addList("bank")}>Add list to bank</Btn>
            </div>
            <p className="text-xs text-dim">
              {matches.length} weapons · {matches.reduce((sum, weapon) => sum + weapon.codes.length, 0)} codes
            </p>
          </div>
        </section>
        {matches.map((weapon) => (
          <article key={`${weapon.gem}-${weapon.type}-${weapon.name}-${weapon.codes[0]}`} className="border border-line-dim bg-panel px-3 py-3">
            <h3 className="text-sm font-semibold text-ink">{weapon.name}</h3>
            <p className="mt-1 text-xs text-dim">
              {weapon.gem === "Aquamarine" ? "Sapphire · Aquamarine" : weapon.gem} · {weapon.type} · {weapon.codes.length}{" "}
              prefixes
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Btn onClick={() => onAddCodes(weapon.codes, "backpack")}>Backpack</Btn>
              <Btn onClick={() => onAddCodes(weapon.codes, "bank")}>Bank</Btn>
              <Btn
                onClick={() => {
                  void navigator.clipboard.writeText(weapon.codes.join("\n"));
                }}
              >
                Copy
              </Btn>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
