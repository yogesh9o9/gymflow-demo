"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Users,
  IndianRupee,
  Clock3,
  UserCheck,
  ChevronDown,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  ScanLine,
  ClipboardList,
  CalendarCheck,
  CircleCheck,
  ChevronsUpDown,
  Plus,
  QrCode,
  Check,
  MessageCircle,
  Send,
} from "lucide-react";
import {
  type Snapshot,
  type Member,
  mid,
  offset,
  dateText,
  status,
  stats,
  price,
  plans,
} from "./model";
export function Avatar({ m }: { m: Member }) {
  return m.photo ? (
    <img className="avatar" src={"/api/club?photo=" + m.photo} alt={m.name} />
  ) : m.face !== undefined ? (
    <span
      className="avatar face"
      style={{
        backgroundPosition:
          (m.face % 3) * 50 + "% " + (m.face >= 3 ? 100 : 0) + "%",
      }}
    />
  ) : (
    <span className={"avatar abbrev c" + (m.id % 4)}>
      {m.name
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join("")}
    </span>
  );
}
export function Person({ m, detail }: { m: Member; detail?: string }) {
  return (
    <span className="person">
      <Avatar m={m} />
      <span>
        <b>{m.name}</b>
        <small>{detail ?? mid(m.id)}</small>
      </span>
    </span>
  );
}
export function Status({ m, t }: { m: Member; t: string }) {
  const s = status(m, t);
  return <span className={"tag " + s}>{s}</span>;
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="dialogInner">
        <div className="between dialogHead">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close dialog">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({
  value,
  change,
  items,
  label,
}: {
  value: string;
  change: (s: string) => void;
  items: string[];
  label: string;
}) {
  return (
    <div className="pick">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </div>
  );
}
export function SearchBox({
  value,
  change,
}: {
  value: string;
  change: (x: string) => void;
}) {
  return (
    <div className="search">
      <Search size={18} />
      <input
        placeholder="Search name, phone or ID"
        aria-label="Search name, phone or ID"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}
export const matches = (m: Member, q: string) =>
  [m.name, m.phone, mid(m.id)].some((v) =>
    v.toLowerCase().includes(q.trim().toLowerCase()),
  );
export function Pager({
  p,
  n,
  set,
}: {
  p: number;
  n: number;
  set: (p: number) => void;
}) {
  return (
    <div className="between pager">
      <span>
        {n
          ? p * 10 + 1 + "–" + Math.min(n, 10 + p * 10) + " of " + n
          : "No matching records"}
      </span>
      <div className="actions">
        <button
          className="icon"
          disabled={!p}
          aria-label="Previous page"
          onClick={() => set(p - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label="Next page"
          disabled={n <= 10 + p * 10}
          onClick={() => set(p + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
export function Hero({ qr, join, show }: {
  qr: string;
  join: () => void;
  show: () => void;
}) {
  return (
    <section className="hero">
      <div className="herotext">
        <div className="eyebrow">
          <ScanLine size={19} /> Member registration
        </div>
        <h2>
          Scan to join<span>.</span>
        </h2>
        <p>Sign up in seconds with a quick selfie.</p>
        <div className="actions">
          <button className="btn lime" onClick={join}>
            <ClipboardList />
            Open form
          </button>
          {qr && (
            <a className="btn glass" href={qr} download="GymFlow-join.png">
              <Download />
              Download QR
            </a>
          )}
        </div>
      </div>
      {qr && (
        <button
          className="qr"
          aria-label="Expand registration QR code"
          onClick={show}
        >
          <img src={qr} alt="Scan to register at Iron Club" />
          <span>
            <Maximize2 size={15} />
          </span>
        </button>
      )}
    </section>
  );
}
function Spark({ a }: { a: number[] }) {
  const lo = Math.min(...a),
    hi = Math.max(...a),
    v = a.map((n, i) => [i * 9, 34 - (28 * (n - lo)) / Math.max(1, hi - lo)]);
  const d = v
    .map(([x, y], i) =>
      i
        ? "C" +
          (x - 5) +
          " " +
          v[i - 1][1] +
          " " +
          (x - 4) +
          " " +
          y +
          " " +
          x +
          " " +
          y
        : "M0 " + y,
    )
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 119 40" aria-hidden="true">
      <path d={d + " L117 40 H0 Z"} fill="currentColor" opacity=".09" />
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="2.4"
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function KPIs({ s, go }: { s: Snapshot; go: (n: number) => void }) {
  const { club: c, today: t } = s,
    data = stats(c, t);
  const daily = Array.from({ length: 14 }, (_, i) => offset(t, i - 13));
  const items = [
    {
      icon: Users,
      title: "Total members",
      value: c.members.length,
      meta: data.activeCount + " active",
      a: daily.map((d) => c.members.filter((m) => m.joined === d).length),
    },
    {
      icon: UserCheck,
      title: "Check-ins",
      value: data.visits.length,
      meta: "Today",
      a: daily.map((d) => c.visits.filter((x) => x.time.startsWith(d)).length),
    },
    {
      icon: IndianRupee,
      title: "Revenue",
      value: price(data.gross),
      meta: "This month",
      a: daily.map((d) =>
        c.payments.reduce(
          (n, p) => n + (d === p.date ? plans[p.plan].fee : 0),
          0,
        ),
      ),
    },
    {
      icon: Clock3,
      title: "Fees due",
      value: price(data.outstanding),
      meta: data.unpaid.length + " members",
      a: daily.map((d) =>
        c.members.reduce(
          (n, m) => n + (m.until === d ? plans[m.plan].fee : 0),
          0,
        ),
      ),
    },
  ];
  return (
    <div className="kpis">
      {items.map(({ icon: I, title, value, meta, a }, i) => (
        <button key={title} className={"panel kpi c" + i} onClick={() => go(i)}>
          <div className="klabel">
            <i>
              <I size={18} />
            </i>
            {title}
          </div>
          <div className="knum">{value}</div>
          <div className="kmeta">{meta}</div>
          <Spark a={a} />
        </button>
      ))}
    </div>
  );
}
export function Members({
  s,
  open,
  all,
  initial = "All statuses",
}: {
  s: Snapshot;
  open: (m: Member) => void;
  all?: () => void;
  initial?: string;
}) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(initial),
    [page, setPage] = useState(0);
  const t = s.today,
    list = s.club.members.filter(
      (m) =>
        matches(m, q) &&
        (filter === "All statuses" ||
          filter === status(m, t) ||
          (filter === "Fees due" && m.until < t)),
    );
  const p = Math.max(0, Math.min(page, Math.ceil(list.length / 10) - 1));
  return (
    <section className={"panel members " + (all ? "recents" : "")}>
      <div className="between panelhead">
        <h2>{all ? "Recent members" : "Member directory"}</h2>
        {all ? (
          <button className="link" onClick={all}>
            View all
          </button>
        ) : (
          <span className="muted">{list.length} members</span>
        )}
      </div>
      {!all && (
        <div className="tools">
          <SearchBox
            value={q}
            change={(x) => {
              setQ(x);
              setPage(0);
            }}
          />
          <Select
            label="Filter status"
            value={filter}
            change={(x) => {
              setFilter(x);
              setPage(0);
            }}
            items={[
              "All statuses",
              "Active",
              "Expiring",
              "Expired",
              "Pending",
              "Fees due",
            ]}
          />
        </div>
      )}
      <div className="row heading">
        <span>Member</span>
        <span>Plan</span>
        <span>{all ? "Joined" : "Valid through"}</span>
        <span>Status</span>
        <span />
      </div>
      {list.slice(p * 10, p * 10 + (all ? 5 : 10)).map((m) => (
        <button className="row" key={m.id} onClick={() => open(m)}>
          <Person m={m} detail={all ? mid(m.id) : m.phone} />
          <span>{plans[m.plan].label}</span>
          <span>{dateText(all ? m.joined : m.until, !all)}</span>
          <span>
            <Status m={m} t={t} />
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!all && <Pager p={p} n={list.length} set={setPage} />}
    </section>
  );
}
export function Chart({ s }: { s: Snapshot }) {
  const [range, setRange] = useState("Last 7 days"),
    [selected, select] = useState(6);
  const dates = Array.from({ length: 7 }, (_, i) =>
    offset(s.today, i - (range === "Last 7 days" ? 6 : 13)),
  );
  const counts = dates.map(
    (d) => s.club.visits.filter((x) => x.time.startsWith(d)).length,
  );
  const max = Math.max(20, Math.ceil(Math.max(...counts) / 20) * 20);
  return (
    <section className="panel chart">
      <div className="between panelhead">
        <h2>Attendance</h2>
        <Select
          label="Attendance period"
          value={range}
          change={(x) => {
            setRange(x);
            select(6);
          }}
          items={["Last 7 days", "Prior 7 days"]}
        />
      </div>
      <div className="summary">
        <b>{counts[selected]}</b> check-ins <span>·</span>{" "}
        {dates[selected] === s.today ? "Today" : dateText(dates[selected])}
      </div>
      <div className="plot">
        {[max, max * 0.75, max * 0.5, max * 0.25, 0].map((v, i) => (
          <div className="gridline" key={i} style={{ top: i * 25 + "%" }}>
            <span>{v}</span>
          </div>
        ))}
        {dates.map((d, i) => (
          <button
            className={selected === i ? "bar selected" : "bar"}
            aria-label={dateText(d) + ", " + counts[i] + " check-ins"}
            title={dateText(d) + ", " + counts[i] + " check-ins"}
            key={d}
            onClick={() => select(i)}
          >
            <i style={{ height: Math.max(1, (counts[i] * 100) / max) + "%" }} />
            <span>
              {new Date(d).toLocaleDateString("en-US", {
                weekday: "short",
                timeZone: "UTC",
              })}
            </span>
          </button>
        ))}
      </div>
      <div className="between weeksum">
        <span>Weekly total</span>
        <b>{counts.reduce((a, b) => a + b, 0)} visits</b>
      </div>
    </section>
  );
}
