import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { sample } from "./sample";
import {
  type Club,
  type Member,
  day,
  plans,
  price,
  dateText,
  offset,
  extend,
  mid,
} from "../../model";
import { z } from "zod";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const json = (x: unknown, status = 200) =>
  Response.json(x, { headers, status });
const fail = (error: string, n = 400) => json({ error }, n);
const owner = async () =>
  (await getChatGPTUser())?.userId ||
  (process.env.NODE_ENV === "development" ? "preview" : "");
const message = (c: Club, m: Member, body: string, link = false) => {
  if (m.wa) c.messages.unshift({ member: m.id, date: day(), body, link });
};
function run(c: Club, t: string) {
  for (const m of c.members) {
    if (!m.until || !m.wa) continue;
    const n = [3, 0, -3].find((d) => offset(t, d) === m.until);
    if (n === undefined) continue;
    const body =
      "Hi " +
      m.name.split(" ")[0] +
      ", your Iron Club membership " +
      (n === 3
        ? "expires in 3 days"
        : n === 0
          ? "expires today"
          : "expired 3 days ago") +
      ". Renew for " +
      price(plans[m.plan].fee) +
      " to keep training.";
    if (
      !c.messages.some(
        (x) => x.member === m.id && x.date === t && x.body === body,
      )
    )
      message(c, m, body, true);
  }
  c.lastRun = t;
}
async function read(id: string, t: string) {
  const db = env.DB!;
  const query = db
    .prepare("SELECT revision,payload FROM studios WHERE owner=?")
    .bind(id);
  let row = await query.first<{ revision: number; payload: string }>();
  if (!row) {
    const c = sample(t);
    run(c, t);
    await db
      .prepare(
        "INSERT OR IGNORE INTO studios(owner,revision,payload) VALUES(?,0,?)",
      )
      .bind(id, JSON.stringify(c))
      .run();
    row = await query.first<{ revision: number; payload: string }>();
  }
  return {
    club: JSON.parse(row!.payload) as Club,
    revision: row!.revision,
    today: t,
  };
}
async function save(id: string, c: Club, rev: number) {
  const result = await env
    .DB!.prepare(
      "UPDATE studios SET revision=revision+1,payload=? WHERE owner=? AND revision=?",
    )
    .bind(JSON.stringify(c), id, rev)
    .run();
  return result.meta.changes === 1;
}
export async function GET(req: Request) {
  const id = await owner();
  if (!id) return fail("Sign in to your private demo first.", 401);
  const params = new URL(req.url).searchParams,
    photo = params.get("photo");
  if (photo) {
    if (!/^[a-f0-9-]{36}$/.test(photo)) return fail("Invalid photo");
    const pic = await env.BUCKET!.get(id + "/" + photo);
    if (!pic) return fail("Photo unavailable", 404);
    return new Response(pic.body, {
      headers: {
        ...headers,
        "Content-Type": "image/jpeg",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const t = day();
  if (params.get("since")) {
    const row = await env
      .DB!.prepare("SELECT revision FROM studios WHERE owner=?")
      .bind(id)
      .first<{ revision: number }>();
    if (row && params.get("since") === row.revision + "_" + t)
      return new Response(null, { status: 204, headers });
  }
  const s = await read(id, t);
  if (s.club.auto && s.club.lastRun !== t) {
    run(s.club, t);
    if (await save(id, s.club, s.revision)) s.revision++;
    else return json(await read(id, t));
  }
  return json(s);
}
const details = z.object({
  name: z.string().trim().min(2).max(60),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  plan: z.number().int().min(0).max(3),
  wa: z.boolean(),
  consent: z.literal(true),
  photo: z
    .string()
    .max(240000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/),
});
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Invalid request");
  const id = await owner();
  if (!id) return fail("Sign in to your private demo first.", 401);
  const raw = await req.text();
  if (raw.length > 260000) return fail("Please choose a smaller photo.");
  const a = JSON.parse(raw);
  const t = day(),
    s = await read(id, t),
    c = s.club;
  const conflict = () =>
    fail("The dashboard has changed. Review it and try again.", 409);
  if (a.type !== "register" && s.revision !== a.rev) return conflict();
  let created: string | undefined,
    remove: string[] = [];
  if (a.type === "register") {
    const data = details.safeParse(a);
    if (!data.success) return fail("Check your details, photo and consent.");
    if (c.members.some((m) => m.phone === a.phone))
      return fail("This number is registered. Please use another test number.");
    if (c.members.length >= 350)
      return fail(
        "Demo limit reached. Remove a test member or reset the demo.",
      );
    const { name, phone, plan, wa, photo } = data.data;
    created = crypto.randomUUID();
    const bytes = Uint8Array.from(atob(photo.split(",")[1]), (x) =>
      x.charCodeAt(0),
    );
    if (bytes.length < 200) return fail("Please take a new photo.");
    await env.BUCKET!.put(id + "/" + created, bytes, {
      httpMetadata: { contentType: "image/jpeg" },
    });
    const m = {
      id: ++c.serial,
      name,
      phone,
      plan,
      wa,
      photo: created,
      joined: t,
      until: "",
    };
    c.members.unshift(m);
    message(
      c,
      m,
      "Welcome to Iron Club, " +
        name +
        "! Your ID is " +
        mid(m.id) +
        ". Your " +
        plans[plan].label.toLowerCase() +
        " plan is pending payment of " +
        price(plans[plan].fee) +
        ".",
      true,
    );
  } else if (a.type === "reset") {
    remove = c.members.flatMap((m) => (m.photo ? [id + "/" + m.photo] : []));
    s.club = sample(t);
    run(s.club, t);
  } else if (a.type === "auto") {
    c.auto = !c.auto;
    if (c.auto) run(c, t);
  } else if (a.type === "run") run(c, t);
  else {
    const m = c.members.find((x) => x.id === a.member);
    if (!m) return fail("Choose an existing member.");
    if (a.type === "payment") {
      if (
        !["Cash", "Online"].includes(a.mode) ||
        !Number.isInteger(a.plan) ||
        !plans[a.plan]
      )
        return fail("Check the plan and method.");
      if (c.payments.some((p) => p.member === m.id && p.date === t))
        return fail("A payment was already recorded today.");
      m.plan = a.plan;
      m.until = extend(m.until > t ? m.until : t, m.plan);
      c.payments.unshift({
        id: crypto.randomUUID(),
        date: t,
        mode: a.mode,
        plan: m.plan,
        member: m.id,
        until: m.until,
      });
      message(
        c,
        m,
        "Payment received • " +
          price(plans[m.plan].fee) +
          " via " +
          a.mode +
          ". Membership valid through " +
          dateText(m.until, true) +
          ". Thank you, " +
          m.name +
          "!",
      );
    } else if (a.type === "visit") {
      if (m.until < t) return fail("Activate the membership first.");
      if (c.visits.some((v) => v.member === m.id && v.time.startsWith(t)))
        return fail("Already checked in today.");
      c.visits.unshift({
        member: m.id,
        time: new Date(Date.now() + 19800000).toISOString().slice(0, 16),
      });
    } else if (a.type === "remove") {
      if (m.photo) remove = [id + "/" + m.photo];
      c.members = c.members.filter((x) => x.id !== m.id);
      c.messages = c.messages.filter((x) => x.member !== m.id);
      c.visits = c.visits.filter((x) => x.member !== m.id);
      c.payments = c.payments.filter((x) => x.member !== m.id);
    } else if (a.type === "remind") {
      if (!m.wa || m.until > offset(t, 3))
        return fail("This member is not due for a reminder.");
      if (c.messages.some((x) => x.member === m.id && x.date === t && x.link))
        return fail("A reminder is already in the outbox today.");
      message(
        c,
        m,
        "Hi " +
          m.name +
          ", your " +
          plans[m.plan].label.toLowerCase() +
          " fee of " +
          price(plans[m.plan].fee) +
          " is due at Iron Club.",
        true,
      );
    } else return fail("Unknown action.");
  }
  if (!(await save(id, s.club, s.revision))) {
    if (created) await env.BUCKET!.delete(id + "/" + created);
    return conflict();
  }
  if (remove.length) await env.BUCKET!.delete(remove);
  return json({ ...s, revision: s.revision + 1 });
}
