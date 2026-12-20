"use client";
import { useState } from "react";
import {
  Banknote,
  Check,
  CheckCheck,
  ChevronRight,
  Download,
  MessageCircle,
  Play,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import {
  dateText,
  mid,
  plans,
  price,
  stats,
  offset,
  type Snapshot,
  type Member,
  type Payment,
} from "./model";
import { matches, Pager, Person, Select, SearchBox, Avatar } from "./widgets";
import type { Act } from "./register";
type Props = {
  s: Snapshot;
  open: (m: Member) => void;
  pay: (m: Member, mode?: string) => void;
  act: Act;
  busy: boolean;
};
export function Logs({
  s,
  open,
  visit,
  receipt,
  billing,
}: {
  s: Snapshot;
  open: (m: Member) => void;
  visit: (m: Member) => void;
  receipt: (p: Payment) => void;
  billing: boolean;
}) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(billing ? "All methods" : "Today"),
    [page, setPage] = useState(0);
  const { club: c, today: t } = s,
    data = stats(c, t),
    get = (id: number) => c.members.find((m) => m.id === id)!;
  const payments = c.payments.filter(
    (p) =>
      matches(get(p.member), q) &&
      (filter === "All methods" || p.mode === filter),
  );
  const visits = c.visits.filter(
    (v) =>
      matches(get(v.member), q) && (filter !== "Today" || v.time.startsWith(t)),
  );
  const n = billing ? payments.length : visits.length,
    p = Math.max(0, Math.min(page, Math.ceil(n / 10) - 1));
  function csv() {
    const rows = billing
      ? [
          ["ID", "Name", "Date", "Method", "Amount (INR)", "Valid through"],
          ...payments.map((x) => [
            mid(x.member),
            get(x.member).name,
            x.date,
            x.mode,
            plans[x.plan].fee,
            x.until,
          ]),
        ]
      : [
          ["ID", "Name", "Check-in IST"],
          ...visits.map((x) => [mid(x.member), get(x.member).name, x.time]),
        ];
    const url = URL.createObjectURL(
      new Blob(
        [
          rows
            .map((r) =>
              r
                .map(
                  (y) =>
                    '"' +
                    String(y)
                      .replace(/^[\s=+@-]/, "'" + String(y)[0])
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = billing ? "payments.csv" : "attendance.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <>
      <section className="panel strip">
        {(billing
          ? [
              ["This month", price(data.gross)],
              ["Cash", price(data.cash)],
              ["Online", price(data.online)],
            ]
          : [
              ["Today", data.visits.length],
              ["Active members", data.activeCount],
              [
                "Available to check in",
                c.members.filter(
                  (m) =>
                    m.until >= t && !data.visits.some((v) => v.member === m.id),
                ).length,
              ],
            ]
        ).map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </section>
      <section className="panel members logs">
        <div className="between panelhead">
          <h2>{billing ? "Payment history" : "Check-in log"}</h2>
          <button className="btn small" onClick={csv}>
            <Download />
            Export CSV
          </button>
        </div>
        <div className="tools">
          <SearchBox
            value={q}
            change={(v) => {
              setQ(v);
              setPage(0);
            }}
          />
          <Select
            label="Filter records"
            value={filter}
            items={
              billing
                ? ["All methods", "Cash", "Online"]
                : ["Today", "All visits"]
            }
            change={(v) => {
              setFilter(v);
              setPage(0);
            }}
          />
        </div>
        <div className="row heading">
          <span>Member</span>
          <span>{billing ? "Method" : "Plan"}</span>
          <span>Date</span>
          <span>{billing ? "Amount" : "Time (IST)"}</span>
          <span />
        </div>
        {billing
          ? payments.slice(p * 10, p * 10 + 10).map((x) => (
              <button className="row" key={x.id} onClick={() => receipt(x)}>
                <Person m={get(x.member)} detail={dateText(x.date, true)} />
                <span>{x.mode}</span>
                <span>{dateText(x.date, true)}</span>
                <b>{price(plans[x.plan].fee)}</b>
                <ChevronRight size={16} />
              </button>
            ))
          : visits.slice(p * 10, p * 10 + 10).map((x) => (
              <button
                key={x.member + x.time}
                className="row"
                onClick={() => open(get(x.member))}
              >
                <Person
                  m={get(x.member)}
                  detail={dateText(x.time.slice(0, 10), true)}
                />
                <span>{plans[get(x.member).plan].label}</span>
                <span>{dateText(x.time.slice(0, 10), true)}</span>
                <b>{x.time.slice(-5)}</b>
                <ChevronRight size={16} />
              </button>
            ))}
        <Pager p={p} n={n} set={setPage} />
      </section>
    </>
  );
}
export function Find({
  s,
  visit,
  open,
  busy,
}: {
  s: Snapshot;
  visit: (m: Member) => void;
  open: (m: Member) => void;
  busy: boolean;
}) {
  const [q, set] = useState("");
  const list = s.club.members.filter((m) => matches(m, q));
  return (
    <>
      <SearchBox value={q} change={set} />
      <div className="findlist">
        {list.length ? (
          list.map((m) => {
            const here = s.club.visits.some(
              (v) => v.member === m.id && v.time.startsWith(s.today),
            );
            return (
              <div className="between" key={m.id}>
                <Person m={m} />
                {here ? (
                  <span className="tag Active">Checked in</span>
                ) : m.until < s.today ? (
                  <button className="btn small" onClick={() => open(m)}>
                    View dues
                  </button>
                ) : (
                  <button
                    className="btn small lime"
                    disabled={busy}
                    onClick={() => visit(m)}
                  >
                    Check in
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <p>No matching members</p>
        )}
      </div>
    </>
  );
}
export function Messages({ s, open, pay, act, busy }: Props) {
  const [text, setText] = useState(""),
    [result, set] = useState(""),
    [q, search] = useState(""),
    [count, more] = useState(10);
  const { club: c, today: t } = s,
    st = stats(c, t);
  const out = c.messages.filter((x) =>
    matches(
      c.members.find((m) => m.id === x.member)!,
      q,
    ),
  );
  function command(input: string) {
    const cmd = input.trim().toLowerCase();
    if (cmd === "report") {
      set(
        "Iron Club · " +
          dateText(t, true) +
          "\n" +
          st.activeCount +
          " active members · " +
          st.visits.length +
          " check-ins today\nThis month · " +
          price(st.gross) +
          " received\nCash " +
          price(st.cash) +
          " · Online " +
          price(st.online) +
          "\nFees due · " +
          price(st.outstanding),
      );
      return;
    }
    const arg = cmd.match(/^paid\s+(.+?)(?:\s+(\d+))?$/);
    if (!arg) {
      set("Try “report” or “paid Rahul 1500”.");
      return;
    }
    const people = c.members.filter((m) => matches(m, arg[1]));
    if (people.length !== 1) {
      set(
        people.length
          ? "Multiple matches. Use a member ID, e.g. paid " + mid(people[0].id)
          : "Member not found. Check the name or ID.",
      );
      return;
    }
    const m = people[0];
    if (arg[2] && Number(arg[2]) !== plans[m.plan].fee) {
      set(
        "Expected " +
          price(plans[m.plan].fee) +
          " for " +
          m.name +
          ". Please check the amount.",
      );
      return;
    }
    if (c.payments.some((x) => x.member === m.id && x.date === t)) {
      set("Payment already recorded today.");
      return;
    }
    set("Cash command · " + m.name + " · " + mid(m.id));
    pay(m, "Cash");
  }
  return (
    <div className="messagegrid">
      <div>
        <section className="panel pad">
          <div className="between">
            <h2>Fee reminders</h2>
            <button
              disabled={busy}
              role="switch"
              aria-checked={c.auto}
              aria-label="Automatic reminders"
              className={"switch " + (c.auto ? "on" : "")}
              onClick={() => act({ type: "auto" })}
            >
              <span />
            </button>
          </div>
          <p>
            {c.auto
              ? "Runs when the demo is open."
              : "Automatic reminders paused."}{" "}
            Only members who opted in are included.
          </p>
          <div className="schedule">
            {[
              "3 days before expiry",
              "On the expiry date",
              "3 days after expiry",
            ].map((x, i) => (
              <div key={i}>
                <i>{i + 1}</i>
                {x}
              </div>
            ))}
          </div>
          <button
            className="btn wide"
            disabled={busy}
            onClick={() => act({ type: "run" })}
          >
            <Play />
            Check reminders now
          </button>
        </section>
        <section className="panel pad">
          <h2>Owner commands</h2>
          <p>Try a WhatsApp command in this simulator.</p>
          <div className="actions">
            {["report", "paid Rahul"].map((cmd) => (
              <button
                className="btn small"
                key={cmd}
                onClick={() => {
                  setText(cmd);
                  command(cmd);
                }}
              >
                {cmd}
              </button>
            ))}
          </div>
          <form
            className="actions cmd"
            onSubmit={(e) => {
              e.preventDefault();
              command(text);
            }}
          >
            <input
              aria-label="WhatsApp command"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a command"
            />
            <button className="btn lime" aria-label="Send command">
              <Send />
            </button>
          </form>
          {result && <div className="inset report">{result}</div>}
        </section>
      </div>
      <section className="panel pad">
        <h2>WhatsApp outbox</h2>
        <p>Simulated messages only. Nothing is sent to real numbers.</p>
        <SearchBox
          value={q}
          change={(v) => {
            search(v);
            more(10);
          }}
        />
        {out.slice(0, count).map((x, i) => {
          const m = c.members.find((m) => m.id === x.member)!;
          return (
            <article key={i} className="msg">
              <div className="between">
                <button className="plain" onClick={() => open(m)}>
                  <Person m={m} />
                </button>
                <small>{dateText(x.date)}</small>
              </div>
              <div className="bubble">
                {x.body}
                {x.link &&
                  m.until <= offset(x.date, 3) &&
                  !c.payments.some(
                    (p) => p.member === m.id && p.date >= x.date,
                  ) && (
                    <button className="link" onClick={() => pay(m, "Online")}>
                      Try payment link
                    </button>
                  )}
              </div>
            </article>
          );
        })}
        {!out.length && <p>No messages found.</p>}
        {out.length > count && (
          <button className="btn wide" onClick={() => more(count + 10)}>
            Load more
          </button>
        )}
      </section>
    </div>
  );
}
