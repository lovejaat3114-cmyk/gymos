import { useState } from "react";

// ── Design Tokens ─────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0C",
  surface: "#131316",
  card: "#1A1A1F",
  border: "#25252D",
  accent: "#C8F135",       // electric lime — owner power, not member motivation
  accentDark: "#2A3A0A",
  blue: "#4F8EF7",
  blueDark: "#1A2A50",
  red: "#F75555",
  redDark: "#3A1010",
  orange: "#F7A535",
  orangeDark: "#3A2A0A",
  green: "#35F7A5",
  greenDark: "#0A3A25",
  text: "#EEEEF5",
  sub: "#7A7A90",
  dim: "#45455A",
};

// ── Seed Data ─────────────────────────────────────────────────────────────────
const SEED_MEMBERS = [
  { id: 1, name: "Sarah Johnson",   phone: "555-0101", plan: "Premium", status: "active",   joined: "Jan 12, 2025", nextBill: "Jul 12, 2026", paid: true,  amount: 79 },
  { id: 2, name: "Marcus Lee",      phone: "555-0102", plan: "Basic",   status: "active",   joined: "Mar 5, 2025",  nextBill: "Jul 5, 2026",  paid: true,  amount: 39 },
  { id: 3, name: "Priya Sharma",    phone: "555-0103", plan: "Premium", status: "expired",  joined: "Sep 1, 2024",  nextBill: "Jun 1, 2026",  paid: false, amount: 79 },
  { id: 4, name: "Jake Torres",     phone: "555-0104", plan: "Basic",   status: "active",   joined: "Feb 20, 2025", nextBill: "Jul 20, 2026", paid: true,  amount: 39 },
  { id: 5, name: "Amelia Chen",     phone: "555-0105", plan: "Annual",  status: "active",   joined: "Dec 10, 2024", nextBill: "Dec 10, 2026", paid: true,  amount: 399 },
  { id: 6, name: "Devon Williams",  phone: "555-0106", plan: "Basic",   status: "inactive", joined: "May 3, 2025",  nextBill: "—",            paid: false, amount: 0 },
];

const PLANS = [
  { name: "Basic",   price: 39,  color: C.blue,   features: ["Gym access", "Locker room"] },
  { name: "Premium", price: 79,  color: C.accent,  features: ["Gym access", "All classes", "Locker room", "Guest passes"] },
  { name: "Annual",  price: 399, color: C.orange,  features: ["Everything in Premium", "12 months prepaid", "Free PT session"] },
];

const SEED_CLASSES = [
  { id: 1, name: "HIIT Blast",       trainer: "Coach Dana",  day: "Mon", time: "7:00 AM",  spots: 15, enrolled: 12, color: C.red },
  { id: 2, name: "Yoga Flow",        trainer: "Instructor Mia", day: "Mon", time: "6:00 PM", spots: 20, enrolled: 18, color: C.blue },
  { id: 3, name: "Spin Cycle",       trainer: "Coach Rex",   day: "Tue", time: "6:00 AM",  spots: 12, enrolled: 12, color: C.orange },
  { id: 4, name: "Strength Circuit", trainer: "Coach Dana",  day: "Wed", time: "7:00 AM",  spots: 10, enrolled: 7,  color: C.accent },
  { id: 5, name: "Pilates Core",     trainer: "Instructor Mia", day: "Thu", time: "9:00 AM", spots: 15, enrolled: 10, color: C.green },
  { id: 6, name: "Boxing Basics",    trainer: "Coach Rex",   day: "Fri", time: "5:30 PM",  spots: 12, enrolled: 9,  color: C.red },
  { id: 7, name: "Weekend Flow",     trainer: "Instructor Mia", day: "Sat", time: "10:00 AM", spots: 20, enrolled: 14, color: C.blue },
];

const DAYS_ORDER = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

// ── Shared UI ─────────────────────────────────────────────────────────────────
function Card({ children, style = {}, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 14, padding: 16, cursor: onClick ? "pointer" : "default", ...style
    }}>{children}</div>
  );
}

function Pill({ label, color = C.accent, bg }) {
  return (
    <span style={{
      background: bg || color + "22", color, fontSize: 11, fontWeight: 800,
      padding: "3px 9px", borderRadius: 20, letterSpacing: 0.4,
    }}>{label}</span>
  );
}

function Btn({ children, onClick, variant = "primary", style = {}, small = false }) {
  const base = {
    border: "none", borderRadius: 10, fontWeight: 800, cursor: "pointer",
    fontFamily: "inherit", transition: "opacity .15s",
    padding: small ? "7px 14px" : "12px 18px",
    fontSize: small ? 12 : 14,
  };
  const v = {
    primary: { background: C.accent, color: "#0A0A0C" },
    ghost:   { background: "transparent", color: C.accent, border: `1px solid ${C.accentDark}` },
    danger:  { background: C.redDark, color: C.red, border: `1px solid ${C.red}33` },
    blue:    { background: C.blueDark, color: C.blue, border: `1px solid ${C.blue}33` },
    success: { background: C.greenDark, color: C.green, border: `1px solid ${C.green}33` },
  };
  return <button onClick={onClick} style={{ ...base, ...v[variant], ...style }}>{children}</button>;
}

function StatCard({ icon, label, value, sub, color = C.accent }) {
  return (
    <Card style={{ flex: 1 }}>
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontSize: 26, fontWeight: 900, color, marginTop: 6, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: C.sub, marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: C.dim, marginTop: 2 }}>{sub}</div>}
    </Card>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "#000000CC", zIndex: 200,
      display: "flex", alignItems: "flex-end", justifyContent: "center"
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: C.card, borderRadius: "20px 20px 0 0", border: `1px solid ${C.border}`,
        width: "100%", maxWidth: 430, maxHeight: "85vh", overflowY: "auto",
        padding: "20px 20px 40px"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div style={{ fontWeight: 900, fontSize: 18, color: C.text }}>{title}</div>
          <button onClick={onClose} style={{ background: C.border, border: "none", color: C.sub, width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 18, fontFamily: "inherit" }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 12, color: C.sub, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>{label}</div>}
      <input {...props} style={{
        width: "100%", boxSizing: "border-box", background: C.surface,
        border: `1px solid ${C.border}`, borderRadius: 10, color: C.text,
        padding: "11px 14px", fontSize: 14, fontFamily: "inherit", ...props.style
      }} />
    </div>
  );
}

function Select({ label, children, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 12, color: C.sub, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>{label}</div>}
      <select {...props} style={{
        width: "100%", background: C.surface, border: `1px solid ${C.border}`,
        borderRadius: 10, color: C.text, padding: "11px 14px", fontSize: 14, fontFamily: "inherit"
      }}>{children}</select>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ members, classes, payments }) {
  const active = members.filter(m => m.status === "active").length;
  const overdue = members.filter(m => !m.paid && m.status !== "inactive").length;
  const monthRevenue = members.filter(m => m.paid).reduce((a, m) => a + m.amount, 0);
  const todayDay = DAYS_ORDER[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const todayClasses = classes.filter(c => c.day === todayDay);
  const fullClasses = classes.filter(c => c.enrolled >= c.spots).length;

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: C.sub }}>Good morning 👋</div>
        <div style={{ fontSize: 26, fontWeight: 900, color: C.text, lineHeight: 1.15 }}>
          Your gym, <span style={{ color: C.accent }}>at a glance</span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <StatCard icon="👥" label="Active Members" value={active} sub={`${members.length} total`} color={C.accent} />
        <StatCard icon="💰" label="Monthly Revenue" value={`$${monthRevenue}`} sub={`${overdue} overdue`} color={C.green} />
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 22 }}>
        <StatCard icon="⚠️" label="Overdue Payments" value={overdue} color={overdue > 0 ? C.red : C.green} />
        <StatCard icon="🏋️" label="Classes Today" value={todayClasses.length} sub={`${fullClasses} full`} color={C.blue} />
      </div>

      {/* Overdue members */}
      {overdue > 0 && (
        <>
          <div style={{ fontSize: 12, color: C.red, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>⚠️ Overdue Payments</div>
          {members.filter(m => !m.paid && m.status !== "inactive").map(m => (
            <Card key={m.id} style={{ marginBottom: 10, borderColor: C.red + "44" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800, color: C.text }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{m.plan} · Due {m.nextBill}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 900, color: C.red }}>${m.amount}</div>
                  <Pill label="OVERDUE" color={C.red} />
                </div>
              </div>
            </Card>
          ))}
        </>
      )}

      {/* Today's classes */}
      <div style={{ fontSize: 12, color: C.sub, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 8 }}>Today's Classes</div>
      {todayClasses.length === 0 ? (
        <Card><div style={{ color: C.dim, fontSize: 13, textAlign: "center", padding: 8 }}>No classes scheduled today.</div></Card>
      ) : todayClasses.map(cls => (
        <Card key={cls.id} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 800, color: C.text }}>{cls.name}</div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{cls.time} · {cls.trainer}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: cls.enrolled >= cls.spots ? C.red : C.accent }}>
                {cls.enrolled}/{cls.spots}
              </div>
              <div style={{ fontSize: 11, color: C.dim }}>spots</div>
            </div>
          </div>
          {/* Capacity bar */}
          <div style={{ marginTop: 10, background: C.border, borderRadius: 4, height: 4 }}>
            <div style={{
              width: `${(cls.enrolled / cls.spots) * 100}%`,
              background: cls.enrolled >= cls.spots ? C.red : cls.color,
              borderRadius: 4, height: 4, transition: "width .4s"
            }} />
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── Members ───────────────────────────────────────────────────────────────────
function Members({ members, setMembers }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", plan: "Basic" });

  const filtered = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
    const matchFilter = filter === "all" || m.status === filter || (filter === "overdue" && !m.paid && m.status !== "inactive");
    return matchSearch && matchFilter;
  });

  const statusColor = { active: C.green, expired: C.red, inactive: C.dim };
  const planColor = { Basic: C.blue, Premium: C.accent, Annual: C.orange };

  const addMember = () => {
    if (!form.name) return;
    const plan = PLANS.find(p => p.name === form.plan);
    setMembers(ms => [...ms, {
      id: Date.now(), name: form.name, phone: form.phone, plan: form.plan,
      status: "active", joined: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      nextBill: "Jul 22, 2027", paid: false, amount: plan.price
    }]);
    setForm({ name: "", phone: "", plan: "Basic" });
    setShowAdd(false);
  };

  const markPaid = (id) => setMembers(ms => ms.map(m => m.id === id ? { ...m, paid: true } : m));
  const toggleStatus = (id) => setMembers(ms => ms.map(m => m.id === id ? { ...m, status: m.status === "active" ? "inactive" : "active" } : m));

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Members</div>
        <Btn small onClick={() => setShowAdd(true)}>+ Add Member</Btn>
      </div>

      <input
        value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search by name or phone…"
        style={{
          width: "100%", boxSizing: "border-box", background: C.card,
          border: `1px solid ${C.border}`, borderRadius: 12, color: C.text,
          padding: "11px 16px", fontSize: 14, fontFamily: "inherit", marginBottom: 12
        }}
      />

      <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
        {["all","active","expired","inactive","overdue"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            whiteSpace: "nowrap", padding: "6px 14px", borderRadius: 20, border: "none",
            background: filter === f ? C.accent : C.card,
            color: filter === f ? "#0A0A0C" : C.sub,
            fontWeight: 800, fontSize: 11, cursor: "pointer", fontFamily: "inherit",
            textTransform: "capitalize"
          }}>{f}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><div style={{ color: C.dim, textAlign: "center", padding: 12, fontSize: 14 }}>No members found.</div></Card>
      ) : filtered.map(m => (
        <Card key={m.id} style={{ marginBottom: 10 }} onClick={() => setSelected(selected?.id === m.id ? null : m)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontWeight: 800, color: C.text, fontSize: 15 }}>{m.name}</div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{m.phone}</div>
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <Pill label={m.plan} color={planColor[m.plan] || C.blue} />
                <Pill label={m.status.toUpperCase()} color={statusColor[m.status]} />
                {!m.paid && m.status !== "inactive" && <Pill label="OVERDUE" color={C.red} />}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 900, color: m.amount > 0 ? C.text : C.dim }}>${m.amount}<span style={{ fontSize: 11, color: C.sub }}>/mo</span></div>
              <div style={{ fontSize: 11, color: C.dim, marginTop: 2 }}>Since {m.joined}</div>
            </div>
          </div>

          {selected?.id === m.id && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 12, color: C.sub, marginBottom: 4 }}>Next billing: <span style={{ color: C.text }}>{m.nextBill}</span></div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                {!m.paid && m.status !== "inactive" && (
                  <Btn small variant="success" onClick={e => { e.stopPropagation(); markPaid(m.id); }}>✓ Mark Paid</Btn>
                )}
                <Btn small variant={m.status === "active" ? "danger" : "blue"} onClick={e => { e.stopPropagation(); toggleStatus(m.id); }}>
                  {m.status === "active" ? "Deactivate" : "Reactivate"}
                </Btn>
              </div>
            </div>
          )}
        </Card>
      ))}

      {showAdd && (
        <Modal title="Add New Member" onClose={() => setShowAdd(false)}>
          <Input label="FULL NAME" placeholder="e.g. Alex Smith" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <Input label="PHONE" placeholder="555-0100" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          <Select label="MEMBERSHIP PLAN" value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}>
            {PLANS.map(p => <option key={p.name} value={p.name}>{p.name} — ${p.price}/mo</option>)}
          </Select>
          <Btn onClick={addMember} style={{ width: "100%" }}>Add Member</Btn>
        </Modal>
      )}
    </div>
  );
}

// ── Classes ───────────────────────────────────────────────────────────────────
function Classes({ classes, setClasses }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", trainer: "", day: "Mon", time: "7:00 AM", spots: 15 });

  const addClass = () => {
    if (!form.name) return;
    const colors = [C.accent, C.blue, C.orange, C.green, C.red];
    setClasses(cs => [...cs, {
      id: Date.now(), ...form, spots: Number(form.spots), enrolled: 0,
      color: colors[cs.length % colors.length]
    }]);
    setForm({ name: "", trainer: "", day: "Mon", time: "7:00 AM", spots: 15 });
    setShowAdd(false);
  };

  const adjustEnrolled = (id, delta) => {
    setClasses(cs => cs.map(c => c.id === id ? { ...c, enrolled: Math.max(0, Math.min(c.spots, c.enrolled + delta)) } : c));
  };

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Classes</div>
        <Btn small onClick={() => setShowAdd(true)}>+ Add Class</Btn>
      </div>

      {DAYS_ORDER.map(day => {
        const dayCls = classes.filter(c => c.day === day);
        if (dayCls.length === 0) return null;
        return (
          <div key={day} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: C.sub, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>{day}</div>
            {dayCls.map(cls => {
              const pct = cls.enrolled / cls.spots;
              const isFull = cls.enrolled >= cls.spots;
              return (
                <Card key={cls.id} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: cls.color, flexShrink: 0 }} />
                        <div style={{ fontWeight: 800, color: C.text }}>{cls.name}</div>
                      </div>
                      <div style={{ fontSize: 12, color: C.sub, marginTop: 4 }}>{cls.time} · {cls.trainer}</div>
                      <div style={{ marginTop: 10, background: C.border, borderRadius: 4, height: 5 }}>
                        <div style={{
                          width: `${pct * 100}%`, background: isFull ? C.red : cls.color,
                          borderRadius: 4, height: 5, transition: "width .3s"
                        }} />
                      </div>
                    </div>
                    <div style={{ textAlign: "right", marginLeft: 14 }}>
                      <div style={{ fontWeight: 900, color: isFull ? C.red : C.text, fontSize: 16 }}>{cls.enrolled}<span style={{ color: C.dim, fontWeight: 400 }}>/{cls.spots}</span></div>
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        <button onClick={() => adjustEnrolled(cls.id, -1)} style={{ width: 28, height: 28, borderRadius: 8, background: C.surface, border: `1px solid ${C.border}`, color: C.sub, cursor: "pointer", fontSize: 16, fontFamily: "inherit" }}>−</button>
                        <button onClick={() => adjustEnrolled(cls.id, 1)} disabled={isFull} style={{ width: 28, height: 28, borderRadius: 8, background: isFull ? C.surface : C.accentDark, border: `1px solid ${isFull ? C.border : C.accent}`, color: isFull ? C.dim : C.accent, cursor: isFull ? "not-allowed" : "pointer", fontSize: 16, fontFamily: "inherit" }}>+</button>
                      </div>
                    </div>
                  </div>
                  {isFull && <Pill label="FULL" color={C.red} />}
                </Card>
              );
            })}
          </div>
        );
      })}

      {showAdd && (
        <Modal title="Add New Class" onClose={() => setShowAdd(false)}>
          <Input label="CLASS NAME" placeholder="e.g. Power Yoga" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <Input label="TRAINER" placeholder="e.g. Coach Sam" value={form.trainer} onChange={e => setForm(f => ({ ...f, trainer: e.target.value }))} />
          <Select label="DAY" value={form.day} onChange={e => setForm(f => ({ ...f, day: e.target.value }))}>
            {DAYS_ORDER.map(d => <option key={d}>{d}</option>)}
          </Select>
          <Input label="TIME" placeholder="e.g. 7:00 AM" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
          <Input label="TOTAL SPOTS" type="number" value={form.spots} onChange={e => setForm(f => ({ ...f, spots: e.target.value }))} />
          <Btn onClick={addClass} style={{ width: "100%" }}>Add Class</Btn>
        </Modal>
      )}
    </div>
  );
}

// ── Billing ───────────────────────────────────────────────────────────────────
function Billing({ members, setMembers }) {
  const paid = members.filter(m => m.paid && m.amount > 0);
  const overdue = members.filter(m => !m.paid && m.status !== "inactive");
  const totalCollected = paid.reduce((a, m) => a + m.amount, 0);
  const totalPending = overdue.reduce((a, m) => a + m.amount, 0);

  const planRevenue = PLANS.map(p => ({
    ...p,
    count: members.filter(m => m.plan === p.name && m.status === "active").length,
    revenue: members.filter(m => m.plan === p.name && m.paid).reduce((a, m) => a + m.amount, 0),
  }));

  const markPaid = (id) => setMembers(ms => ms.map(m => m.id === id ? { ...m, paid: true } : m));

  const maxRev = Math.max(...planRevenue.map(p => p.revenue), 1);

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: C.text, marginBottom: 20 }}>Billing & Revenue</div>

      {/* Summary */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <Card style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 800, letterSpacing: 0.8, textTransform: "uppercase" }}>Collected</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: C.green, marginTop: 6 }}>${totalCollected}</div>
          <div style={{ fontSize: 11, color: C.dim }}>{paid.length} members</div>
        </Card>
        <Card style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 800, letterSpacing: 0.8, textTransform: "uppercase" }}>Pending</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: totalPending > 0 ? C.red : C.dim, marginTop: 6 }}>${totalPending}</div>
          <div style={{ fontSize: 11, color: C.dim }}>{overdue.length} overdue</div>
        </Card>
      </div>

      {/* Plan breakdown */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, color: C.sub, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 14 }}>Revenue by Plan</div>
        {planRevenue.map(p => (
          <div key={p.name} style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{p.name}</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: p.color }}>${p.revenue}</div>
            </div>
            <div style={{ background: C.border, borderRadius: 4, height: 6 }}>
              <div style={{
                width: `${(p.revenue / maxRev) * 100}%`, background: p.color,
                borderRadius: 4, height: 6, transition: "width .4s"
              }} />
            </div>
            <div style={{ fontSize: 11, color: C.dim, marginTop: 4 }}>{p.count} active members · ${p.price}/mo each</div>
          </div>
        ))}
      </Card>

      {/* Overdue list */}
      {overdue.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: C.red, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>Overdue Payments</div>
          {overdue.map(m => (
            <Card key={m.id} style={{ marginBottom: 10, borderColor: C.red + "44" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 800, color: C.text }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{m.plan} · Due {m.nextBill}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ fontWeight: 900, color: C.red }}>${m.amount}</div>
                  <Btn small variant="success" onClick={() => markPaid(m.id)}>Paid ✓</Btn>
                </div>
              </div>
            </Card>
          ))}
        </>
      )}

      {/* Paid list */}
      <div style={{ fontSize: 12, color: C.sub, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 8 }}>Paid This Month</div>
      {paid.map(m => (
        <Card key={m.id} style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700, color: C.text }}>{m.name}</div>
              <div style={{ fontSize: 12, color: C.sub }}>{m.plan}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ fontWeight: 900, color: C.green }}>${m.amount}</div>
              <Pill label="PAID" color={C.green} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── Holiday Notifications ─────────────────────────────────────────────────────
const SEED_HOLIDAYS = [
  { id: 1, date: "2026-08-15", title: "Independence Day", message: "🇮🇳 Gym will be CLOSED on 15th August for Independence Day. Happy Independence Day to all our members!", sent: true },
  { id: 2, date: "2026-10-02", title: "Gandhi Jayanti", message: "🙏 Gym will be CLOSED on 2nd October for Gandhi Jayanti. We will reopen on 3rd October.", sent: false },
];

function Holidays({ holidays, setHolidays }) {
  const [showAdd, setShowAdd] = useState(false);
  const [preview, setPreview] = useState(null);
  const [form, setForm] = useState({ date: "", title: "", message: "" });
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const addHoliday = () => {
    if (!form.date || !form.title) return;
    setHolidays(h => [...h, {
      id: Date.now(), date: form.date, title: form.title,
      message: form.message || `🔒 Gym will be CLOSED on ${new Date(form.date).toLocaleDateString("en-US", { day: "numeric", month: "long" })} for ${form.title}. See you soon!`,
      sent: false
    }]);
    setForm({ date: "", title: "", message: "" });
    setShowAdd(false);
  };

  const sendNotification = (id) => {
    setHolidays(h => h.map(x => x.id === id ? { ...x, sent: true } : x));
    showToast("✅ Notification sent to all active members!");
  };

  const deleteHoliday = (id) => {
    setHolidays(h => h.filter(x => x.id !== id));
  };

  const upcoming = holidays.filter(h => new Date(h.date) >= new Date()).sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = holidays.filter(h => new Date(h.date) < new Date()).sort((a, b) => new Date(b.date) - new Date(a.date));

  const fmtDate = (d) => new Date(d).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 70, left: "50%", transform: "translateX(-50%)",
          background: C.greenDark, border: `1px solid ${C.green}`, color: C.green,
          borderRadius: 12, padding: "12px 20px", fontWeight: 800, fontSize: 14,
          zIndex: 300, whiteSpace: "nowrap", boxShadow: "0 4px 20px #000A"
        }}>{toast}</div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Holiday Alerts</div>
          <div style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>Notify members when gym is closed</div>
        </div>
        <Btn small onClick={() => setShowAdd(true)}>+ Add Holiday</Btn>
      </div>

      {/* How it works banner */}
      <Card style={{ marginBottom: 20, marginTop: 16, background: C.accentDark, borderColor: C.accent + "44" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ fontSize: 28 }}>🔔</div>
          <div>
            <div style={{ fontWeight: 800, color: C.accent, fontSize: 14 }}>How it works</div>
            <div style={{ fontSize: 12, color: C.sub, marginTop: 4, lineHeight: 1.6 }}>
              Schedule a holiday → write a message → tap <b style={{ color: C.text }}>Send Notification</b> to alert all active members about gym closure.
            </div>
          </div>
        </div>
      </Card>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: C.accent, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Upcoming Holidays</div>
          {upcoming.map(h => (
            <Card key={h.id} style={{ marginBottom: 12, borderColor: h.sent ? C.green + "44" : C.orange + "44" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 900, color: C.text, fontSize: 16 }}>{h.title}</div>
                    {h.sent
                      ? <Pill label="SENT ✓" color={C.green} />
                      : <Pill label="PENDING" color={C.orange} />}
                  </div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 4 }}>📅 {fmtDate(h.date)}</div>
                </div>
              </div>

              {/* Message preview */}
              <div style={{
                background: C.surface, borderRadius: 10, padding: "10px 12px",
                fontSize: 13, color: C.sub, lineHeight: 1.6, marginBottom: 12,
                borderLeft: `3px solid ${h.sent ? C.green : C.orange}`
              }}>
                {h.message}
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {!h.sent && (
                  <Btn small variant="primary" onClick={() => sendNotification(h.id)}>
                    🔔 Send Notification
                  </Btn>
                )}
                <Btn small variant="ghost" onClick={() => setPreview(h)}>Preview</Btn>
                <Btn small variant="danger" onClick={() => deleteHoliday(h.id)}>Delete</Btn>
              </div>
            </Card>
          ))}
        </>
      )}

      {upcoming.length === 0 && (
        <Card style={{ marginBottom: 16, textAlign: "center" }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
          <div style={{ color: C.sub, fontSize: 14 }}>No upcoming holidays scheduled.</div>
          <div style={{ color: C.dim, fontSize: 12, marginTop: 4 }}>Add one to notify your members in advance.</div>
        </Card>
      )}

      {/* Past holidays */}
      {past.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: C.dim, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 8 }}>Past Holidays</div>
          {past.map(h => (
            <Card key={h.id} style={{ marginBottom: 10, opacity: 0.6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, color: C.text }}>{h.title}</div>
                  <div style={{ fontSize: 12, color: C.dim }}>{fmtDate(h.date)}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {h.sent ? <Pill label="SENT" color={C.green} /> : <Pill label="NOT SENT" color={C.dim} />}
                  <button onClick={() => deleteHoliday(h.id)} style={{ background: "none", border: "none", color: C.dim, cursor: "pointer", fontSize: 16 }}>×</button>
                </div>
              </div>
            </Card>
          ))}
        </>
      )}

      {/* Add modal */}
      {showAdd && (
        <Modal title="Schedule Holiday" onClose={() => setShowAdd(false)}>
          <Input
            label="HOLIDAY DATE"
            type="date"
            value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
          />
          <Input
            label="HOLIDAY NAME"
            placeholder="e.g. Diwali, New Year, Holi…"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          />
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: C.sub, fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>NOTIFICATION MESSAGE</div>
            <textarea
              value={form.message}
              onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
              placeholder={`e.g. 🔒 Gym closed on ${form.date ? new Date(form.date).toLocaleDateString("en-US", { day: "numeric", month: "long" }) : "this date"} for ${form.title || "the holiday"}. See you soon!`}
              rows={4}
              style={{
                width: "100%", boxSizing: "border-box", background: C.surface,
                border: `1px solid ${C.border}`, borderRadius: 10, color: C.text,
                padding: "11px 14px", fontSize: 13, fontFamily: "inherit", resize: "vertical", lineHeight: 1.6
              }}
            />
            <div style={{ fontSize: 11, color: C.dim, marginTop: 4 }}>Leave blank to auto-generate message.</div>
          </div>
          <Btn onClick={addHoliday} style={{ width: "100%" }}>Schedule Holiday</Btn>
        </Modal>
      )}

      {/* Preview modal — what members will see */}
      {preview && (
        <Modal title="Member Notification Preview" onClose={() => setPreview(null)}>
          <div style={{ background: C.surface, borderRadius: 14, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: C.dim, fontWeight: 700, marginBottom: 10, letterSpacing: 0.5 }}>PREVIEW — What members will receive</div>
            <div style={{
              background: C.card, borderRadius: 12, padding: "14px 16px",
              border: `1px solid ${C.border}`
            }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{ fontSize: 28 }}>🏋️</div>
                <div>
                  <div style={{ fontWeight: 900, color: C.text, fontSize: 14 }}>GymOS · Holiday Notice</div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>📅 {fmtDate(preview.date)}</div>
                  <div style={{ fontSize: 13, color: C.sub, marginTop: 10, lineHeight: 1.7 }}>{preview.message}</div>
                </div>
              </div>
            </div>
          </div>
          {!preview.sent && (
            <Btn onClick={() => { sendNotification(preview.id); setPreview(null); }} style={{ width: "100%" }}>
              🔔 Send to All Members Now
            </Btn>
          )}
          {preview.sent && (
            <div style={{ textAlign: "center", color: C.green, fontWeight: 800, padding: 8 }}>✅ Already sent to all members</div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ── Broadcast ─────────────────────────────────────────────────────────────────
const MSG_TEMPLATES = [
  { label: "💪 Motivation", text: "Push yourself today! Every rep counts. Your hard work is paying off. Keep going! 🔥" },
  { label: "⏰ Timing Change", text: "Important update: Gym timings have been updated. Please check the schedule for details." },
  { label: "🎉 New Class", text: "Exciting news! A new class has been added to our schedule. Book your spot now before it fills up!" },
  { label: "🏷️ Offer", text: "Special offer for our members! Refer a friend and get 1 month free. Limited time only! 💥" },
  { label: "🧹 Maintenance", text: "Heads up: Some equipment will be under maintenance. We apologize for any inconvenience." },
];

function Broadcast({ members }) {
  const [msg, setMsg] = useState("");
  const [tag, setTag] = useState("General");
  const [sentMsgs, setSentMsgs] = useState([
    { id: 1, text: "Welcome to GymOS! We're happy to have you. Check the schedule and book your first class. 💪", tag: "General", time: "Jun 20, 10:30 AM", readers: 4 },
    { id: 2, text: "Reminder: Monthly fees are due this week. Pay on time to keep your membership active. Thank you!", tag: "Billing", time: "Jun 18, 9:00 AM", readers: 5 },
  ]);
  const [toast, setToast] = useState(null);
  const [filter, setFilter] = useState("All");

  const TAGS = ["General", "Motivation", "Billing", "Schedule", "Offer", "Urgent"];
  const TAG_COLORS = { General: C.blue, Motivation: C.orange, Billing: C.red, Schedule: C.accent, Offer: C.green, Urgent: C.red };

  const activeCount = members.filter(m => m.status === "active").length;

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const sendMsg = () => {
    if (!msg.trim()) return;
    const now = new Date();
    const time = now.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " +
      now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    setSentMsgs(s => [{ id: Date.now(), text: msg.trim(), tag, time, readers: activeCount }, ...s]);
    setMsg("");
    showToast(`✅ Message sent to ${activeCount} active members!`);
  };

  const filtered = filter === "All" ? sentMsgs : sentMsgs.filter(m => m.tag === filter);

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 70, left: "50%", transform: "translateX(-50%)",
          background: C.greenDark, border: `1px solid ${C.green}`, color: C.green,
          borderRadius: 12, padding: "12px 20px", fontWeight: 800, fontSize: 14,
          zIndex: 300, whiteSpace: "nowrap", boxShadow: "0 4px 20px #000A"
        }}>{toast}</div>
      )}

      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Broadcast Message</div>
        <div style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>Ek message — sab members ko ek saath</div>
      </div>

      {/* Compose box */}
      <Card style={{ marginBottom: 20, borderColor: C.blue + "44" }}>
        {/* Recipient bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10, marginBottom: 14,
          background: C.surface, borderRadius: 10, padding: "10px 14px"
        }}>
          <div style={{ fontSize: 18 }}>👥</div>
          <div>
            <div style={{ fontWeight: 800, color: C.text, fontSize: 13 }}>To: All Active Members</div>
            <div style={{ fontSize: 11, color: C.sub }}>{activeCount} members will receive this</div>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <Pill label={`${activeCount} recipients`} color={C.blue} />
          </div>
        </div>

        {/* Tag selector */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 700, letterSpacing: 0.5, marginBottom: 8 }}>CATEGORY</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {TAGS.map(t => (
              <button key={t} onClick={() => setTag(t)} style={{
                padding: "5px 12px", borderRadius: 20, border: "none",
                background: tag === t ? TAG_COLORS[t] + "33" : C.surface,
                color: tag === t ? TAG_COLORS[t] : C.sub,
                fontWeight: 800, fontSize: 11, cursor: "pointer", fontFamily: "inherit",
                border: `1px solid ${tag === t ? TAG_COLORS[t] + "66" : C.border}`
              }}>{t}</button>
            ))}
          </div>
        </div>

        {/* Message input */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 700, letterSpacing: 0.5, marginBottom: 8 }}>MESSAGE</div>
          <textarea
            value={msg}
            onChange={e => setMsg(e.target.value)}
            placeholder="Yahan apna message likhein jo sab members ko dikhega…"
            rows={4}
            style={{
              width: "100%", boxSizing: "border-box", background: C.surface,
              border: `1px solid ${msg ? C.blue + "88" : C.border}`, borderRadius: 10,
              color: C.text, padding: "12px 14px", fontSize: 14,
              fontFamily: "inherit", resize: "none", lineHeight: 1.6,
              transition: "border-color .2s"
            }}
          />
          <div style={{ fontSize: 11, color: msg.length > 200 ? C.red : C.dim, textAlign: "right", marginTop: 4 }}>
            {msg.length}/300
          </div>
        </div>

        {/* Quick templates */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 700, letterSpacing: 0.5, marginBottom: 8 }}>QUICK TEMPLATES</div>
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
            {MSG_TEMPLATES.map((t, i) => (
              <button key={i} onClick={() => setMsg(t.text)} style={{
                whiteSpace: "nowrap", padding: "6px 12px", borderRadius: 20,
                background: C.surface, border: `1px solid ${C.border}`,
                color: C.sub, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit"
              }}>{t.label}</button>
            ))}
          </div>
        </div>

        <Btn
          onClick={sendMsg}
          disabled={!msg.trim()}
          style={{ width: "100%", fontSize: 15, padding: "14px", opacity: msg.trim() ? 1 : 0.4 }}
        >
          📢 Send to All Members
        </Btn>
      </Card>

      {/* Message history */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: C.sub, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase" }}>Sent Messages</div>
        <div style={{ fontSize: 12, color: C.dim }}>{sentMsgs.length} total</div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: "flex", gap: 6, overflowX: "auto", marginBottom: 14 }}>
        {["All", ...TAGS].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            whiteSpace: "nowrap", padding: "5px 12px", borderRadius: 20, border: "none",
            background: filter === f ? C.accent : C.card,
            color: filter === f ? "#0A0A0C" : C.sub,
            fontWeight: 800, fontSize: 11, cursor: "pointer", fontFamily: "inherit"
          }}>{f}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><div style={{ color: C.dim, fontSize: 13, textAlign: "center", padding: 12 }}>No messages sent yet.</div></Card>
      ) : filtered.map(m => (
        <Card key={m.id} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <Pill label={m.tag} color={TAG_COLORS[m.tag] || C.blue} />
              <span style={{ fontSize: 11, color: C.dim }}>{m.time}</span>
            </div>
            <div style={{ fontSize: 11, color: C.sub, display: "flex", alignItems: "center", gap: 4 }}>
              👁 {m.readers}
            </div>
          </div>
          <div style={{
            fontSize: 14, color: C.sub, lineHeight: 1.6,
            borderLeft: `3px solid ${TAG_COLORS[m.tag] || C.blue}`,
            paddingLeft: 12
          }}>{m.text}</div>
        </Card>
      ))}
    </div>
  );
}

// ── Plans ─────────────────────────────────────────────────────────────────────
function PlansView({ members }) {
  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: C.text, marginBottom: 6 }}>Membership Plans</div>
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 22 }}>Your current plan offerings.</div>

      {PLANS.map(p => {
        const count = members.filter(m => m.plan === p.name && m.status === "active").length;
        return (
          <Card key={p.name} style={{ marginBottom: 14, borderColor: p.color + "44" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18, color: p.color }}>{p.name}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color: C.text, marginTop: 4 }}>
                  ${p.price}<span style={{ fontSize: 13, color: C.sub }}>{p.name === "Annual" ? "/yr" : "/mo"}</span>
                </div>
              </div>
              <div style={{ background: p.color + "22", borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: p.color }}>{count}</div>
                <div style={{ fontSize: 11, color: C.sub }}>members</div>
              </div>
            </div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
              {p.features.map((f, i) => (
                <div key={i} style={{ fontSize: 13, color: C.sub, marginBottom: 6, display: "flex", gap: 8 }}>
                  <span style={{ color: p.color }}>✓</span> {f}
                </div>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ── Nav ───────────────────────────────────────────────────────────────────────
const NAV = [
  { id: "dashboard",  icon: "📊", label: "Home" },
  { id: "members",    icon: "👥", label: "Members" },
  { id: "classes",    icon: "🏋️", label: "Classes" },
  { id: "billing",    icon: "💰", label: "Billing" },
  { id: "broadcast",  icon: "📢", label: "Broadcast" },
  { id: "holidays",   icon: "🔔", label: "Holidays" },
  { id: "plans",      icon: "📋", label: "Plans" },
];

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [members, setMembers] = useState(SEED_MEMBERS);
  const [classes, setClasses] = useState(SEED_CLASSES);

  const [holidays, setHolidays] = useState(SEED_HOLIDAYS);

  const pages = { dashboard: Dashboard, members: Members, classes: Classes, billing: Billing, broadcast: Broadcast, holidays: Holidays, plans: PlansView };
  const Page = pages[tab];

  return (
    <div style={{
      background: C.bg, minHeight: "100vh", maxWidth: 430, margin: "0 auto",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      color: C.text, position: "relative"
    }}>
      {/* Top bar */}
      <div style={{
        position: "sticky", top: 0, zIndex: 10,
        background: C.bg + "EE", backdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
        padding: "14px 20px 10px",
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: -0.5 }}>
          <span style={{ color: C.accent }}>GYM</span>
          <span style={{ color: C.text }}>OS</span>
        </div>
        <div style={{ fontSize: 11, color: C.sub, fontWeight: 700, background: C.surface, padding: "4px 10px", borderRadius: 20 }}>
          {members.filter(m => m.status === "active").length} active members
        </div>
      </div>

      <Page members={members} setMembers={setMembers} classes={classes} setClasses={setClasses} holidays={holidays} setHolidays={setHolidays} />

      {/* Bottom nav */}
      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 430,
        background: C.card + "F5", backdropFilter: "blur(16px)",
        borderTop: `1px solid ${C.border}`,
        display: "flex", justifyContent: "space-around",
        padding: "8px 0 18px", zIndex: 100
      }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => setTab(n.id)} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            background: "none", border: "none", cursor: "pointer",
            color: tab === n.id ? C.accent : C.dim,
            padding: "4px 6px", borderRadius: 10, fontFamily: "inherit"
          }}>
            <span style={{ fontSize: 19 }}>{n.icon}</span>
            <span style={{ fontSize: 10, fontWeight: tab === n.id ? 900 : 600 }}>{n.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}