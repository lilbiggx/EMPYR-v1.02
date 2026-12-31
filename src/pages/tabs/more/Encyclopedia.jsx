import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SectionTitle } from "../../../components/game/ui";
import {
  BIG_MAN_PERKS,
  BOSS_PERKS,
  FRONTS,
  HUSTLES,
  MANSION_FACILITIES,
  RIVALS,
} from "../../../data/gameData";
import { STORY_CHAPTERS } from "../../../store/slices/storySlice";

const TABS = [
  { id: "all", label: "All" },
  { id: "interlinks", label: "Interlinks" },
  { id: "business", label: "Hustles & Fronts" },
  { id: "rivals", label: "Rivals" },
  { id: "perks", label: "Perks & HQ" },
  { id: "story", label: `Story (${STORY_CHAPTERS.length})` },
];

const INTERLINK_GUIDE = [
  { name: "Side Hustles -> Fronts & X-Studio", detail: "Active street hustles boost Front laundering capacity and X-Studio royalties." },
  { name: "Fronts -> Side Hustles & Smuggling", detail: "Owned legit fronts cut heat generation and raise smuggling payouts." },
  { name: "Weed Farm -> Meth Lab & Side Hustles", detail: "Upgrading your farm supplies precursors that boost Meth Lab yield and hustle cashflow." },
  { name: "Meth Lab -> Smuggling & Side Hustles", detail: "High-grade lab tiers multiply smuggling stash value and street hustle income." },
  { name: "Galamsey / Gold Mines -> Fronts & Workshop", detail: "Raw bullion trims laundering fees and powers up Arms Workshop craft value & crew combat." },
  { name: "Arms Workshop -> Crew Power & Heists", detail: "Forged weapons boost syndicate Attack/Defense and heist payouts." },
  { name: "X-Studio -> Front Yield & Loyalty", detail: "Chart clout raises clean front payouts and strengthens crew morale." },
];

export default function Encyclopedia() {
  const [activeTab, setActiveTab] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const match = (...fields) => !q || fields.some((f) => String(f || "").toLowerCase().includes(q));
  const show = (id) => activeTab === "all" || activeTab === id;

  const hustles = useMemo(() => HUSTLES.filter((h) => match(h.name, h.district, h.real_desc)), [q]);
  const fronts = useMemo(() => FRONTS.filter((f) => match(f.name, f.id)), [q]);
  const rivals = useMemo(() => RIVALS.filter((r) => match(r.name, r.boss, r.district)), [q]);
  const facilities = useMemo(() => Object.values(MANSION_FACILITIES).filter((f) => match(f.name, f.desc)), [q]);
  const perks = useMemo(() => [...Object.values(BOSS_PERKS), ...BIG_MAN_PERKS].filter((p) => match(p.name, p.desc)), [q]);
  const chapters = useMemo(() => STORY_CHAPTERS.filter((c) => match(c.title, c.subtitle, c.location)), [q]);

  return (
    <div className="space-y-4 pb-10" data-testid="encyclopedia-page">
      <SectionTitle kicker="Obuasi Syndicate Field Manual" title="Underworld Encyclopedia" />
      <div className="sticky top-0 z-20 space-y-2 border-b border-zinc-800 bg-ink py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search interlinks, hustles, fronts, rivals, perks, or story..."
            className="w-full border border-zinc-700 bg-surface py-2 pl-8 pr-3 text-xs text-zinc-100 outline-none focus:border-gold"
            data-testid="encyclopedia-search"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              data-testid={`encyclopedia-tab-${t.id}`}
              className={`btn-press border px-2.5 py-1 text-[10px] font-black uppercase ${
                activeTab === t.id ? "border-gold bg-gold text-ink" : "border-zinc-800 bg-surface text-zinc-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {show("interlinks") && (
        <section className="space-y-2">
          <h3 className="font-display text-sm font-black uppercase text-gold">Empyr Supply-Chain Interlinks</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {INTERLINK_GUIDE.filter((x) => match(x.name, x.detail)).map((x) => (
              <div key={x.name} className="rounded border border-zinc-800 bg-surface p-2.5">
                <div className="text-xs font-black text-zinc-100">{x.name}</div>
                <p className="mt-1 text-[11px] text-zinc-400">{x.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {show("business") && (
        <section className="space-y-2">
          <h3 className="font-display text-sm font-black uppercase text-gold">Side Hustles ({hustles.length}) & Fronts ({fronts.length})</h3>
          <p className="text-[11px] text-emerald-400">Assign an active crew member to any Side Hustle or Front Business to repair and maintain it for free (GH₵0).</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {hustles.slice(0, 12).map((h) => (
              <div key={h.id} className="rounded border border-zinc-800 bg-surface p-2 text-xs">
                <div className="font-bold text-zinc-100">T{h.tier} · {h.name}</div>
                <div className="text-[10px] text-zinc-400">{h.district || "Obuasi"} · GH₵{h.income}/m</div>
              </div>
            ))}
            {fronts.map((f) => (
              <div key={f.id} className="rounded border border-zinc-800 bg-surface p-2 text-xs">
                <div className="font-bold text-emerald-300">Front · {f.name}</div>
                <div className="text-[10px] text-zinc-400">Wash Cap GH₵{f.cap?.toLocaleString?.() || f.cap}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {show("rivals") && (
        <section className="space-y-2">
          <h3 className="font-display text-sm font-black uppercase text-gold">Syndicate Rivals ({rivals.length})</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {rivals.map((r) => (
              <div key={r.id} className="rounded border border-zinc-800 bg-surface p-2.5 text-xs">
                <div className="font-bold text-zinc-100">{r.name} · {r.boss}</div>
                <div className="text-[10px] text-zinc-400">{r.district} · {r.personality || "Aggressive"}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {show("perks") && (
        <section className="space-y-2">
          <h3 className="font-display text-sm font-black uppercase text-gold">HQ Facilities & Boss Perks</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {facilities.map((f) => (
              <div key={f.id} className="rounded border border-zinc-800 bg-surface p-2 text-xs">
                <div className="font-bold text-zinc-100">{f.name}</div>
                <div className="text-[10px] text-zinc-400">{f.desc}</div>
              </div>
            ))}
            {perks.slice(0, 12).map((p) => (
              <div key={p.id || p.name} className="rounded border border-zinc-800 bg-surface p-2 text-xs">
                <div className="font-bold text-amber-300">{p.name}</div>
                <div className="text-[10px] text-zinc-400">{p.desc}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {show("story") && (
        <section className="space-y-2">
          <h3 className="font-display text-sm font-black uppercase text-gold">Campaign Chapters ({chapters.length})</h3>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {chapters.map((c) => (
              <div key={c.number} className="rounded border border-zinc-800 bg-surface p-2 text-xs">
                <div className="font-bold text-zinc-100">Ch.{c.number} · {c.title}</div>
                <div className="text-[10px] text-zinc-400">{c.location} · {c.subtitle}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
