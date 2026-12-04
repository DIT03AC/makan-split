import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ClipboardCopy, Minus, Plus, RotateCcw, Trash2, UserPlus, X } from "lucide-react";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { DotPattern } from "@/components/ui/dot-pattern";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TextAnimate } from "@/components/ui/text-animate";
import ClickSpark from "@/components/ClickSpark";
import Magnet from "@/components/Magnet";
import { COLORS, money, sampleBill, shares, summaryText, totals, uid, type Bill, type Item } from "@/lib/split";
import { cn } from "@/lib/utils";

const KEY = "makan-split:v1";

function load(): Bill {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as Bill;
  } catch { /* ignore broken storage */ }
  return sampleBill();
}

const initials = (name: string) => name.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";

function Avatar({ name, color, size = "md" }: { name: string; color: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", size === "sm" ? "size-7 text-[0.65rem]" : "size-9 text-xs")}
      style={{ background: color }}
    >
      {initials(name)}
    </span>
  );
}

function Toggle({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 flex-1 items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 text-left hover:border-primary/50"
    >
      <span className="grid">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-muted-foreground">{detail}</span>
      </span>
      <span className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-primary" : "bg-border")}>
        <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 34 }} className={cn("absolute top-1 size-4 rounded-full bg-white shadow", checked ? "right-1" : "left-1")} />
      </span>
    </button>
  );
}

function ItemRow({ item, bill, update, remove }: { item: Item; bill: Bill; update: (patch: Partial<Item>) => void; remove: () => void }) {
  const toggle = (id: string) =>
    update({ sharedBy: item.sharedBy.includes(id) ? item.sharedBy.filter((x) => x !== id) : [...item.sharedBy, id] });
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
      className="grid gap-3 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <input
          aria-label="Dish name"
          value={item.name}
          placeholder="Dish"
          onChange={(e) => update({ name: e.target.value })}
          className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-1 text-base font-medium outline-none focus:bg-muted"
        />
        <div className="flex items-center rounded-lg border border-border">
          <button aria-label="One less" onClick={() => update({ qty: Math.max(1, item.qty - 1) })} className="grid size-9 place-items-center text-muted-foreground hover:text-foreground">
            <Minus className="size-3.5" />
          </button>
          <span className="w-6 text-center text-sm tabular-nums" aria-label={`Quantity ${item.qty}`}>{item.qty}</span>
          <button aria-label="One more" onClick={() => update({ qty: item.qty + 1 })} className="grid size-9 place-items-center text-muted-foreground hover:text-foreground">
            <Plus className="size-3.5" />
          </button>
        </div>
        <label className="flex items-center rounded-lg border border-border px-2">
          <span className="text-sm text-muted-foreground">$</span>
          <input
            aria-label="Price each"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.1"
            value={Number.isFinite(item.price) ? item.price : ""}
            onChange={(e) => update({ price: Math.max(0, parseFloat(e.target.value) || 0) })}
            className="h-9 w-16 bg-transparent text-right text-sm tabular-nums outline-none"
          />
        </label>
        <button aria-label={`Remove ${item.name || "dish"}`} onClick={remove} className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-owe">
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Shared by</span>
        {bill.people.map((p) => {
          const on = item.sharedBy.includes(p.id);
          return (
            <button
              key={p.id}
              aria-pressed={on}
              onClick={() => toggle(p.id)}
              className={cn(
                "flex min-h-8 items-center gap-1.5 rounded-full border py-0.5 pr-3 pl-0.5 text-xs font-medium transition-colors",
                on ? "border-transparent text-white" : "border-border text-muted-foreground hover:border-foreground/30",
              )}
              style={on ? { background: p.color } : undefined}
            >
              <Avatar name={p.name} color={on ? "rgba(255,255,255,.22)" : p.color} size="sm" />
              {p.name}
            </button>
          );
        })}
        {item.sharedBy.length === 0 && <span className="text-xs text-muted-foreground">· nobody picked, so everyone splits it</span>}
      </div>
    </motion.li>
  );
}

export default function App() {
  const [bill, setBill] = useState<Bill>(load);
  const [newName, setNewName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(bill)), [bill]);

  const t = totals(bill);
  const s = shares(bill);
  const payer = bill.people.find((p) => p.id === bill.paidBy) ?? bill.people[0];
  const set = (patch: Partial<Bill>) => setBill((b) => ({ ...b, ...patch }));
  const updateItem = (id: string, patch: Partial<Item>) => setBill((b) => ({ ...b, items: b.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));

  const addPerson = () => {
    const name = newName.trim();
    if (!name || bill.people.length >= 8) return;
    const used = new Set(bill.people.map((p) => p.color));
    const color = COLORS.find((c) => !used.has(c)) ?? COLORS[bill.people.length % COLORS.length];
    set({ people: [...bill.people, { id: uid(), name, color }] });
    setNewName("");
  };

  const removePerson = (id: string) => {
    const people = bill.people.filter((p) => p.id !== id);
    set({
      people,
      items: bill.items.map((i) => ({ ...i, sharedBy: i.sharedBy.filter((x) => x !== id) })),
      paidBy: bill.paidBy === id ? people[0]?.id ?? "" : bill.paidBy,
    });
  };

  const copy = async () => {
    await navigator.clipboard.writeText(summaryText(bill));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ClickSpark sparkColor={["#047857", "#b45309", "#1d4ed8"]} sparkCount={9} sparkRadius={24} shape="dot">
      <div className="relative min-h-dvh overflow-x-clip">
        <DotPattern className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] text-primary/25 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" />

        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <span className="flex items-center gap-2.5 font-display text-xl">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-white">½</span>
            Makan Split
          </span>
          <div className="flex gap-2">
            <button onClick={() => setBill(sampleBill())} className="flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-card">
              <RotateCcw className="size-4" /> <span className="hidden sm:inline">Sample bill</span>
            </button>
            <button
              onClick={() => set({ items: [], place: "" })}
              className="flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-card"
            >
              <X className="size-4" /> <span className="hidden sm:inline">Clear dishes</span>
            </button>
          </div>
        </header>

        <main className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <section className="pt-10 pb-10 sm:pt-20 sm:pb-14">
            <BlurFade>
              <div className="mb-5 inline-flex rounded-full border border-border bg-card px-4 py-1.5">
                <AnimatedShinyText className="text-xs font-semibold tracking-wide">10% service · 9% GST · rounded to the cent</AnimatedShinyText>
              </div>
            </BlurFade>
            <TextAnimate as="h1" by="word" animation="slideUp" once className="max-w-3xl font-display text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.98] tracking-[-0.02em]">
              Who ate what? Split it fairly.
            </TextAnimate>
            <BlurFade delay={0.25}>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Add the dishes, tap who shared each one. Service charge and GST are spread in proportion, and every share adds up to the exact bill.
              </p>
            </BlurFade>
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="grid gap-6">
              {/* People */}
              <BlurFade delay={0.1}>
                <section aria-labelledby="people-h" className="grid gap-3">
                  <h2 id="people-h" className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Who's eating</h2>
                  <ul className="flex flex-wrap gap-2">
                    <AnimatePresence initial={false}>
                      {bill.people.map((p) => (
                        <motion.li
                          key={p.id}
                          layout
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-1 pl-1"
                        >
                          <Avatar name={p.name} color={p.color} />
                          <span className="text-sm font-medium">{p.name}</span>
                          <button
                            aria-label={`Remove ${p.name}`}
                            disabled={bill.people.length <= 1}
                            onClick={() => removePerson(p.id)}
                            className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-owe disabled:opacity-30"
                          >
                            <X className="size-3.5" />
                          </button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                    <li>
                      <form onSubmit={(e) => { e.preventDefault(); addPerson(); }} className="flex items-center gap-1 rounded-full border border-dashed border-border bg-card/60 py-1 pr-1 pl-4">
                        <input
                          aria-label="Name"
                          value={newName}
                          maxLength={16}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="Add a name"
                          className="w-28 bg-transparent text-sm outline-none"
                        />
                        <button type="submit" aria-label="Add person" disabled={!newName.trim() || bill.people.length >= 8} className="grid size-9 place-items-center rounded-full bg-primary text-white disabled:opacity-40">
                          <UserPlus className="size-4" />
                        </button>
                      </form>
                    </li>
                  </ul>
                </section>
              </BlurFade>

              {/* Items */}
              <BlurFade delay={0.18}>
                <section aria-labelledby="items-h" className="grid gap-3">
                  <div className="flex items-end justify-between gap-3">
                    <h2 id="items-h" className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Dishes</h2>
                    <input
                      aria-label="Where did you eat?"
                      value={bill.place}
                      onChange={(e) => set({ place: e.target.value })}
                      placeholder="Where did you eat?"
                      className="min-w-0 rounded-lg bg-transparent px-2 py-1 text-right font-display text-lg outline-none focus:bg-card"
                    />
                  </div>
                  <ul className="grid gap-3">
                    <AnimatePresence initial={false}>
                      {bill.items.map((item) => (
                        <ItemRow
                          key={item.id}
                          item={item}
                          bill={bill}
                          update={(patch) => updateItem(item.id, patch)}
                          remove={() => set({ items: bill.items.filter((i) => i.id !== item.id) })}
                        />
                      ))}
                    </AnimatePresence>
                  </ul>
                  <button
                    onClick={() => set({ items: [...bill.items, { id: uid(), name: "", price: 0, qty: 1, sharedBy: bill.people.map((p) => p.id) }] })}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    <Plus className="size-4" /> Add a dish
                  </button>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Toggle label="Service charge" detail="10% on the food" checked={bill.service} onChange={(v) => set({ service: v })} />
                    <Toggle label="GST" detail="9% on food + service" checked={bill.gst} onChange={(v) => set({ gst: v })} />
                  </div>
                </section>
              </BlurFade>
            </div>

            {/* Receipt */}
            <BlurFade delay={0.28} className="lg:sticky lg:top-6">
              <section aria-labelledby="receipt-h" className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_24px_60px_-30px_rgba(4,120,87,.35)] sm:p-7">
                <BorderBeam size={120} duration={9} colorFrom="#047857" colorTo="#b45309" />
                <h2 id="receipt-h" className="font-display text-2xl">{bill.place || "The bill"}</h2>
                <dl className="mt-5 grid gap-2 border-b border-dashed border-border pb-4 text-sm">
                  {[
                    ["Food", t.subtotal, true],
                    ["Service 10%", t.service, bill.service],
                    ["GST 9%", t.gst, bill.gst],
                  ].filter(([, , on]) => on).map(([label, v]) => (
                    <div key={label as string} className="flex justify-between text-muted-foreground">
                      <dt>{label as string}</dt>
                      <dd className="tabular-nums">${(v as number).toFixed(2)}</dd>
                    </div>
                  ))}
                  <div className="mt-1 flex items-baseline justify-between">
                    <dt className="font-semibold">Total</dt>
                    <dd className="font-display text-3xl tabular-nums">
                      $<NumberTicker value={t.total} decimalPlaces={2} className="tracking-normal text-foreground dark:text-foreground" />
                    </dd>
                  </div>
                </dl>

                <label className="mt-4 flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Paid by</span>
                  <select
                    value={payer?.id}
                    onChange={(e) => set({ paidBy: e.target.value })}
                    className="min-h-10 rounded-lg border border-border bg-card px-3 font-medium"
                  >
                    {bill.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>

                <ul className="mt-4 grid gap-2" aria-live="polite">
                  {bill.people.map((p) => {
                    const cents = s[p.id] ?? 0;
                    const isPayer = p.id === payer?.id;
                    return (
                      <motion.li layout key={p.id} className="flex items-center gap-3 rounded-xl bg-muted/70 px-3 py-2.5">
                        <Avatar name={p.name} color={p.color} />
                        <span className="grid min-w-0 flex-1">
                          <span className="truncate text-sm font-semibold">{p.name}</span>
                          <span className={cn("text-xs", isPayer ? "text-primary" : "text-owe")}>
                            {isPayer ? "Paid the bill" : `Pays ${payer?.name ?? "—"}`}
                          </span>
                        </span>
                        <span className="text-lg font-semibold tabular-nums">
                          $<NumberTicker value={cents / 100} decimalPlaces={2} className="tracking-normal text-foreground dark:text-foreground" />
                        </span>
                      </motion.li>
                    );
                  })}
                </ul>

                <Magnet padding={40} magnetStrength={6} wrapperClassName="mt-5 block w-full" innerClassName="w-full">
                  <button
                    onClick={copy}
                    disabled={!bill.items.length}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:bg-[#065f46] disabled:opacity-40"
                  >
                    {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
                    {copied ? "Copied. Paste it in the group chat" : "Copy summary for the group chat"}
                  </button>
                </Magnet>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Shares add up to {money(Math.round(t.total * 100))} exactly. Saved on this device only.
                </p>
              </section>
            </BlurFade>
          </div>
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-sm text-muted-foreground sm:px-8">
            <span>Not tax advice. Some places charge GST without service charge; flip the toggles to match your receipt.</span>
            <a href="https://aloysiuschen.com" className="underline decoration-border underline-offset-4 hover:text-foreground">Built by Aloysius Chen</a>
          </div>
        </footer>
      </div>
    </ClickSpark>
  );
}
