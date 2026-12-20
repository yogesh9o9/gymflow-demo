"use client";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Wallet,
  MessageCircle,
  Settings,
  Plus,
  Bell,
  Menu,
  X,
  ScanLine,
  Download,
  Phone,
  CalendarDays,
  Trash2,
  UserCheck,
  Check,
  RefreshCw,
  UserPlus,
  ClipboardList,
  Dumbbell,
  ChevronDown,
  ChevronRight,
  Clock3,
  ReceiptText,
  FlaskConical,
  ShieldCheck,
  Printer,
  QrCode,
  Info,
  IndianRupee,
  FileText,
} from "lucide-react";
import {
  type Snapshot,
  type Member,
  type Payment,
  stats,
  price,
  mid,
  plans,
  dateText,
  offset,
  extend,
} from "./model";
import {
  Members,
  Modal,
  Avatar,
  Person,
  Hero,
  KPIs,
  Status,
  Chart,
  Select,
} from "./widgets";
import { Find, Logs, Messages } from "./logs";
import Register from "./register";
import QRCode from "qrcode";

const nav = [
  "Dashboard",
  "Members",
  "Attendance",
  "Payments",
  "WhatsApp",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Users,
  CalendarCheck,
  Wallet,
  MessageCircle,
  Settings,
];
export default function App() {
  // Derive the registration URL from the running app, never a fixed owner account.
  const [qr, setQr] = useState("");
  useEffect(() => {
    const url = new URL("/?join=1", window.location.origin);
    QRCode.toDataURL(url.href, { width: 960, margin: 4, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, []);
  const [s, set] = useState<Snapshot | null>(null),
    [loadingError, setError] = useState(""),
    [tab, tabTo] = useState(0),
    [drawer, menu] = useState(false),
    [modal, show] = useState(""),
    [joining, register] = useState(false),
    [filter, setFilter] = useState("All statuses");
  const [member, setMember] = useState(0),
    [method, mode] = useState("Cash"),
    [plan, choose] = useState(0),
    [receipt, setReceipt] = useState<Payment | null>(null);
  const [busy, saving] = useState(false),
    [toast, tell] = useState(""),
    [offline, disconnect] = useState(false);
  const data = useRef<Snapshot | null>(null),
    savingRef = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(txt: string) {
    tell(txt);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 4600);
  }
  function accept(v: Snapshot) {
    if (!data.current || v.revision >= data.current.revision) {
      data.current = v;
      set(v);
    }
  }
  async function load() {
    if (savingRef.current) return;
    try {
      const cur = data.current;
      const r = await fetch(
        "/api/club" + (cur ? "?since=" + cur.revision + "_" + cur.today : ""),
        { cache: "no-store" },
      );
      if (r.status === 204) {
        disconnect(false);
        return;
      }
      if (!r.ok)
        throw Error(
          r.status === 401
            ? "Sign in with the owner account and reopen this demo."
            : "Could not connect to the demo.",
        );
      const v = (await r.json()) as Snapshot & { error?: string };
      if (!v.club) throw Error("Please reopen the private demo.");
      if (!savingRef.current) accept(v);
      disconnect(false);
      setError("");
    } catch (err) {
      if (data.current) disconnect(true);
      else setError((err as Error).message);
    }
  }
  useEffect(() => {
    function route() {
      register(new URLSearchParams(location.search).has("join"));
      show("");
      menu(false);
    }
    route();
    load();
    function poll() {
      if (!document.hidden) load();
    }
    const interval = setInterval(poll, 10000);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("popstate", route);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
      window.removeEventListener("popstate", route);
    };
  }, []);
  async function act(a: Record<string, unknown>) {
    if (savingRef.current) return null;
    savingRef.current = true;
    saving(true);
    try {
      const r = await fetch("/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...a, rev: s?.revision }),
      });
      const v = (await r.json()) as Snapshot & { error?: string };
      if (!r.ok) {
        if (r.status === 409) {
          show("");
          savingRef.current = false;
          await load();
        }
        throw Error(v.error || "Please try again.");
      }
      accept(v);
      disconnect(false);
      if (a.type === "run")
        notify(
          "Reminder check complete. " +
            Math.max(
              0,
              v.club.messages.length - (s?.club.messages.length ?? 0),
            ) +
            " new messages.",
        );
      return v as Snapshot;
    } catch (e) {
      notify(
        e instanceof SyntaxError
          ? "Could not confirm the change. Check the dashboard."
          : (e as Error).message,
      );
      return null;
    } finally {
      savingRef.current = false;
      saving(false);
    }
  }
  function go(i: number, query = "All statuses") {
    tabTo(i);
    setFilter(query);
    show("");
    menu(false);
    window.scrollTo(0, 0);
  }
  function join() {
    show("");
    menu(false);
    history.pushState({}, "", "/?join=1");
    register(true);
    window.scrollTo(0, 0);
  }
  function exit() {
    history.replaceState({}, "", "/");
    register(false);
    go(0);
    load();
  }
  function open(m: Member) {
    setMember(m.id);
    show("profile");
  }
  function pay(m: Member, via = "Cash") {
    setMember(m.id);
    mode(via);
    choose(m.plan);
    show("pay");
  }
  function slip(p: Payment) {
    setReceipt(p);
    show("receipt");
  }
  async function visit(m: Member) {
    if (await act({ type: "visit", member: m.id })) {
      show("");
      notify(m.name + " checked in.");
    }
  }
  const note = toast && (
    <div className="toast" role="status">
      {toast}
    </div>
  );
  if (!s)
    return (
      <div className="loading">
        <img src="/favicon.svg" alt="GymFlow" />
        <b>{loadingError || "Opening GymFlow…"}</b>
        {loadingError && (
          <button className="btn" onClick={load}>
            Try again
          </button>
        )}
      </div>
    );
  if (joining)
    return (
      <>
        <Register
          act={act}
          busy={busy}
          close={exit}
          review={(m) => {
            exit();
            open(m);
          }}
        />
        {note}
      </>
    );
  const { club: c, today: t } = s,
    m = c.members.find((x) => x.id === member),
    summary = stats(c, t),
    todayPaid = c.payments.find((x) => x.member === member && x.date === t);
  const checked = summary.visits.some((x) => x.member === member),
    due = c.members.filter((x) => x.until <= offset(t, 3)),
    reminded = c.messages.some(
      (x) => x.member === m?.id && x.date === t && x.link,
    );
  const subtitle = new Date(t).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const navItem = (title: string, i: number) => {
    const I = icons[i];
    return (
      <button
        key={i}
        aria-current={tab === i ? "page" : undefined}
        className={"navitem " + (tab === i ? "current" : "")}
        onClick={() => go(i)}
      >
        <I />
        {title}
      </button>
    );
  };
  const badge = (
    <span className="brand">
      <img alt="" src="/favicon.svg" />
      GymFlow
    </span>
  );
  const alerts = (
    <button
      className="icon alert"
      aria-label="Membership alerts"
      onClick={() => show("alerts")}
    >
      <Bell />
      {due.length > 0 && <i />}
    </button>
  );
  return (
    <>
      <div className="mobilehead">
        <button
          className="icon"
          onClick={() => menu(true)}
          aria-label="Open menu"
        >
          <Menu />
        </button>
        {badge}
        {alerts}
      </div>
      {drawer && <div className="scrim" onClick={() => menu(false)} />}
      <aside className={drawer ? "visible" : ""}>
        <div className="between">
          {badge}
          <button
            className="icon closer"
            onClick={() => menu(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <button
          className="gym"
          onClick={() => {
            menu(false);
            show("club");
          }}
        >
          <span>
            <Dumbbell size={19} />
          </span>
          <b>Iron Club</b>
          <ChevronDown size={16} />
        </button>
        <div className="cap">Workspace</div>
        <nav>{nav.slice(0, 5).map(navItem)}</nav>
        <div className="cap">Manage</div>
        <button
          className="navitem"
          onClick={() => {
            menu(false);
            show("qr");
          }}
        >
          <QrCode />
          Registration QR
        </button>
        {navItem("Settings", 5)}
        <div className="base">
          <button
            className="demo"
            onClick={() => {
              menu(false);
              show("club");
            }}
          >
            <FlaskConical size={16} />
            Demo mode
            <Info size={15} />
          </button>
          <button className="owner" onClick={() => go(5)}>
            <span className="ownerAvatar">Y</span>
            <span>
              Yogesh<small>Gym owner</small>
            </span>
            <ChevronRight size={17} />
          </button>
        </div>
      </aside>
      <main className="main">
        <div className="wrap">
          <header className="between mainhead">
            <div>
              <h1>{nav[tab]}</h1>
              <span className="today">{subtitle}</span>
            </div>
            <div className="actions">
              {alerts}
              {tab === 2 ? (
                <button className="btn dark" onClick={() => show("checkin")}>
                  <UserCheck />
                  Check in
                </button>
              ) : tab === 3 ? (
                <button className="btn dark" onClick={() => go(1, "Fees due")}>
                  <Wallet />
                  View dues
                </button>
              ) : tab === 4 || tab === 5 ? (
                <button className="btn dark" onClick={() => show("club")}>
                  <FlaskConical />
                  Demo info
                </button>
              ) : (
                <button className="btn dark add" onClick={join}>
                  <Plus />
                  Add member
                </button>
              )}
            </div>
          </header>
          {offline && (
            <p className="error">Connection interrupted. Retrying…</p>
          )}
          {tab === 0 && (
            <>
              <Hero qr={qr} join={join} show={() => show("qr")} />
              <KPIs
                s={s}
                go={(i) => (i === 3 ? go(1, "Fees due") : go(i + 1))}
              />
              <div className="overview">
                <Members s={s} open={open} all={() => go(1)} />
                <Chart s={s} />
              </div>
            </>
          )}
          {tab === 1 && (
            <Members key={filter} s={s} open={open} initial={filter} />
          )}
          {(tab === 2 || tab === 3) && (
            <Logs
              key={tab}
              s={s}
              open={open}
              visit={visit}
              billing={tab === 3}
              receipt={slip}
            />
          )}
          {tab === 4 && (
            <Messages s={s} open={open} act={act} pay={pay} busy={busy} />
          )}
          {tab === 5 && (
            <div className="settings">
              <section className="panel pad">
                <h2>Iron Club</h2>
                <p>Yogesh · Gym owner</p>
                <p>Private demo · India (IST) · INR</p>
                <button className="btn" onClick={() => show("qr")}>
                  <QrCode />
                  Registration QR
                </button>
              </section>
              <section className="panel pad">
                <h2>Membership plans</h2>
                {plans.map((p) => (
                  <div className="between settingrow" key={p.label}>
                    {p.label}
                    <b>{price(p.fee)}</b>
                  </div>
                ))}
              </section>
              <section className="panel pad">
                <h2>WhatsApp reminders</h2>
                <p>
                  Simulate fee reminders on the due date, three days before and
                  three days after.
                </p>
                <button className="btn" onClick={() => go(4)}>
                  <MessageCircle />
                  Manage reminders
                </button>
              </section>
              <section className="panel pad">
                <h2>Demo data</h2>
                <p>
                  Reset to the sample members. This removes new profiles,
                  photos, payments and visits from the demo.
                </p>
                <button className="btn danger" onClick={() => show("reset")}>
                  <RefreshCw />
                  Reset demo
                </button>
              </section>
            </div>
          )}
        </div>
      </main>
      {modal && (
        <Modal
          title={
            (
              {
                club: "About this demo",
                qr: "Registration QR",
                profile: "Member profile",
                reset: "Reset demo?",
                remove: "Delete member?",
                alerts: "Membership alerts",
                pay: "Record payment",
                receipt: "Payment receipt",
                checkin: "Member check-in",
              } as Record<string, string>
            )[modal]
          }
          close={() => {
            if (!busy) show("");
          }}
        >
          {modal === "club" && (
            <>
              <div className="inset">
                <h3>Iron Club · Private demo</h3>
                <p>
                  Try the member form, take a selfie, then record a payment and
                  check in. Open WhatsApp to preview reminders or type “report”.
                </p>
              </div>
              <p>
                Use fictional details and the sample photo. The demo stores
                registrations until you delete the member or reset the demo
                in Settings.
              </p>
              <p>
                All payments and messages are simulated. No money moves and no
                WhatsApp messages leave the app.
              </p>
              <button className="btn lime wide" onClick={join}>
                Open registration form
              </button>
            </>
          )}
          {modal === "qr" && (
            <div className="bigQR">
              {qr ? <img src={qr} alt="GymFlow QR to register" /> : <p>Use Open form to register on this device.</p>}
              <h2>Scan to join Iron Club</h2>
              <p>
                This code uses the current site address. If you are running
                locally, use Open form on this device.
              </p>
              <div className="actions centered">
                <button className="btn lime" onClick={join}>
                  Open form
                </button>
                {qr && (
                  <a href={qr} download="GymFlow-join.png" className="btn">
                    <Download />
                    Download QR
                  </a>
                )}
              </div>
            </div>
          )}
          {modal === "checkin" && (
            <Find s={s} open={open} visit={visit} busy={busy} />
          )}
          {modal === "alerts" && (
            <>
              <p>
                {summary.unpaid.length} payments pending or overdue ·{" "}
                {due.length - summary.unpaid.length} memberships expiring within
                3 days
              </p>
              <div className="findlist">
                {due.map((x) => (
                  <button
                    key={x.id}
                    className="between plain"
                    onClick={() => open(x)}
                  >
                    <Person
                      m={x}
                      detail={
                        x.until ? dateText(x.until, true) : "Awaiting payment"
                      }
                    />
                    <Status m={x} t={t} />
                  </button>
                ))}
              </div>
            </>
          )}
          {modal === "profile" && m && (
            <>
              <div className="profile between">
                <Person m={m} />
                <Status m={m} t={t} />
              </div>
              <dl>
                <dt>Mobile</dt>
                <dd>+91 {m.phone}</dd>
                <dt>Joined</dt>
                <dd>{dateText(m.joined, true)}</dd>
                <dt>Plan</dt>
                <dd>
                  {plans[m.plan].label} · {price(plans[m.plan].fee)}
                </dd>
                <dt>Valid through</dt>
                <dd>{dateText(m.until, true)}</dd>
                <dt>WhatsApp demo</dt>
                <dd>{m.wa ? "Opted in" : "Off"}</dd>
              </dl>
              <div className="actions equal">
                {todayPaid ? (
                  <button className="btn lime" onClick={() => slip(todayPaid)}>
                    <ReceiptText />
                    Receipt
                  </button>
                ) : (
                  <button className="btn lime" onClick={() => pay(m)}>
                    <Wallet />
                    {m.until ? "Renew" : "Pay fee"}
                  </button>
                )}
                <button
                  className="btn"
                  onClick={() => visit(m)}
                  disabled={busy || m.until < t || checked}
                >
                  <UserCheck />
                  {checked ? "Checked in" : "Check in"}
                </button>
              </div>
              {m.until < t && (
                <p className="note">Record payment to enable check-in.</p>
              )}
              {m.wa && m.until <= offset(t, 3) && (
                <button
                  className="btn wide"
                  disabled={busy}
                  onClick={async () => {
                    if (reminded) go(4);
                    else if (await act({ type: "remind", member: m.id })) {
                      go(4);
                      notify("Added to the demo outbox.");
                    }
                  }}
                >
                  <MessageCircle />
                  {reminded ? "View WhatsApp outbox" : "Simulate fee reminder"}
                </button>
              )}
              <button
                className="link danger delete"
                onClick={() => show("remove")}
              >
                <Trash2 size={16} />
                Delete member
              </button>
            </>
          )}
          {modal === "pay" && m && (
            <>
              <Person m={m} />
              <label>
                Membership plan
                <Select
                  label="Membership plan"
                  value={plans[plan].label}
                  items={plans.map((p) => p.label)}
                  change={(v) => choose(plans.findIndex((x) => x.label === v))}
                />
              </label>
              <div className="actions equal methods">
                {["Cash", "Online"].map((x) => (
                  <button
                    key={x}
                    className={"btn " + (method === x ? "dark" : "")}
                    onClick={() => mode(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <dl>
                <dt>Amount</dt>
                <dd>{price(plans[plan].fee)}</dd>
                <dt>Valid through</dt>
                <dd>
                  {dateText(extend(m.until > t ? m.until : t, plan), true)}
                </dd>
              </dl>
              <p>
                Demo only. This records a simulated payment and updates the
                membership.
              </p>
              <button
                className="btn lime wide"
                disabled={busy || !!todayPaid}
                onClick={async () => {
                  const r = await act({
                    type: "payment",
                    member: m.id,
                    mode: method,
                    plan,
                  });
                  if (r) slip(r.club.payments[0]);
                }}
              >
                {todayPaid
                  ? "Already paid today"
                  : method === "Cash"
                    ? "Confirm cash payment"
                    : "Simulate online payment"}
              </button>
            </>
          )}
          {modal === "receipt" && receipt && (
            <>
              <div className="inset">
                <h3>Iron Club · Demo receipt</h3>
                <p>
                  {receipt.id.slice(0, 8).toUpperCase()} ·{" "}
                  {dateText(receipt.date, true)}
                </p>
                <strong className="amount">
                  {price(plans[receipt.plan].fee)}
                </strong>
              </div>
              <dl>
                <dt>Member</dt>
                <dd>{c.members.find((x) => x.id === receipt.member)?.name}</dd>
                <dt>Member ID</dt>
                <dd>{mid(receipt.member)}</dd>
                <dt>Plan</dt>
                <dd>{plans[receipt.plan].label}</dd>
                <dt>Method</dt>
                <dd>{receipt.mode}</dd>
                <dt>Valid through</dt>
                <dd>{dateText(receipt.until, true)}</dd>
              </dl>
              <p className="note">Simulated payment · No money collected</p>
              <div className="actions equal noprint">
                <button className="btn" onClick={() => window.print()}>
                  <Printer />
                  Print
                </button>
                <button
                  className="btn lime"
                  onClick={() =>
                    open(c.members.find((x) => x.id === receipt.member)!)
                  }
                >
                  View member
                </button>
              </div>
            </>
          )}
          {(modal === "reset" || modal === "remove") && (
            <>
              <p>
                {modal === "reset"
                  ? "This will restore the initial sample data and delete all added members, photos and activity."
                  : "This removes " +
                    m?.name +
                    " and their photo, payments, visits and messages from this demo."}{" "}
                This cannot be undone.
              </p>
              <div className="actions equal">
                <button className="btn" onClick={() => show("")}>
                  Cancel
                </button>
                <button
                  className="btn dark"
                  disabled={busy}
                  onClick={async () => {
                    if (await act({ type: modal, member })) {
                      show("");
                      notify(
                        modal === "reset" ? "Demo reset." : "Member removed.",
                      );
                    }
                  }}
                >
                  Confirm {modal === "reset" ? "reset" : "deletion"}
                </button>
              </div>
            </>
          )}
          {note}
        </Modal>
      )}
      {!modal && note}
    </>
  );
}
