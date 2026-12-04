export type Person = { id: string; name: string; color: string };
export type Item = { id: string; name: string; price: number; qty: number; sharedBy: string[] };
export type Bill = {
  place: string;
  people: Person[];
  items: Item[];
  service: boolean;
  gst: boolean;
  paidBy: string;
};

export const SERVICE = 0.1;
export const GST = 0.09;
export const COLORS = ["#047857", "#b45309", "#1d4ed8", "#be185d", "#6d28d9", "#0e7490", "#a16207", "#b91c1c"];

export const uid = () => Math.random().toString(36).slice(2, 9);

/** Singapore order of charges: 10% service on the subtotal, then 9% GST on (subtotal + service). */
export function totals(bill: Bill) {
  const subtotal = bill.items.reduce((s, i) => s + i.price * i.qty, 0);
  const service = bill.service ? subtotal * SERVICE : 0;
  const gst = bill.gst ? (subtotal + service) * GST : 0;
  const total = round2(subtotal + service + gst);
  return { subtotal, service, gst, total, multiplier: subtotal ? total / subtotal : 1 };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Each person's share in cents. Items are split evenly between the people
 * who shared them; leftover cents go to the largest remainders, so the
 * shares always add up to the bill total exactly.
 */
export function shares(bill: Bill): Record<string, number> {
  const { total, multiplier } = totals(bill);
  const raw: Record<string, number> = Object.fromEntries(bill.people.map((p) => [p.id, 0]));
  for (const item of bill.items) {
    const who = item.sharedBy.filter((id) => id in raw);
    const split = who.length ? who : bill.people.map((p) => p.id);
    for (const id of split) raw[id] += (item.price * item.qty * multiplier) / split.length;
  }
  const cents = Object.entries(raw).map(([id, v]) => ({ id, floor: Math.floor(v * 100), rem: v * 100 - Math.floor(v * 100) }));
  let left = Math.round(total * 100) - cents.reduce((s, c) => s + c.floor, 0);
  cents.sort((a, b) => b.rem - a.rem);
  for (const c of cents) {
    if (left <= 0) break;
    c.floor += 1;
    left -= 1;
  }
  return Object.fromEntries(cents.map((c) => [c.id, c.floor]));
}

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export function sampleBill(): Bill {
  const people: Person[] = [
    { id: "p1", name: "You", color: COLORS[0] },
    { id: "p2", name: "Marcus", color: COLORS[1] },
    { id: "p3", name: "Wei Ling", color: COLORS[2] },
    { id: "p4", name: "Priya", color: COLORS[3] },
  ];
  const all = people.map((p) => p.id);
  return {
    place: "Friday zi char",
    people,
    paidBy: "p1",
    service: true,
    gst: true,
    items: [
      { id: uid(), name: "Salted egg sotong", price: 18, qty: 1, sharedBy: all },
      { id: uid(), name: "Sambal kangkong", price: 12, qty: 1, sharedBy: all },
      { id: uid(), name: "Cereal prawns", price: 26, qty: 1, sharedBy: ["p1", "p2", "p3"] },
      { id: uid(), name: "Tiger beer", price: 9.5, qty: 2, sharedBy: ["p2"] },
      { id: uid(), name: "Lime juice", price: 3.8, qty: 1, sharedBy: ["p4"] },
      { id: uid(), name: "White rice", price: 1, qty: 4, sharedBy: all },
    ],
  };
}

export function summaryText(bill: Bill) {
  const s = shares(bill);
  const t = totals(bill);
  const payer = bill.people.find((p) => p.id === bill.paidBy);
  const lines = [
    `${bill.place || "Bill"}: ${money(Math.round(t.total * 100))} total${bill.service ? " (incl. 10% svc" : ""}${bill.gst ? (bill.service ? " + 9% GST)" : " (incl. 9% GST)") : bill.service ? ")" : ""}`,
    "",
    ...bill.people.map((p) => {
      const owes = p.id !== bill.paidBy && payer;
      return `${p.name}: ${money(s[p.id] ?? 0)}${owes ? ` → pay ${payer!.name}` : p.id === bill.paidBy ? " (paid)" : ""}`;
    }),
  ];
  return lines.join("\n");
}
