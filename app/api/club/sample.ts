import { type Club, offset, extend, plans } from "../../model";
export function sample(t: string): Club {
  const first = [
    "Aarav",
    "Priya",
    "Kabir",
    "Ananya",
    "Rohan",
    "Meera",
    "Vikram",
    "Isha",
    "Arjun",
    "Sneha",
    "Karan",
    "Kriti",
    "Aman",
    "Sanya",
    "Aditya",
    "Nisha",
    "Dev",
    "Tara",
    "Nikhil",
    "Divya",
    "Rahul",
    "Khushi",
    "Varun",
    "Neha",
    "Vijay",
    "Avni",
    "Raj",
    "Jaya",
    "Amit",
    "Riya",
    "Om",
    "Ritika",
    "Rajat",
    "Naina",
    "Yash",
    "Sonia",
    "Akhil",
    "Simran",
    "Ayaan",
    "Kavya",
    "Mihir",
    "Anjali",
  ];
  const last = [
    "Sharma",
    "Kapoor",
    "Mehta",
    "Singh",
    "Verma",
    "Rao",
    "Chauhan",
    "Patel",
    "Yadav",
    "Jain",
    "Arora",
    "Gupta",
    "Khan",
    "Bansal",
    "Kumar",
    "Saini",
    "Shah",
    "Das",
    "Saxena",
  ];
  const c: Club = {
    members: [],
    payments: [],
    visits: [],
    messages: [],
    serial: 1128,
    auto: true,
    lastRun: "",
  };
  for (let i = 0; i < 128; i++) {
    const id = c.serial - i,
      plan =
        i === 20
          ? 0
          : i < 6
            ? [0, 1, 0, 3, 2, 0][i]
            : [0, 0, 0, 1, 0, 0, 0, 2, 0, 3][i % 10];
    const joined = offset(
      t,
      -(i < 6
        ? [0, 0, 1, 1, 2, 2][i]
        : i < 17
          ? [3, 3, 5, 6, 6, 6, 8, 10, 10, 12, 13][i - 6]
          : i + 40),
    );
    const until =
      i === 1 || i === 5
        ? ""
        : i < 17
          ? extend(joined, plan)
          : offset(
              t,
              i < 30 ? -(i - 16) : i < 43 ? (i - 30) % 4 : 4 + ((i * 13) % 25),
            );
    const name =
      (i === 20
        ? "Rahul"
        : first[i % first.length] === "Rahul"
          ? "Sarthak"
          : first[i % first.length]) +
      " " +
      last[i % last.length];
    c.members.push({
      id,
      name,
      phone: "000000" + id,
      face: i < 6 ? i : undefined,
      plan,
      joined,
      until,
      wa: true,
    });
    if (until) {
      const date =
        i < 17 ? joined : offset(until, -(plans[plan].months * 30 + 1));
      c.payments.push({
        id: "DEMO" + id,
        member: id,
        date: date < joined ? joined : date,
        mode: i % 3 ? "Online" : "Cash",
        plan,
        until,
      });
    }
  }
  c.payments.sort((a, b) => b.date.localeCompare(a.date));
  const clock = new Date(Date.now() + 19800000),
    end = clock.getUTCHours() * 60 + clock.getUTCMinutes();
  [42, 56, 33, 64, 49, 54, 39, 52, 36, 67, 47, 61, 45, 58].forEach((n, i) => {
    const d = offset(t, -i),
      members = c.members.filter((m) => m.joined <= d && m.until >= d);
    for (let j = 0; j < n; j++) {
      const mins = Math.floor((i === 0 ? end : 1260) * (1 - (j / n) * 0.62));
      c.visits.push({
        member: members[(j + i * 7) % members.length].id,
        time:
          d +
          "T" +
          String(Math.floor(mins / 60)).padStart(2, "0") +
          ":" +
          String(mins % 60).padStart(2, "0"),
      });
    }
  });
  return c;
}
