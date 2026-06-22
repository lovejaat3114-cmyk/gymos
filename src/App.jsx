import { useState, useEffect } from "react";

const C = {
  bg: "#0A0A0C",
  surface: "#131316",
  card: "#1A1A1F",
  border: "#25252D",
  accent: "#C8F135",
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

const PLANS = [
  { name: "One Month",  price: 600,  duration: 1,  color: "#4F8EF7",  features: ["Gym access", "Locker room"] },
  { name: "3 Months",   price: 1600, duration: 3,  color: "#C8F135",  features: ["Gym access", "Locker room", "Discount on renewal"] },
  { name: "Annual",     price: 6800, duration: 12, color: "#F7A535",  features: ["Full year access", "Locker room", "Best value"] },
  { name: "Special",    price: 1000, duration: 1,  color: "#35F7A5",  features: ["Gym access", "All facilities", "Special member benefits"] },
];

const INDIAN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function fmtDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.getDate() + " " + INDIAN_MONTHS[d.getMonth()] + " " + d.getFullYear();
}

function addMonths(dateStr, months) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function daysRemaining(paidTill) {
  if (!paidTill) return 0;
  const diff = new Date(paidTill) - new Date(today());
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// Kitne mahine se member hai (join date se aaj tak)
function monthsSinceJoin(joinDate) {
  if (!joinDate) return 0;
  const start = new Date(joinDate);
  const end = new Date(today());
  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) months -= 1;
  return Math.max(0, months);
}

// Agar paidTill nikal gayi hai (naya mahina/cycle shuru ho gaya), to automatically unpaid kar do
// Aur amount ko 1-month equivalent rate pe set karo (e.g. 3-month plan ka 1600 → 600/month)
function applyAutoUnpaid(members) {
  const t = today();
  let changed = false;
  const updated = members.map(m => {
    if (m.status === "active" && m.paid && m.paidTill && new Date(m.paidTill) < new Date(t)) {
      changed = true;
      // Next due amount = 1 mahine ka rate (plan price / duration)
      const plan = PLANS.find(p => p.name === m.plan);
      const monthlyAmount = plan ? Math.round(plan.price / plan.duration) : m.amount;
      return { ...m, paid: false, amount: monthlyAmount };
    }
    return m;
  });
  return changed ? updated : members;
}

// Kitne din se overdue hai (paidTill nikal gaye kitne din ho gaye)
function overdueDays(paidTill) {
  if (!paidTill) return 0;
  const d = daysRemaining(paidTill);
  return d < 0 ? Math.abs(d) : 0;
}

// Kitne "cycles" (mahine ke plan ke hisaab se) ka dues baaki hai — sirf display ke liye
// (overdue din ko plan duration mein convert karta hai, taaki "X mahine ka dues" dikhaya ja sake)
function pendingCycles(member) {
  const plan = PLANS.find(p => p.name === member.plan);
  if (!plan) return 0;
  const oDays = overdueDays(member.paidTill);
  if (oDays === 0) return member.paid ? 0 : 1;
  const avgCycleDays = plan.duration * 30;
  return Math.max(1, Math.ceil(oDays / avgCycleDays));
}

// Total pending due amount — overdue mahine ginke monthly rate se multiply karta hai
// (e.g. 3-month plan ka Rs.1600 → monthly rate = 1600/3 = ~533/mahina)
// 60 din overdue = 2 mahine → 2 × 533 = Rs.1067
function pendingDueAmount(member) {
  const plan = PLANS.find(p => p.name === member.plan);
  if (!plan) return 0;
  const oDays = overdueDays(member.paidTill);
  if (oDays === 0) return member.paid ? 0 : member.amount;
  const monthlyRate = Math.round(plan.price / plan.duration);
  const overdueMonths = Math.ceil(oDays / 30);
  return monthlyRate * overdueMonths;
}

// Ek payment history entry ka kisi diye gaye mahine (year, month 0-indexed) mein "accrued" revenue share
// 1-mahine wale plans (One Month, Special) ka pura amount usi mahine count hota hai jab payment hui —
// split nahi karte chhote plans ko. Sirf multi-month plans (3 Months, Annual) ka amount unke pure
// cover period mein roz ke rate se baant ke har mahine mein uska hissa dikhaya jata hai.
function entryMonthShare(entry, year, month) {
  if (!entry.date) return 0;
  const plan = PLANS.find(p => p.name === entry.plan);
  const start = new Date(entry.date);

  // 1-mahine ka plan: pura amount sirf payment wale mahine mein count hoga
  if (!plan || plan.duration <= 1) {
    return (start.getFullYear() === year && start.getMonth() === month) ? entry.amount : 0;
  }

  if (!entry.paidTill) return 0;
  const end = new Date(entry.paidTill);
  const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  const perDay = entry.amount / totalDays;

  // Is calendar month ka range
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0); // mahine ka last din

  // Overlap nikalo: [start, end] aur [monthStart, monthEnd] ke beech
  const overlapStart = start > monthStart ? start : monthStart;
  const overlapEnd = end < monthEnd ? end : monthEnd;
  const overlapDays = Math.max(0, Math.round((overlapEnd - overlapStart) / (1000 * 60 * 60 * 24)) + 1);

  return Math.round(perDay * overlapDays);
}

function Card({ children, style = {}, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: "#1A1A1F", border: "1px solid #25252D",
      borderRadius: 14, padding: 16, cursor: onClick ? "pointer" : "default", ...style
    }}>{children}</div>
  );
}

function Pill({ label, color = "#C8F135" }) {
  return (
    <span style={{
      background: color + "22", color, fontSize: 11, fontWeight: 800,
      padding: "3px 9px", borderRadius: 20, letterSpacing: 0.4, whiteSpace: "nowrap"
    }}>{label}</span>
  );
}

function Btn({ children, onClick, variant = "primary", style = {}, small = false, disabled = false }) {
  const base = {
    border: "none", borderRadius: 10, fontWeight: 800,
    cursor: disabled ? "not-allowed" : "pointer",
    fontFamily: "inherit", transition: "opacity .15s",
    padding: small ? "7px 14px" : "12px 18px",
    fontSize: small ? 12 : 14, opacity: disabled ? 0.4 : 1,
  };
  const v = {
    primary: { background: "#C8F135", color: "#0A0A0C" },
    ghost:   { background: "transparent", color: "#C8F135", border: "1px solid #2A3A0A" },
    danger:  { background: "#3A1010", color: "#F75555", border: "1px solid #F7555533" },
    blue:    { background: "#1A2A50", color: "#4F8EF7", border: "1px solid #4F8EF733" },
    success: { background: "#0A3A25", color: "#35F7A5", border: "1px solid #35F7A533" },
    orange:  { background: "#3A2A0A", color: "#F7A535", border: "1px solid #F7A53533" },
  };
  return <button onClick={disabled ? undefined : onClick} style={{ ...base, ...v[variant], ...style }}>{children}</button>;
}

function StatCard({ icon, label, value, sub, color = "#C8F135" }) {
  return (
    <Card style={{ flex: 1, position: "relative", overflow: "hidden", paddingTop: 14 }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: color }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 19 }}>{icon}</div>
      </div>
      <div style={{ fontSize: 26, fontWeight: 900, color, marginTop: 8, lineHeight: 1, letterSpacing: -0.5 }}>{value}</div>
      <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 5, fontWeight: 700, letterSpacing: 0.3, textTransform: "uppercase" }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "#45455A", marginTop: 2 }}>{sub}</div>}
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
        background: "#1A1A1F", borderRadius: "20px 20px 0 0", border: "1px solid #25252D",
        width: "100%", maxWidth: 430, maxHeight: "90vh", overflowY: "auto",
        padding: "20px 20px 40px"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div style={{ fontWeight: 900, fontSize: 18, color: "#EEEEF5" }}>{title}</div>
          <button onClick={onClose} style={{ background: "#25252D", border: "none", color: "#7A7A90", width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 18, fontFamily: "inherit" }}>x</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>{label}</div>}
      <input {...props} style={{
        width: "100%", boxSizing: "border-box", background: "#131316",
        border: "1px solid #25252D", borderRadius: 10, color: "#EEEEF5",
        padding: "11px 14px", fontSize: 14, fontFamily: "inherit", ...props.style
      }} />
    </div>
  );
}

function Select({ label, children, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 700, marginBottom: 6, letterSpacing: 0.5 }}>{label}</div>}
      <select {...props} style={{
        width: "100%", background: "#131316", border: "1px solid #25252D",
        borderRadius: 10, color: "#EEEEF5", padding: "11px 14px", fontSize: 14, fontFamily: "inherit"
      }}>{children}</select>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ members, onReset }) {
  const active = members.filter(m => m.status === "active").length;
  const overdue = members.filter(m => !m.paid && m.status === "active").length;

  // Is mahine ka actual revenue = har payment ka uska "is mahine ka hissa" (accrual basis)
  // Annual/3-month plan ka payment pure cover period mein roz ke hisaab se baant jata hai
  const now = new Date();
  const monthRevenue = members.reduce((sum, m) => {
    const history = m.paymentHistory || [];
    const thisMonthTotal = history.reduce((s, h) => s + entryMonthShare(h, now.getFullYear(), now.getMonth()), 0);
    return sum + thisMonthTotal;
  }, 0);

  const [showConfirm, setShowConfirm] = useState(false);
  const todayStr = today();

  const expiringSoon = members.filter(m => {
    const days = daysRemaining(m.paidTill);
    return m.status === "active" && days >= 0 && days <= 7;
  });

  const weekDay = ["SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY"][new Date().getDay()];

  return (
    <div style={{ padding: "0 0 100px" }}>
      {/* Hero band */}
      <div style={{
        position: "relative", overflow: "hidden",
        background: "linear-gradient(160deg, #15170D 0%, #0A0A0C 65%)",
        padding: "22px 16px 26px", marginBottom: 20,
        borderBottom: "1px solid #25252D",
      }}>
        <div style={{
          position: "absolute", top: -40, right: -40, width: 160, height: 160,
          borderRadius: "50%", background: "#C8F13522", filter: "blur(2px)"
        }} />
        <div style={{
          position: "absolute", bottom: -60, left: -30, width: 140, height: 140,
          borderRadius: "50%", border: "2px solid #C8F13522"
        }} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{
              fontSize: 10, fontWeight: 900, letterSpacing: 1.5, color: "#0A0A0C",
              background: "#C8F135", padding: "3px 9px", borderRadius: 4
            }}>{weekDay}</span>
            <span style={{ fontSize: 11, color: "#7A7A90", fontWeight: 700, letterSpacing: 0.5 }}>
              {new Date().getDate()} {INDIAN_MONTHS[new Date().getMonth()]} {new Date().getFullYear()}
            </span>
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: "#EEEEF5", lineHeight: 1.05, letterSpacing: -0.5 }}>
            NO PAIN.<br />
            <span style={{ color: "#C8F135" }}>NO GAIN.</span>
          </div>
          <div style={{ fontSize: 13, color: "#7A7A90", marginTop: 8, fontWeight: 600 }}>
            {active > 0
              ? active + " warriors grinding today 🔥"
              : "Floor's empty — time to fill it up 🏋️"}
          </div>
        </div>
      </div>

      <div style={{ padding: "0 16px" }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
          <StatCard icon="👥" label="Active Members" value={active} sub={members.length + " total"} color="#C8F135" />
          <StatCard icon="💰" label="Is Mahine Revenue" value={"Rs." + monthRevenue} sub={overdue + " baaki"} color="#35F7A5" />
        </div>
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          <StatCard icon="⚠️" label="Payment Baaki" value={overdue} color={overdue > 0 ? "#F75555" : "#35F7A5"} />
          <StatCard icon="✅" label="Paid Members" value={members.filter(m => m.paid).length} color="#4F8EF7" />
        </div>

        {/* Expiring soon */}
        {expiringSoon.length > 0 && (
          <>
            <div style={{ fontSize: 12, color: "#F7A535", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>
              ⏰ Jald Expire Hone Wale ({expiringSoon.length})
            </div>
            {expiringSoon.map(m => (
              <Card key={m.id} style={{ marginBottom: 10, borderColor: "#F7A53544" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 800, color: "#EEEEF5" }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: "#7A7A90", marginTop: 2 }}>{m.plan}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <Pill label={daysRemaining(m.paidTill) === 0 ? "Aaj expire" : daysRemaining(m.paidTill) + " din bache"} color="#F7A535" />
                  </div>
                </div>
              </Card>
            ))}
          </>
        )}

        {/* Overdue */}
        {overdue > 0 && (
          <>
            <div style={{ fontSize: 12, color: "#F75555", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 8 }}>
              ⚠️ Payment Baaki ({overdue})
            </div>
            {members.filter(m => !m.paid && m.status === "active").map(m => {
              const oDays = overdueDays(m.paidTill);
              return (
                <Card key={m.id} style={{ marginBottom: 10, borderColor: "#F7555544" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 800, color: "#EEEEF5" }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: "#7A7A90", marginTop: 2 }}>{m.plan} · Rs.{m.amount}</div>
                      {oDays > 0 && <div style={{ fontSize: 11, color: "#F75555", marginTop: 2, fontWeight: 700 }}>⏱ {oDays} din se overdue</div>}
                    </div>
                    <Pill label="BAAKI" color="#F75555" />
                  </div>
                </Card>
              );
            })}
          </>
        )}

        {members.length === 0 && (
          <Card style={{ textAlign: "center", padding: 30 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🏋️</div>
            <div style={{ color: "#EEEEF5", fontWeight: 800, fontSize: 16 }}>Koi member nahi hai!</div>
            <div style={{ color: "#7A7A90", fontSize: 13, marginTop: 8 }}>Members tab mein jao aur pehla member add karo.</div>
          </Card>
        )}

        <div style={{ marginTop: 30, borderTop: "1px solid #25252D", paddingTop: 20 }}>
          <Btn variant="danger" style={{ width: "100%" }} onClick={() => setShowConfirm(true)}>
            🔄 Reset All Data
          </Btn>
          <div style={{ fontSize: 11, color: "#45455A", textAlign: "center", marginTop: 8 }}>Ye sab members aur data delete kar dega</div>
        </div>

        {showConfirm && (
          <Modal title="Reset All Data?" onClose={() => setShowConfirm(false)}>
            <div style={{ color: "#7A7A90", fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>
              ⚠️ Ye action sab members aur payments delete kar dega. Kya aap sure hain?
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn variant="ghost" style={{ flex: 1 }} onClick={() => setShowConfirm(false)}>Cancel</Btn>
              <Btn variant="danger" style={{ flex: 1 }} onClick={() => { onReset(); setShowConfirm(false); }}>Haan, Reset Karo</Btn>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}

// ── Members ───────────────────────────────────────────────────────────────────
function Members({ members, setMembers }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", plan: "One Month", joinDate: today() });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showRenew, setShowRenew] = useState(null);

  const filtered = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || (m.phone || "").includes(search);
    const matchFilter =
      filter === "all" ||
      m.status === filter ||
      (filter === "overdue" && !m.paid && m.status === "active") ||
      (filter === "expiring" && daysRemaining(m.paidTill) <= 7 && daysRemaining(m.paidTill) >= 0 && m.status === "active");
    return matchSearch && matchFilter;
  });

  const planColor = { "One Month": "#4F8EF7", "3 Months": "#C8F135", "Annual": "#F7A535", "Special": "#35F7A5" };

  const addMember = () => {
    if (!form.name || !form.joinDate) return;
    const plan = PLANS.find(p => p.name === form.plan);
    const paidTill = addMonths(form.joinDate, plan.duration);
    setMembers(ms => [...ms, {
      id: Date.now(),
      name: form.name,
      phone: form.phone,
      plan: form.plan,
      status: "active",
      joinDate: form.joinDate,
      paidTill: paidTill,
      paid: true,
      amount: plan.price,
      paymentHistory: [{
        date: form.joinDate,
        amount: plan.price,
        plan: form.plan,
        paidTill: paidTill,
      }],
    }]);
    setForm({ name: "", phone: "", plan: "One Month", joinDate: today() });
    setShowAdd(false);
  };

  // Paid Mark Karo: agar yeh member ka pehla hi payment hai (paymentHistory empty hai),
  // to paidTill wahi rahega jo addMember ne already first cycle ke liye set kiya tha —
  // extend nahi karna, warna ek extra mahina free mil jata hai. Agar yeh repeat payment hai
  // (member overdue ho gaya tha purane cycle ke baad), tabhi naya cycle aage add hoga.
  const markPaid = (id) => {
    setMembers(ms => ms.map(m => {
      if (m.id !== id) return m;
      const plan = PLANS.find(p => p.name === m.plan);
      const isFirstPayment = !m.paymentHistory || m.paymentHistory.length === 0;
      const newPaidTill = isFirstPayment ? m.paidTill : addMonths(m.paidTill || today(), plan.duration);
      return {
        ...m,
        paid: true,
        paidTill: newPaidTill,
        paymentHistory: [...(m.paymentHistory || []), {
          date: today(),
          amount: m.amount,
          plan: m.plan,
          paidTill: newPaidTill,
        }]
      };
    }));
  };

  // Renew = payment receive ho gaya, naya plan choose karke naya cycle shuru karo
  // Naya paidTill hamesha purani paidTill se aage calculate hota hai (chahe wo past mein ho) —
  // isse agar dues baaki hain to naye plan ke din usmein "kat" jaate hain, free extra din nahi milte
  const renewMember = (id, newPlanName) => {
    setMembers(ms => ms.map(m => {
      if (m.id !== id) return m;
      const plan = PLANS.find(p => p.name === (newPlanName || m.plan));
      const base = m.paidTill || today();
      const nextPaidTill = addMonths(base, plan.duration);
      const wasOverdueDays = overdueDays(m.paidTill);
      return {
        ...m,
        plan: plan.name,
        amount: plan.price,
        paid: true,
        paidTill: nextPaidTill,
        paymentHistory: [...(m.paymentHistory || []), {
          date: today(),
          amount: plan.price,
          plan: plan.name,
          paidTill: nextPaidTill,
          note: wasOverdueDays > 0 ? wasOverdueDays + " din ka dues is plan se clear hua" : undefined,
        }],
      };
    }));
  };

  const removeMember = (id) => {
    setMembers(ms => ms.filter(m => m.id !== id));
    setSelected(null);
    setShowDetail(null);
    setShowDeleteConfirm(null);
  };

  const toggleStatus = (id) => setMembers(ms => ms.map(m => m.id === id ? { ...m, status: m.status === "active" ? "inactive" : "active" } : m));

  const getMemberStatus = (m) => {
    if (m.status === "inactive") return { label: "INACTIVE", color: "#45455A" };
    const days = daysRemaining(m.paidTill);
    if (!m.paid) return { label: "BAAKI", color: "#F75555" };
    if (days < 0) return { label: "EXPIRED", color: "#F75555" };
    if (days <= 7) return { label: days + " din bache", color: "#F7A535" };
    return { label: "ACTIVE", color: "#35F7A5" };
  };

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#EEEEF5" }}>Members</div>
        <Btn small onClick={() => setShowAdd(true)}>+ Add</Btn>
      </div>

      <input
        value={search} onChange={e => setSearch(e.target.value)}
        placeholder="🔍 Naam ya phone se search karo..."
        style={{
          width: "100%", boxSizing: "border-box", background: "#1A1A1F",
          border: "1px solid #25252D", borderRadius: 12, color: "#EEEEF5",
          padding: "11px 16px", fontSize: 14, fontFamily: "inherit", marginBottom: 12
        }}
      />

      <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", paddingBottom: 4 }}>
        {[
          { key: "all", label: "Sab" },
          { key: "active", label: "Active" },
          { key: "overdue", label: "Baaki" },
          { key: "expiring", label: "Expiring" },
          { key: "inactive", label: "Inactive" },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)} style={{
            whiteSpace: "nowrap", padding: "6px 14px", borderRadius: 20, border: "none",
            background: filter === f.key ? "#C8F135" : "#1A1A1F",
            color: filter === f.key ? "#0A0A0C" : "#7A7A90",
            fontWeight: 800, fontSize: 11, cursor: "pointer", fontFamily: "inherit"
          }}>{f.label}</button>
        ))}
      </div>

      <div style={{ fontSize: 12, color: "#7A7A90", marginBottom: 12 }}>{filtered.length} members</div>

      {filtered.length === 0 ? (
        <Card><div style={{ color: "#45455A", textAlign: "center", padding: 20, fontSize: 14 }}>
          {members.length === 0 ? "Koi member nahi hai. + Add karo!" : "Koi member nahi mila."}
        </div></Card>
      ) : filtered.map(m => {
        const st = getMemberStatus(m);
        const days = daysRemaining(m.paidTill);
        const overdueD = overdueDays(m.paidTill);
        const dueAmt = pendingDueAmount(m);
        const monthsIn = monthsSinceJoin(m.joinDate);
        return (
          <Card key={m.id} style={{ marginBottom: 10 }}>
            <div onClick={() => setShowDetail(m)} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, color: "#EEEEF5", fontSize: 15 }}>{m.name}</div>
                <div style={{ fontSize: 12, color: "#7A7A90", marginTop: 3 }}>📞 {m.phone || "—"}</div>
                <div style={{ fontSize: 12, color: "#7A7A90", marginTop: 2 }}>
                  📅 Join: {fmtDate(m.joinDate)} · {monthsIn === 0 ? "Naya member" : monthsIn + " " + (monthsIn === 1 ? "mahina" : "mahine") + " se"}
                </div>
                {m.status === "active" && overdueD > 0 && (
                  <div style={{ fontSize: 12, color: "#F75555", marginTop: 3, fontWeight: 700 }}>
                    ⏱ {overdueD} din se overdue
                  </div>
                )}
                {m.status === "active" && dueAmt > m.amount && (
                  <div style={{ fontSize: 12, color: "#F7A535", marginTop: 3, fontWeight: 700 }}>
                    💸 Rs.{dueAmt} baaki ({pendingCycles(m)} mahine ka)
                  </div>
                )}
                <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  <Pill label={m.plan} color={planColor[m.plan] || "#4F8EF7"} />
                  <Pill label={st.label} color={st.color} />
                </div>
              </div>
              <div style={{ textAlign: "right", marginLeft: 8 }}>
                <div style={{ fontWeight: 900, color: "#EEEEF5" }}>Rs.{m.amount}</div>
                <div style={{ fontSize: 11, color: days >= 0 ? "#35F7A5" : "#F75555", marginTop: 4, fontWeight: 700 }}>
                  {m.paidTill ? "Till: " + fmtDate(m.paidTill) : "—"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid #25252D" }} onClick={e => e.stopPropagation()}>
              {!m.paid && m.status === "active" && (
                <Btn small variant="success" style={{ flex: 1 }} onClick={() => markPaid(m.id)}>
                  ✓ Paid Mark Karo
                </Btn>
              )}
              {m.status === "active" && (
                <Btn small variant="orange" style={{ flex: 1 }} onClick={() => setShowRenew(m)}>
                  🔄 Renew
                </Btn>
              )}
            </div>
          </Card>
        );
      })}

      {/* Add Member Modal */}
      {showAdd && (
        <Modal title="Naya Member Add Karo" onClose={() => setShowAdd(false)}>
          <Input label="FULL NAME *" placeholder="e.g. Rahul Sharma" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <Input label="PHONE NUMBER" placeholder="98XXXXXXXX" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          <Input label="JOIN DATE" type="date" value={form.joinDate} onChange={e => setForm(f => ({ ...f, joinDate: e.target.value }))} />
          <Select label="MEMBERSHIP PLAN" value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}>
            {PLANS.map(p => <option key={p.name} value={p.name}>{p.name} — Rs.{p.price}</option>)}
          </Select>
          {form.joinDate && (
            <div style={{ background: "#131316", borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#7A7A90" }}>
              📅 Paid Till: <span style={{ color: "#C8F135", fontWeight: 800 }}>
                {fmtDate(addMonths(form.joinDate, PLANS.find(p => p.name === form.plan)?.duration || 1))}
              </span>
              <div style={{ fontSize: 11, color: "#35F7A5", marginTop: 6, fontWeight: 700 }}>
                ✓ Payment received maana jayega — member "Paid" status mein add hoga
              </div>
            </div>
          )}
          <Btn onClick={addMember} style={{ width: "100%" }} disabled={!form.name}>✓ Add Member — Rs.{PLANS.find(p => p.name === form.plan)?.price} Paid</Btn>
        </Modal>
      )}

      {/* Member Detail Modal */}
      {showDetail && (
        <Modal title="Member Details" onClose={() => setShowDetail(null)}>
          {(() => {
            const m = members.find(x => x.id === showDetail.id) || showDetail;
            const st = getMemberStatus(m);
            const days = daysRemaining(m.paidTill);
            const plan = PLANS.find(p => p.name === m.plan);
            return (
              <>
                {/* Header */}
                <div style={{ background: "#131316", borderRadius: 12, padding: 16, marginBottom: 16 }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#EEEEF5", marginBottom: 4 }}>{m.name}</div>
                  <div style={{ fontSize: 13, color: "#7A7A90" }}>📞 {m.phone || "—"}</div>
                  <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                    <Pill label={m.plan} color={planColor[m.plan] || "#4F8EF7"} />
                    <Pill label={st.label} color={st.color} />
                    <Pill label={monthsSinceJoin(m.joinDate) === 0 ? "Naya member" : monthsSinceJoin(m.joinDate) + " mahine se member"} color="#4F8EF7" />
                  </div>
                </div>

                {/* Timeline */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Payment Details</div>
                  
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                    <div style={{ background: "#131316", borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 11, color: "#45455A", fontWeight: 700 }}>JOIN DATE</div>
                      <div style={{ fontSize: 13, color: "#EEEEF5", fontWeight: 800, marginTop: 4 }}>{fmtDate(m.joinDate)}</div>
                    </div>
                    <div style={{ background: "#131316", borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 11, color: "#45455A", fontWeight: 700 }}>PLAN AMOUNT</div>
                      <div style={{ fontSize: 13, color: "#C8F135", fontWeight: 800, marginTop: 4 }}>Rs.{m.amount}</div>
                    </div>
                    <div style={{ background: "#131316", borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 11, color: "#45455A", fontWeight: 700 }}>PAID TILL</div>
                      <div style={{ fontSize: 13, color: m.paid ? "#35F7A5" : "#F75555", fontWeight: 800, marginTop: 4 }}>{fmtDate(m.paidTill)}</div>
                    </div>
                    <div style={{ background: "#131316", borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 11, color: "#45455A", fontWeight: 700 }}>{days < 0 ? "OVERDUE" : "BACHA TIME"}</div>
                      <div style={{ fontSize: 13, color: days > 7 ? "#35F7A5" : days >= 0 ? "#F7A535" : "#F75555", fontWeight: 800, marginTop: 4 }}>
                        {days > 0 ? days + " din" : days === 0 ? "Aaj last" : overdueDays(m.paidTill) + " din se"}
                      </div>
                    </div>
                  </div>

                  {/* Pending dues alert - jab 1 se zyada cycle baaki ho */}
                  {m.status === "active" && pendingDueAmount(m) > m.amount && (
                    <div style={{ background: "#3A1010", border: "1px solid #F7555533", borderRadius: 10, padding: 12, marginBottom: 12 }}>
                      <div style={{ fontSize: 11, color: "#F75555", fontWeight: 800, letterSpacing: 0.5 }}>💸 TOTAL DUES BAAKI</div>
                      <div style={{ fontSize: 18, color: "#F75555", fontWeight: 900, marginTop: 4 }}>
                        Rs.{pendingDueAmount(m)} <span style={{ fontSize: 12, fontWeight: 700 }}>({pendingCycles(m)} mahine ka)</span>
                      </div>
                      <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 4 }}>
                        Join ke baad se {pendingCycles(m)} cycle ka payment baaki hai
                      </div>
                    </div>
                  )}

                  {/* Payment status bar */}
                  {m.paidTill && m.joinDate && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#45455A", marginBottom: 6 }}>
                        <span>{fmtDate(m.joinDate)}</span>
                        <span>{fmtDate(m.paidTill)}</span>
                      </div>
                      <div style={{ background: "#25252D", borderRadius: 6, height: 8 }}>
                        <div style={{
                          width: Math.max(0, Math.min(100, (1 - days / (plan?.duration * 30 || 30)) * 100)) + "%",
                          background: days > 7 ? "#35F7A5" : days >= 0 ? "#F7A535" : "#F75555",
                          borderRadius: 6, height: 8, transition: "width .4s"
                        }} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment History */}
                {m.paymentHistory && m.paymentHistory.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>Payment History</div>
                    {m.paymentHistory.map((h, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #25252D" }}>
                        <div>
                          <div style={{ fontSize: 13, color: "#EEEEF5", fontWeight: 700 }}>{h.plan}</div>
                          <div style={{ fontSize: 11, color: "#45455A", marginTop: 2 }}>Paid on: {fmtDate(h.date)}</div>
                          <div style={{ fontSize: 11, color: "#7A7A90" }}>Valid till: {fmtDate(h.paidTill)}</div>
                          {h.note && <div style={{ fontSize: 11, color: "#F7A535", marginTop: 2 }}>⚠ {h.note}</div>}
                        </div>
                        <div style={{ fontWeight: 900, color: "#35F7A5" }}>Rs.{h.amount}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {!m.paid && m.status === "active" && (
                    <Btn variant="success" style={{ width: "100%" }} onClick={() => { markPaid(m.id); setShowDetail({ ...m, paid: true }); }}>
                      ✓ Is Mahine Paid Mark Karo — Rs.{m.amount}
                    </Btn>
                  )}
                  {m.status === "active" && (
                    <Btn variant="orange" style={{ width: "100%" }} onClick={() => { setShowDetail(null); setShowRenew(m); }}>
                      🔄 Renew Karo
                    </Btn>
                  )}
                  <div style={{ display: "flex", gap: 10 }}>
                    <Btn small variant={m.status === "active" ? "danger" : "blue"} style={{ flex: 1 }} onClick={() => { toggleStatus(m.id); setShowDetail(null); }}>
                      {m.status === "active" ? "Deactivate" : "Reactivate"}
                    </Btn>
                    <Btn small variant="danger" style={{ flex: 1 }} onClick={() => { setShowDetail(null); setShowDeleteConfirm(m.id); }}>
                      🗑 Remove
                    </Btn>
                  </div>
                </div>
              </>
            );
          })()}
        </Modal>
      )}

      {showDeleteConfirm && (
        <Modal title="Member Remove Karo?" onClose={() => setShowDeleteConfirm(null)}>
          <div style={{ color: "#7A7A90", fontSize: 14, marginBottom: 20 }}>
            Kya aap sure hain? Ye member permanently delete ho jayega.
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="ghost" style={{ flex: 1 }} onClick={() => setShowDeleteConfirm(null)}>Cancel</Btn>
            <Btn variant="danger" style={{ flex: 1 }} onClick={() => removeMember(showDeleteConfirm)}>Remove</Btn>
          </div>
        </Modal>
      )}

      {/* Renew Modal — plan select karke renew karo */}
      {showRenew && (() => {
        const m = members.find(x => x.id === showRenew.id) || showRenew;
        const oDays = overdueDays(m.paidTill);
        const cycles = pendingCycles(m);
        const dueAmt = pendingDueAmount(m);
        return (
          <Modal title={"Renew — " + m.name} onClose={() => setShowRenew(null)}>
            {(oDays > 0 || dueAmt > m.amount) && (
              <div style={{ background: "#3A1010", border: "1px solid #F7555533", borderRadius: 10, padding: 12, marginBottom: 16 }}>
                {oDays > 0 && (
                  <div style={{ fontSize: 13, color: "#F75555", fontWeight: 700 }}>⏱ {oDays} din se overdue hai</div>
                )}
                {dueAmt > m.amount && (
                  <div style={{ fontSize: 13, color: "#F75555", fontWeight: 700, marginTop: oDays > 0 ? 4 : 0 }}>
                    💸 Total dues: Rs.{dueAmt} ({cycles} mahine ka baaki)
                  </div>
                )}
                <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 6 }}>
                  Renew karte hi ye dues settle ho jayenge aur naya cycle shuru hoga.
                </div>
              </div>
            )}
            <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 700, marginBottom: 10, letterSpacing: 0.5 }}>PLAN CHOOSE KARO</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
              {PLANS.map(p => {
                const base = m.paidTill || today();
                const resultPaidTill = addMonths(base, p.duration);
                const netDays = daysRemaining(resultPaidTill);
                return (
                  <Card
                    key={p.name}
                    onClick={() => { renewMember(m.id, p.name); setShowRenew(null); }}
                    style={{ borderColor: p.color + "44" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 800, color: p.color }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 2 }}>{p.duration} {p.duration === 1 ? "mahina" : "mahine"}</div>
                      </div>
                      <div style={{ fontWeight: 900, color: "#EEEEF5" }}>Rs.{p.price}</div>
                    </div>
                    {oDays > 0 && (
                      <div style={{ fontSize: 11, color: "#45455A", marginTop: 8, paddingTop: 8, borderTop: "1px solid #25252D" }}>
                        Naya valid till: <span style={{ color: "#7A7A90", fontWeight: 700 }}>{fmtDate(resultPaidTill)}</span>
                        {" · "}
                        {netDays > 0
                          ? <span style={{ color: "#35F7A5", fontWeight: 700 }}>{netDays} din aage se milenge</span>
                          : <span style={{ color: "#F7A535", fontWeight: 700 }}>sirf dues hi cover hoga</span>}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
            <Btn variant="ghost" style={{ width: "100%" }} onClick={() => setShowRenew(null)}>Cancel</Btn>
          </Modal>
        );
      })()}
    </div>
  );
}

// ── Billing ───────────────────────────────────────────────────────────────────
function Billing({ members, setMembers }) {
  const [showRenew, setShowRenew] = useState(null);
  // Overdue = paidTill nikal gayi ho (chahe paid flag true ho ya false) — direct check
  const isOverdue = (m) => m.status === "active" && m.paidTill && new Date(m.paidTill) < new Date(today());
  const paid = members.filter(m => m.status === "active" && !isOverdue(m) && m.paid);
  const overdue = members.filter(m => isOverdue(m));
  // Total collected = saari payment history ka sum (jo kabhi bhi collect hui ho)
  const totalCollected = members.reduce((sum, m) => {
    const history = m.paymentHistory || [];
    return sum + history.reduce((s, h) => s + (h.amount || 0), 0);
  }, 0);
  const totalPending = overdue.reduce((a, m) => a + pendingDueAmount(m), 0);

  const markPaid = (id) => {
    setMembers(ms => ms.map(m => {
      if (m.id !== id) return m;
      const plan = PLANS.find(p => p.name === m.plan);
      const base = m.paidTill || today();
      const newPaidTill = addMonths(base, plan.duration);
      return {
        ...m, paid: true, paidTill: newPaidTill,
        paymentHistory: [...(m.paymentHistory || []), {
          date: today(), amount: m.amount, plan: m.plan, paidTill: newPaidTill,
        }]
      };
    }));
  };

  // Renew = payment receive ho gaya, naya plan choose karke naya cycle shuru karo
  // Naya paidTill hamesha purani paidTill se aage calculate hota hai (chahe wo past mein ho) —
  // isse agar dues baaki hain to naye plan ke din usmein "kat" jaate hain, free extra din nahi milte
  const renewMember = (id, newPlanName) => {
    setMembers(ms => ms.map(m => {
      if (m.id !== id) return m;
      const plan = PLANS.find(p => p.name === (newPlanName || m.plan));
      const base = m.paidTill || today();
      const nextPaidTill = addMonths(base, plan.duration);
      const wasOverdueDays = overdueDays(m.paidTill);
      return {
        ...m,
        plan: plan.name,
        amount: plan.price,
        paid: true,
        paidTill: nextPaidTill,
        paymentHistory: [...(m.paymentHistory || []), {
          date: today(),
          amount: plan.price,
          plan: plan.name,
          paidTill: nextPaidTill,
          note: wasOverdueDays > 0 ? wasOverdueDays + " din ka dues is plan se clear hua" : undefined,
        }],
      };
    }));
  };

  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: "#EEEEF5", marginBottom: 20 }}>Billing</div>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <Card style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "#7A7A90", fontWeight: 800, textTransform: "uppercase" }}>Collected</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#35F7A5", marginTop: 6 }}>Rs.{totalCollected}</div>
          <div style={{ fontSize: 11, color: "#45455A" }}>{paid.length} members</div>
        </Card>
        <Card style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "#7A7A90", fontWeight: 800, textTransform: "uppercase" }}>Pending</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: totalPending > 0 ? "#F75555" : "#45455A", marginTop: 6 }}>Rs.{totalPending}</div>
          <div style={{ fontSize: 11, color: "#45455A" }}>{overdue.length} baaki</div>
        </Card>
      </div>

      {overdue.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: "#F75555", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>⚠️ Baaki Payment</div>
          {overdue.map(m => {
            const oDays = overdueDays(m.paidTill);
            const dueAmt = pendingDueAmount(m);
            const cycles = pendingCycles(m);
            return (
              <Card key={m.id} style={{ marginBottom: 10, borderColor: "#F7555544" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 800, color: "#EEEEF5" }}>{m.name}</div>
                    <div style={{ fontSize: 12, color: "#7A7A90", marginTop: 2 }}>{m.plan} · Till: {fmtDate(m.paidTill)}</div>
                    {m.phone && <div style={{ fontSize: 12, color: "#7A7A90" }}>📞 {m.phone}</div>}
                    {oDays > 0 && (
                      <div style={{ fontSize: 12, color: "#F75555", marginTop: 3, fontWeight: 700 }}>⏱ {oDays} din se overdue</div>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                    <div style={{ fontWeight: 900, color: "#F75555" }}>
                      Rs.{dueAmt > m.amount ? dueAmt : m.amount}
                      {cycles > 1 && <span style={{ fontSize: 10, fontWeight: 700, marginLeft: 4 }}>({cycles} mahine)</span>}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn small variant="success" onClick={() => markPaid(m.id)}>✓ Paid</Btn>
                      <Btn small variant="orange" onClick={() => setShowRenew(m)}>🔄 Renew</Btn>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </>
      )}

      {paid.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 800, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 16 }}>✅ Paid</div>
          {paid.map(m => (
            <Card key={m.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, color: "#EEEEF5" }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: "#7A7A90" }}>{m.plan} · Till: {fmtDate(m.paidTill)}</div>
                  <div style={{ fontSize: 11, color: "#45455A", marginTop: 2 }}>
                    {daysRemaining(m.paidTill)} din bache · {monthsSinceJoin(m.joinDate)} mahine se member
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ fontWeight: 900, color: "#35F7A5" }}>Rs.{m.amount}</div>
                  <Pill label="PAID" color="#35F7A5" />
                  <Btn small variant="orange" onClick={() => setShowRenew(m)}>🔄 Renew</Btn>
                </div>
              </div>
            </Card>
          ))}
        </>
      )}

      {members.length === 0 && (
        <Card><div style={{ color: "#45455A", textAlign: "center", padding: 20 }}>Koi member nahi hai abhi.</div></Card>
      )}

      {/* Renew Modal — plan select karke renew karo */}
      {showRenew && (() => {
        const m = members.find(x => x.id === showRenew.id) || showRenew;
        const oDays = overdueDays(m.paidTill);
        const cycles = pendingCycles(m);
        const dueAmt = pendingDueAmount(m);
        return (
          <Modal title={"Renew — " + m.name} onClose={() => setShowRenew(null)}>
            {(oDays > 0 || dueAmt > m.amount) && (
              <div style={{ background: "#3A1010", border: "1px solid #F7555533", borderRadius: 10, padding: 12, marginBottom: 16 }}>
                {oDays > 0 && (
                  <div style={{ fontSize: 13, color: "#F75555", fontWeight: 700 }}>⏱ {oDays} din se overdue hai</div>
                )}
                {dueAmt > m.amount && (
                  <div style={{ fontSize: 13, color: "#F75555", fontWeight: 700, marginTop: oDays > 0 ? 4 : 0 }}>
                    💸 Total dues: Rs.{dueAmt} ({cycles} mahine ka baaki)
                  </div>
                )}
                <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 6 }}>
                  Renew karte hi ye dues settle ho jayenge aur naya cycle shuru hoga.
                </div>
              </div>
            )}
            <div style={{ fontSize: 12, color: "#7A7A90", fontWeight: 700, marginBottom: 10, letterSpacing: 0.5 }}>PLAN CHOOSE KARO</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
              {PLANS.map(p => {
                const base = m.paidTill || today();
                const resultPaidTill = addMonths(base, p.duration);
                const netDays = daysRemaining(resultPaidTill);
                return (
                  <Card
                    key={p.name}
                    onClick={() => { renewMember(m.id, p.name); setShowRenew(null); }}
                    style={{ borderColor: p.color + "44" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 800, color: p.color }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 2 }}>{p.duration} {p.duration === 1 ? "mahina" : "mahine"}</div>
                      </div>
                      <div style={{ fontWeight: 900, color: "#EEEEF5" }}>Rs.{p.price}</div>
                    </div>
                    {oDays > 0 && (
                      <div style={{ fontSize: 11, color: "#45455A", marginTop: 8, paddingTop: 8, borderTop: "1px solid #25252D" }}>
                        Naya valid till: <span style={{ color: "#7A7A90", fontWeight: 700 }}>{fmtDate(resultPaidTill)}</span>
                        {" · "}
                        {netDays > 0
                          ? <span style={{ color: "#35F7A5", fontWeight: 700 }}>{netDays} din aage se milenge</span>
                          : <span style={{ color: "#F7A535", fontWeight: 700 }}>sirf dues hi cover hoga</span>}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
            <Btn variant="ghost" style={{ width: "100%" }} onClick={() => setShowRenew(null)}>Cancel</Btn>
          </Modal>
        );
      })()}
    </div>
  );
}

// ── Plans ─────────────────────────────────────────────────────────────────────
function PlansView({ members }) {
  return (
    <div style={{ padding: "20px 16px 100px" }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: "#EEEEF5", marginBottom: 6 }}>Membership Plans</div>
      <div style={{ fontSize: 13, color: "#7A7A90", marginBottom: 22 }}>Life Fitness Gym ke plans</div>
      {PLANS.map(p => {
        const count = members.filter(m => m.plan === p.name && m.status === "active").length;
        return (
          <Card key={p.name} style={{ marginBottom: 14, borderColor: p.color + "44" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18, color: p.color }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "#7A7A90", marginTop: 2 }}>{p.duration} {p.duration === 1 ? "Mahina" : "Mahine"}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color: "#EEEEF5", marginTop: 4 }}>Rs.{p.price}</div>
              </div>
              <div style={{ background: p.color + "22", borderRadius: 12, padding: "10px 16px", textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: p.color }}>{count}</div>
                <div style={{ fontSize: 11, color: "#7A7A90" }}>members</div>
              </div>
            </div>
            <div style={{ borderTop: "1px solid #25252D", paddingTop: 12 }}>
              {p.features.map((f, i) => (
                <div key={i} style={{ fontSize: 13, color: "#7A7A90", marginBottom: 6, display: "flex", gap: 8 }}>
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
  { id: "dashboard", icon: "📊", label: "Home" },
  { id: "members",   icon: "👥", label: "Members" },
  { id: "billing",   icon: "💰", label: "Billing" },
  { id: "plans",     icon: "📋", label: "Plans" },
];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [members, setMembers] = useState([]);

  // Jab bhi din/mahina badle (paidTill nikal jaye), automatically unpaid mark kar do
  useEffect(() => {
    setMembers(ms => applyAutoUnpaid(ms));
    const interval = setInterval(() => {
      setMembers(ms => applyAutoUnpaid(ms));
    }, 60 * 60 * 1000); // har 1 ghante mein dobara check
    return () => clearInterval(interval);
  }, []);

  const resetData = () => { setMembers([]); setTab("dashboard"); };

  const pages = { dashboard: Dashboard, members: Members, billing: Billing, plans: PlansView };
  const Page = pages[tab];

  return (
    <div style={{
      background: "#0A0A0C", minHeight: "100vh", width: "100%", maxWidth: 430, margin: "0 auto", overflowX: "hidden",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      color: "#EEEEF5", position: "relative"
    }}>
      <div style={{
        position: "sticky", top: 0, zIndex: 10,
        background: "#0A0A0CEE", backdropFilter: "blur(12px)",
        borderBottom: "1px solid #25252D",
        padding: "14px 20px 10px",
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: -0.5 }}>
          <span style={{ color: "#C8F135" }}>LIFE</span>
          <span style={{ color: "#EEEEF5" }}> FITNESS GYM</span>
        </div>
        <div style={{ fontSize: 11, color: "#7A7A90", fontWeight: 700, background: "#131316", padding: "4px 10px", borderRadius: 20 }}>
          {members.filter(m => m.status === "active").length} active
        </div>
      </div>

      <Page members={members} setMembers={setMembers} onReset={resetData} />

      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 430,
        background: "#1A1A1FF5", backdropFilter: "blur(16px)",
        borderTop: "1px solid #25252D",
        display: "flex", justifyContent: "space-around",
        padding: "8px 0 18px", zIndex: 100
      }}>
        {NAV.map(n => (
          <button key={n.id} onClick={() => setTab(n.id)} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            background: "none", border: "none", cursor: "pointer",
            color: tab === n.id ? "#C8F135" : "#45455A",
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