import test from "node:test";
import assert from "node:assert/strict";
import { day, extend, status, stats } from "../app/model.ts";

test("renewals respect calendar months, including leap days", () => {
  assert.equal(extend("2027-01-31", 0), "2027-02-28");
  assert.equal(extend("2024-01-31", 0), "2024-02-29");
  assert.equal(extend("2024-02-29", 3), "2025-02-28");
  assert.equal(extend("2026-12-20", 1), "2027-03-20");
});

test("the reporting day changes at midnight in India", () => {
  assert.equal(day(new Date("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(day(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
});

test("status distinguishes an unpaid registration from an expired plan", () => {
  const today = "2026-12-20";
  assert.equal(status({ until: "" }, today), "Pending");
  assert.equal(status({ until: "2026-12-19" }, today), "Expired");
  assert.equal(status({ until: today }, today), "Expiring");
  assert.equal(status({ until: "2026-12-23" }, today), "Expiring");
  assert.equal(status({ until: "2026-12-24" }, today), "Active");
});

test("monthly totals, today's check-ins and outstanding fees use different periods", () => {
  const club = {
    members: [
      { id: 1, plan: 0, until: "2026-12-20" },
      { id: 2, plan: 1, until: "" },
      { id: 3, plan: 0, until: "2026-12-18" },
      { id: 4, plan: 1, until: "2027-03-01" },
    ],
    payments: [
      { date: "2026-11-18", member: 3, plan: 0, mode: "Cash" },
      { date: "2026-12-01", member: 4, plan: 1, mode: "Online" },
      { date: "2026-12-02", member: 1, plan: 0, mode: "Cash" },
    ],
    visits: [
      { time: "2026-12-19T15:30", member: 4 },
      { time: "2026-12-20T12:30", member: 1 },
    ],
  };
  const result = stats(club, "2026-12-20");
  assert.equal(result.activeCount, 2);
  assert.equal(result.outstanding, 5500);
  assert.equal(result.cash, 1500);
  assert.equal(result.online, 4000);
  assert.equal(result.gross, 5500);
  assert.deepEqual(result.visits, [club.visits[1]]);
  assert.deepEqual(result.unpaid.map(m => m.id), [2, 3]);
});
