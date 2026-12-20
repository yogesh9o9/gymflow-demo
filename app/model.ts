export const plans = [
  { label: "Monthly", fee: 1500, months: 1 },
  { label: "Quarterly", fee: 4000, months: 3 },
  { label: "Half-yearly", fee: 7500, months: 6 },
  { label: "Annual", fee: 13500, months: 12 },
];
export type Member = {
  id: number;
  name: string;
  phone: string;
  photo?: string;
  face?: number;
  plan: number;
  joined: string;
  until: string;
  wa: boolean;
};
export type Payment = {
  id: string;
  member: number;
  date: string;
  plan: number;
  mode: "Cash" | "Online";
  until: string;
};
export type Club = {
  members: Member[];
  payments: Payment[];
  visits: { member: number; time: string }[];
  messages: { member: number; date: string; body: string; link: boolean }[];
  serial: number;
  auto: boolean;
  lastRun: string;
};
export type Snapshot = { club: Club; revision: number; today: string };
export const price = (n: number) => "₹" + n.toLocaleString("en-IN");
export const mid = (n: number) => "GF" + n;
export const day = (value = new Date()) =>
  new Date(+value + 19800000).toISOString().slice(0, 10);
export function offset(d: string, n: number) {
  const t = new Date(d);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
export function extend(d: string, index: number) {
  const t = new Date(d),
    next = new Date(
      Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + plans[index].months, 1),
    );
  next.setUTCDate(
    Math.min(
      t.getUTCDate(),
      new Date(
        Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
      ).getUTCDate(),
    ),
  );
  return next.toISOString().slice(0, 10);
}
export const dateText = (d: string, year = false) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: year ? "numeric" : undefined,
        timeZone: "UTC",
      })
    : "—";
export const status = (m: Member, t: string) =>
  !m.until
    ? "Pending"
    : m.until < t
      ? "Expired"
      : m.until <= offset(t, 3)
        ? "Expiring"
        : "Active";
export const active = (m: Member, t: string) => m.until >= t;
export function stats(c: Club, t: string) {
  const activeCount = c.members.filter((m) => active(m, t)).length,
    unpaid = c.members.filter((m) => !active(m, t));
  const pay = c.payments.filter((p) => p.date.slice(0, 7) === t.slice(0, 7));
  const gross = pay.reduce((s, p) => s + plans[p.plan].fee, 0),
    cash = pay.reduce(
      (s, p) => s + (p.mode === "Cash" ? plans[p.plan].fee : 0),
      0,
    );
  return {
    activeCount,
    unpaid,
    gross,
    cash,
    online: gross - cash,
    visits: c.visits.filter((v) => v.time.startsWith(t)),
    outstanding: unpaid.reduce((s, m) => s + plans[m.plan].fee, 0),
  };
}
