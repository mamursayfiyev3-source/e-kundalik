import React, { useState, useEffect, useCallback, useMemo } from "react";

// ============================================================
// Design tokens
// ============================================================
const C = {
  ink: "#20180F",
  paper: "#FBF8F1",
  panel: "#FFFFFF",
  line: "#E7E1D2",
  muted: "#8C8267",
  terracotta: "#B5482F",
  terracottaDeep: "#7E3320",
  terracottaTint: "#F4E2DB",
  gold: "#C99A3B",
  goldTint: "#F6EAC9",
  sage: "#5C7A63",
  sageTint: "#DCE8DE",
  rose: "#B0473F",
  roseTint: "#F3DCD9",
  navy: "#28323C",
};

const FONTS_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
.sms-root { font-family: 'Inter', -apple-system, sans-serif; color: ${C.ink}; }
.sms-display { font-family: 'Fraunces', Georgia, serif; }
.sms-root ::selection { background: ${C.terracottaTint}; }
.sms-scroll::-webkit-scrollbar { width: 7px; height: 7px; }
.sms-scroll::-webkit-scrollbar-thumb { background: ${C.line}; border-radius: 10px; }
`;

const SUBJECTS = ["Matematika", "Ona tili", "Ingliz tili", "Fizika", "Kimyo", "Tarix", "Jismoniy tarbiya", "Informatika"];

// ============================================================
// Storage helpers (Supabase-backed key/value store)
// ============================================================
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

async function loadKey(key, fallback) {
  if (!supabase) return fallback;
  try {
    const { data, error } = await supabase.from("kv_store").select("value").eq("key", key).maybeSingle();
    if (error || !data) return fallback;
    return JSON.parse(data.value);
  } catch (e) {
    console.error("Load error", key, e);
    return fallback;
  }
}
async function saveKey(key, value) {
  if (!supabase) return;
  try {
    await supabase.from("kv_store").upsert({ key, value: JSON.stringify(value) });
  } catch (e) {
    console.error("Storage error", key, e);
  }
}
function uid() { return Math.random().toString(36).slice(2, 10); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function fmtDate(d) {
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ============================================================
// UI atoms
// ============================================================
function Btn({ children, onClick, variant = "primary", style = {}, type = "button", disabled, small }) {
  const base = {
    border: "none", borderRadius: 9, padding: small ? "6px 12px" : "10px 18px",
    fontSize: small ? 12 : 13.5, fontWeight: 600, fontFamily: "Inter, sans-serif",
    cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.45 : 1,
    transition: "opacity .15s, transform .08s", letterSpacing: 0.1,
  };
  const variants = {
    primary: { background: C.terracotta, color: "#fff" },
    ghost: { background: "transparent", color: C.ink, border: `1px solid ${C.line}` },
    subtle: { background: C.terracottaTint, color: C.terracottaDeep },
    gold: { background: C.gold, color: "#fff" },
    danger: { background: C.roseTint, color: C.terracottaDeep },
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} style={{ ...base, ...variants[variant], ...style }}
      onMouseDown={(e) => { if (!disabled) e.currentTarget.style.transform = "scale(0.96)"; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}>
      {children}
    </button>
  );
}

function Input(props) {
  return <input {...props} style={{ border: `1px solid ${C.line}`, borderRadius: 9, padding: "9px 12px", fontSize: 13.5, color: C.ink, outline: "none", width: "100%", fontFamily: "Inter, sans-serif", background: "#fff", ...props.style }} />;
}
function Select(props) {
  return <select {...props} style={{ border: `1px solid ${C.line}`, borderRadius: 9, padding: "9px 12px", fontSize: 13.5, color: C.ink, outline: "none", width: "100%", background: "#fff", fontFamily: "Inter, sans-serif", ...props.style }}>{props.children}</select>;
}
function Card({ children, style = {} }) {
  return <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 14, padding: "1.15rem 1.35rem", boxShadow: "0 1px 2px rgba(32,24,15,0.03)", ...style }}>{children}</div>;
}
function Empty({ text }) {
  return <div style={{ fontSize: 13, color: C.muted, fontStyle: "italic", padding: "14px 0" }}>{text}</div>;
}
function Avatar({ name, size = 34, bg = C.terracottaTint, fg = C.terracottaDeep, ring }) {
  const initials = (name || "?").split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: fg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.36, flex: "none", border: ring ? `2px solid ${ring}` : "none" }}>
      {initials}
    </div>
  );
}
function Pill({ children, bg, fg }) {
  return <span style={{ background: bg, color: fg, fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999, letterSpacing: 0.2 }}>{children}</span>;
}
function SectionTitle({ children, sub, right }) {
  return (
    <div style={{ marginBottom: 20, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <div>
        <h2 className="sms-display" style={{ fontSize: 24, fontWeight: 600, color: C.ink, margin: 0, letterSpacing: -0.3 }}>{children}</h2>
        {sub && <p style={{ fontSize: 12.5, color: C.muted, margin: "4px 0 0" }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}

// ============================================================
// Root App
// ============================================================
export default function App() {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [actorName, setActorName] = useState("");
  const [selfStudentId, setSelfStudentId] = useState(null);

  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [grades, setGrades] = useState([]);
  const [exams, setExams] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    (async () => {
      const [c, s, t, a, g, e, n] = await Promise.all([
        loadKey("school:classes", []), loadKey("school:students", []), loadKey("school:teachers", []),
        loadKey("school:attendance", {}), loadKey("school:grades", []), loadKey("school:exams", []),
        loadKey("school:notifications", []),
      ]);
      setClasses(c); setStudents(s); setTeachers(t); setAttendance(a); setGrades(g); setExams(e); setNotifications(n);
      setLoading(false);
    })();
  }, []);

  const persist = {
    classes: useCallback((next) => { setClasses(next); saveKey("school:classes", next); }, []),
    students: useCallback((next) => { setStudents(next); saveKey("school:students", next); }, []),
    teachers: useCallback((next) => { setTeachers(next); saveKey("school:teachers", next); }, []),
    attendance: useCallback((next) => { setAttendance(next); saveKey("school:attendance", next); }, []),
    grades: useCallback((next) => { setGrades(next); saveKey("school:grades", next); }, []),
    exams: useCallback((next) => { setExams(next); saveKey("school:exams", next); }, []),
    notifications: useCallback((next) => { setNotifications(next); saveKey("school:notifications", next); }, []),
  };

  const notify = useCallback((current, studentName, phone, type, message) => {
    const entry = { id: uid(), studentName, phone: phone || null, type, message, timestamp: new Date().toISOString() };
    const next = [entry, ...current].slice(0, 300);
    persist.notifications(next);
    return next;
  }, [persist]);

  if (!supabase) {
    return (
      <div className="sms-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 420, padding: 24 }}>
        <style>{FONTS_CSS}</style>
        <div style={{ maxWidth: 440, textAlign: "center", color: C.terracottaDeep, fontSize: 13.5, lineHeight: 1.6 }}>
          <b>Sozlash kerak:</b> Supabase ulanish ma'lumotlari topilmadi. Vercel loyihangizda
          <code style={{ background: C.terracottaTint, padding: "1px 6px", borderRadius: 5, margin: "0 3px" }}>VITE_SUPABASE_URL</code>
          va
          <code style={{ background: C.terracottaTint, padding: "1px 6px", borderRadius: 5, margin: "0 3px" }}>VITE_SUPABASE_ANON_KEY</code>
          muhit o'zgaruvchilarini qo'shing, so'ng qayta joylashtiring (redeploy).
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="sms-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 420, color: C.muted, fontSize: 13 }}>
        <style>{FONTS_CSS}</style>
        Ma'lumotlar yuklanmoqda…
      </div>
    );
  }

  if (!role) {
    return (
      <div className="sms-root">
        <style>{FONTS_CSS}</style>
        <RoleSelect students={students} onSelect={(r, name, studentId) => { setRole(r); setActorName(name); setSelfStudentId(studentId || null); }} />
      </div>
    );
  }

  return (
    <div className="sms-root">
      <style>{FONTS_CSS}</style>
      <Dashboard
        role={role} actorName={actorName} selfStudentId={selfStudentId}
        onLogout={() => { setRole(null); setActorName(""); setSelfStudentId(null); }}
        data={{ classes, students, teachers, attendance, grades, exams, notifications }}
        setData={persist}
        notify={notify}
      />
    </div>
  );
}

// ============================================================
// Role selection
// ============================================================
function RoleSelect({ onSelect, students }) {
  const [step, setStep] = useState(null);
  const [name, setName] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [chosenStudent, setChosenStudent] = useState(null);

  const roles = [
    { key: "admin", label: "Administrator", desc: "Sinflar, o'quvchilar va o'qituvchilarni boshqarish", glyph: "\u2699\uFE0F" },
    { key: "teacher", label: "O'qituvchi", desc: "Davomat, baholar va imtihonlarni kiritish", glyph: "\u270E\uFE0F" },
    { key: "student", label: "O'quvchi", desc: "O'z davomati va baholarini ko'rish", glyph: "\uD83C\uDF93" },
    { key: "parent", label: "Ota-ona", desc: "Farzandingiz davomati va baholarini kuzatish", glyph: "\u2661" },
  ];

  const filtered = studentQuery ? students.filter((s) => s.name.toLowerCase().includes(studentQuery.toLowerCase())) : students;
  const needsStudentPick = step === "student" || step === "parent";
  const canContinue = needsStudentPick ? !!chosenStudent && (step !== "parent" || name.trim()) : name.trim().length > 1;

  return (
    <div style={{ minHeight: 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2.5rem 1rem", background: `radial-gradient(circle at 15% 10%, ${C.terracottaTint} 0%, ${C.paper} 45%)` }}>
      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <div style={{ fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: C.terracotta, fontWeight: 700, marginBottom: 8 }}>Maktab boshqaruv tizimi</div>
        <h1 className="sms-display" style={{ fontSize: 32, fontWeight: 600, color: C.ink, margin: 0, letterSpacing: -0.5 }}>Kim sifatida kirasiz?</h1>
      </div>

      {!step && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14, width: "100%", maxWidth: 680 }}>
          {roles.map((r) => (
            <button key={r.key} onClick={() => setStep(r.key)}
              style={{ textAlign: "left", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, padding: "1.3rem 1.4rem", cursor: "pointer", boxShadow: "0 1px 2px rgba(32,24,15,0.04)" }}>
              <div style={{ fontSize: 24, marginBottom: 10 }}>{r.glyph}</div>
              <div className="sms-display" style={{ fontWeight: 600, fontSize: 16.5, color: C.ink, marginBottom: 5 }}>{r.label}</div>
              <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.45 }}>{r.desc}</div>
            </button>
          ))}
        </div>
      )}

      {step && (
        <Card style={{ width: "100%", maxWidth: 430 }}>
          <div style={{ fontSize: 12.5, color: C.terracotta, fontWeight: 700, marginBottom: 12, letterSpacing: 0.3, textTransform: "uppercase" }}>
            {roles.find((r) => r.key === step).label}
          </div>

          {!needsStudentPick && (
            <>
              <label style={{ fontSize: 12.5, color: C.muted, display: "block", marginBottom: 5 }}>Ismingiz</label>
              <Input placeholder="F.I.Sh" value={name} onChange={(e) => setName(e.target.value)} />
            </>
          )}

          {needsStudentPick && (
            <>
              <label style={{ fontSize: 12.5, color: C.muted, display: "block", marginBottom: 5 }}>{step === "student" ? "Ismingizni tanlang" : "Farzandingizni tanlang"}</label>
              <Input placeholder="Qidirish…" value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} style={{ marginBottom: 8 }} />
              <div className="sms-scroll" style={{ maxHeight: 180, overflowY: "auto", border: `1px solid ${C.line}`, borderRadius: 9 }}>
                {filtered.length === 0 && <div style={{ padding: 12, fontSize: 12.5, color: C.muted }}>O'quvchi topilmadi. Administrator ro'yxatga qo'shishi kerak.</div>}
                {filtered.map((s) => (
                  <div key={s.id} onClick={() => setChosenStudent(s)}
                    style={{ padding: "9px 12px", cursor: "pointer", fontSize: 13, background: chosenStudent?.id === s.id ? C.terracottaTint : "transparent", borderBottom: `1px solid ${C.line}` }}>
                    {s.name}
                  </div>
                ))}
              </div>
              {step === "parent" && (
                <div style={{ marginTop: 10 }}>
                  <label style={{ fontSize: 12.5, color: C.muted, display: "block", marginBottom: 5 }}>Ismingiz (ota-ona)</label>
                  <Input placeholder="F.I.Sh" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
            </>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
            <Btn variant="ghost" onClick={() => { setStep(null); setChosenStudent(null); setName(""); }}>Orqaga</Btn>
            <Btn disabled={!canContinue} onClick={() => {
              if (needsStudentPick) onSelect(step, step === "student" ? chosenStudent.name : (name || "Ota-ona"), chosenStudent.id);
              else onSelect(step, name);
            }}>Davom etish</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Dashboard shell
// ============================================================
const ROLE_TABS = {
  admin: [
    { key: "overview", label: "Umumiy ko'rinish" },
    { key: "classes", label: "Sinflar" },
    { key: "students", label: "O'quvchilar" },
    { key: "teachers", label: "O'qituvchilar" },
    { key: "notifications", label: "Bildirishnomalar" },
  ],
  teacher: [
    { key: "attendance", label: "Davomat" },
    { key: "grades", label: "Kunlik baholar" },
    { key: "exams", label: "Imtihonlar" },
    { key: "notifications", label: "Bildirishnomalar" },
  ],
  student: [
    { key: "my_attendance", label: "Mening davomatim" },
    { key: "my_grades", label: "Kunlik baholarim" },
    { key: "my_exams", label: "Imtihon natijalarim" },
  ],
  parent: [
    { key: "my_attendance", label: "Davomat" },
    { key: "my_grades", label: "Kunlik baholar" },
    { key: "my_exams", label: "Imtihon natijalari" },
  ],
};
const ROLE_LABEL = { admin: "Administrator", teacher: "O'qituvchi", student: "O'quvchi", parent: "Ota-ona" };

function Dashboard({ role, actorName, selfStudentId, onLogout, data, setData, notify }) {
  const tabs = ROLE_TABS[role];
  const [tab, setTab] = useState(tabs[0].key);

  return (
    <div style={{ display: "flex", minHeight: 600, background: C.paper, borderRadius: 16, overflow: "hidden", border: `1px solid ${C.line}`, boxShadow: "0 4px 24px rgba(32,24,15,0.06)" }}>
      <div style={{ width: 226, background: C.ink, color: "#fff", padding: "1.4rem 1.05rem", display: "flex", flexDirection: "column", flex: "none" }}>
        <div className="sms-display" style={{ fontSize: 18, fontWeight: 600, marginBottom: 3 }}>Maktab tizimi</div>
        <div style={{ fontSize: 11, color: "#B8AF97", marginBottom: 24 }}>Davomat &middot; Baholar &middot; Imtihonlar</div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24, background: "rgba(255,255,255,0.07)", padding: "10px 11px", borderRadius: 12 }}>
          <Avatar name={actorName || "?"} bg="#3B3123" fg={C.gold} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{actorName}</div>
            <div style={{ fontSize: 10.5, color: "#B8AF97" }}>{ROLE_LABEL[role]}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ textAlign: "left", background: tab === t.key ? C.terracotta : "transparent", color: "#fff", border: "none", borderRadius: 9, padding: "10px 12px", fontSize: 13, cursor: "pointer", fontWeight: tab === t.key ? 600 : 400 }}>
              {t.label}
            </button>
          ))}
        </div>

        <button onClick={onLogout} style={{ background: "transparent", color: "#B8AF97", border: `1px solid rgba(255,255,255,0.15)`, borderRadius: 9, padding: "9px 11px", fontSize: 12, cursor: "pointer", marginTop: 14 }}>
          Chiqish
        </button>
      </div>

      <div className="sms-scroll" style={{ flex: 1, padding: "1.7rem 2rem", overflowY: "auto", maxHeight: 720 }}>
        {role === "admin" && <AdminPanel tab={tab} data={data} setData={setData} notify={notify} />}
        {role === "teacher" && <TeacherPanel tab={tab} actorName={actorName} data={data} setData={setData} notify={notify} />}
        {(role === "student" || role === "parent") && <PersonPanel tab={tab} data={data} studentId={selfStudentId} />}
      </div>
    </div>
  );
}

// ============================================================
// Notification helpers (simulated SMS log)
// ============================================================
function NotifBanner() {
  return (
    <div style={{ background: C.goldTint, border: `1px solid ${C.gold}55`, borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#6B4E17", marginBottom: 16, lineHeight: 1.5 }}>
      <b>Eslatma:</b> bu — ilova ichidagi simulyatsiya qilingan bildirishnoma jurnali, haqiqiy SMS emas. Real SMS yuborish uchun Eskiz.uz yoki Play Mobile kabi SMS-shlyuz xizmati va backend-server integratsiyasi kerak bo'ladi.
    </div>
  );
}
function NotificationsView({ notifications }) {
  return (
    <div>
      <SectionTitle sub="Davomat va baholar bo'yicha avtomatik yozuvlar">Bildirishnomalar</SectionTitle>
      <NotifBanner />
      {notifications.length === 0 ? <Empty text="Hali bildirishnoma yo'q." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {notifications.map((n) => (
            <div key={n.id} style={{ display: "flex", alignItems: "center", gap: 12, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "10px 14px" }}>
              <Pill bg={n.type === "absence" ? C.roseTint : C.sageTint} fg={n.type === "absence" ? C.terracottaDeep : "#254531"}>
                {n.type === "absence" ? "Davomat" : "Baho"}
              </Pill>
              <div style={{ flex: 1, fontSize: 12.5 }}>{n.message}</div>
              <div style={{ fontSize: 11, color: C.muted, whiteSpace: "nowrap" }}>{n.phone || "raqam yo'q"}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Admin panel
// ============================================================
function AdminPanel({ tab, data, setData }) {
  const { classes, students, teachers, attendance, notifications } = data;
  const [newClass, setNewClass] = useState("");
  const [newStudent, setNewStudent] = useState({ name: "", classId: "", phone: "" });
  const [newTeacher, setNewTeacher] = useState({ name: "", subject: SUBJECTS[0] });

  if (tab === "overview") {
    const todaySuffix = `|${todayStr()}`;
    let presentToday = 0, totalMarks = 0;
    Object.entries(attendance).forEach(([k, v]) => {
      if (k.endsWith(todaySuffix)) Object.values(v).forEach((st) => { totalMarks++; if (st === "bor") presentToday++; });
    });
    const rate = totalMarks ? Math.round((presentToday / totalMarks) * 100) : null;

    return (
      <div>
        <SectionTitle sub="Tizimning umumiy holati">Umumiy ko'rinish</SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: 12 }}>
          {[["Sinflar", classes.length, C.terracottaTint, C.terracottaDeep], ["O'quvchilar", students.length, C.sageTint, "#254531"], ["O'qituvchilar", teachers.length, C.goldTint, "#6B4E17"], ["Bugungi davomat", rate === null ? "—" : `${rate}%`, C.terracottaTint, C.terracottaDeep]].map(([label, value, bg, fg]) => (
            <div key={label} style={{ background: bg, borderRadius: 14, padding: "1.1rem 1.2rem" }}>
              <div style={{ fontSize: 12, color: fg, marginBottom: 5, fontWeight: 600 }}>{label}</div>
              <div className="sms-display" style={{ fontSize: 30, fontWeight: 600, color: C.ink }}>{value}</div>
            </div>
          ))}
        </div>
        {classes.length === 0 && <Card style={{ marginTop: 18 }}><Empty text="Hali sinflar qo'shilmagan. 'Sinflar' bo'limidan boshlang." /></Card>}
      </div>
    );
  }

  if (tab === "classes") {
    return (
      <div>
        <SectionTitle sub="Sinflarni yarating va boshqaring">Sinflar</SectionTitle>
        <Card style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <Input placeholder="Masalan: 5-A" value={newClass} onChange={(e) => setNewClass(e.target.value)} />
            <Btn onClick={() => { if (!newClass.trim()) return; setData.classes([...classes, { id: uid(), name: newClass.trim() }]); setNewClass(""); }}>Qo'shish</Btn>
          </div>
        </Card>
        {classes.length === 0 ? <Empty text="Hali sinflar yo'q." /> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px,1fr))", gap: 10 }}>
            {classes.map((c) => {
              const count = students.filter((s) => s.classId === c.id).length;
              return (
                <Card key={c.id}>
                  <div className="sms-display" style={{ fontWeight: 600, fontSize: 16, color: C.ink }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{count} o'quvchi</div>
                  <Btn variant="danger" small style={{ marginTop: 10 }} onClick={() => setData.classes(classes.filter((x) => x.id !== c.id))}>O'chirish</Btn>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (tab === "students") {
    return (
      <div>
        <SectionTitle sub="O'quvchilarni ro'yxatga qo'shing, ota-ona raqamini kiriting">O'quvchilar</SectionTitle>
        <Card style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Input placeholder="F.I.Sh" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} style={{ flex: 2, minWidth: 160 }} />
            <Select value={newStudent.classId} onChange={(e) => setNewStudent({ ...newStudent, classId: e.target.value })} style={{ flex: 1, minWidth: 130 }}>
              <option value="">Sinf tanlang</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input placeholder="Ota-ona raqami (+998...)" value={newStudent.phone} onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })} style={{ flex: 1, minWidth: 170 }} />
            <Btn onClick={() => {
              if (!newStudent.name.trim() || !newStudent.classId) return;
              setData.students([...students, { id: uid(), name: newStudent.name.trim(), classId: newStudent.classId, phone: newStudent.phone.trim() }]);
              setNewStudent({ name: "", classId: "", phone: "" });
            }}>Qo'shish</Btn>
          </div>
          {classes.length === 0 && <Empty text="Avval kamida bitta sinf yarating." />}
        </Card>
        {students.length === 0 ? <Empty text="Hali o'quvchilar yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {students.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 13px" }}>
                <Avatar name={s.name} size={30} />
                <div style={{ flex: 1, fontSize: 13 }}>{s.name}</div>
                <div style={{ fontSize: 11.5, color: C.muted }}>{s.phone || "raqam yo'q"}</div>
                <Pill bg={C.sageTint} fg="#254531">{classes.find((c) => c.id === s.classId)?.name || "—"}</Pill>
                <Btn variant="danger" small onClick={() => setData.students(students.filter((x) => x.id !== s.id))}>O'chirish</Btn>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === "teachers") {
    return (
      <div>
        <SectionTitle sub="O'qituvchilarni ro'yxatga qo'shing">O'qituvchilar</SectionTitle>
        <Card style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Input placeholder="F.I.Sh" value={newTeacher.name} onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })} style={{ flex: 2, minWidth: 160 }} />
            <Select value={newTeacher.subject} onChange={(e) => setNewTeacher({ ...newTeacher, subject: e.target.value })} style={{ flex: 1, minWidth: 140 }}>
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Btn onClick={() => { if (!newTeacher.name.trim()) return; setData.teachers([...teachers, { id: uid(), name: newTeacher.name.trim(), subject: newTeacher.subject }]); setNewTeacher({ name: "", subject: SUBJECTS[0] }); }}>Qo'shish</Btn>
          </div>
        </Card>
        {teachers.length === 0 ? <Empty text="Hali o'qituvchilar yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {teachers.map((t) => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 13px" }}>
                <Avatar name={t.name} size={30} bg={C.sageTint} fg="#254531" />
                <div style={{ flex: 1, fontSize: 13 }}>{t.name}</div>
                <Pill bg={C.goldTint} fg="#6B4E17">{t.subject}</Pill>
                <Btn variant="danger" small onClick={() => setData.teachers(teachers.filter((x) => x.id !== t.id))}>O'chirish</Btn>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === "notifications") return <NotificationsView notifications={notifications} />;

  return null;
}

// ============================================================
// Teacher panel
// ============================================================
function TeacherPanel({ tab, actorName, data, setData, notify }) {
  const { classes, students, attendance, grades, exams, notifications } = data;
  const [selectedClass, setSelectedClass] = useState(classes[0]?.id || "");
  const [date, setDate] = useState(todayStr());

  useEffect(() => { if (!selectedClass && classes.length) setSelectedClass(classes[0].id); }, [classes]);

  const classStudents = students.filter((s) => s.classId === selectedClass);

  if (classes.length === 0) {
    return <div><SectionTitle>Xush kelibsiz, {actorName}</SectionTitle><Empty text="Hozircha tizimda sinflar mavjud emas. Administrator sinf va o'quvchilarni qo'shishini kuting." /></div>;
  }

  const ClassPicker = (
    <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
      <Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} style={{ maxWidth: 200 }}>
        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      {tab === "attendance" && <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 170 }} />}
    </div>
  );

  if (tab === "attendance") {
    const key = `${selectedClass}|${date}`;
    const dayRecord = attendance[key] || {};

    const setStatus = (student, status) => {
      const next = { ...attendance, [key]: { ...dayRecord, [student.id]: status } };
      setData.attendance(next);
      if (status === "yoq") {
        notify(notifications, student.name, student.phone, "absence", `${student.name} ${fmtDate(date)} kuni darsga kelmadi.`);
      }
    };

    const STATUS = [
      { key: "bor", label: "Bor", bg: C.sageTint, fg: "#254531" },
      { key: "yoq", label: "Yo'q", bg: C.roseTint, fg: C.terracottaDeep },
      { key: "kech", label: "Kechikdi", bg: C.goldTint, fg: "#6B4E17" },
    ];

    return (
      <div>
        <SectionTitle sub="Tanlangan sana uchun davomatni belgilang">Davomat</SectionTitle>
        {ClassPicker}
        {classStudents.length === 0 ? <Empty text="Bu sinfda o'quvchilar yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {classStudents.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 13px" }}>
                <Avatar name={s.name} size={30} />
                <div style={{ flex: 1, fontSize: 13 }}>{s.name}</div>
                <div style={{ display: "flex", gap: 5 }}>
                  {STATUS.map((st) => (
                    <button key={st.key} onClick={() => setStatus(s, st.key)}
                      style={{ fontSize: 11.5, padding: "6px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 600, background: dayRecord[s.id] === st.key ? st.bg : "#F2EFE6", color: dayRecord[s.id] === st.key ? st.fg : C.muted }}>
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === "grades") {
    return <GradeEntry classStudents={classStudents} grades={grades} setGrades={setData.grades} actorName={actorName} picker={ClassPicker} notifications={notifications} notify={notify} />;
  }

  if (tab === "exams") {
    return <ExamManager classes={classes} students={students} exams={exams} setExams={setData.exams} grades={grades} setGrades={setData.grades} actorName={actorName} notifications={notifications} notify={notify} />;
  }

  if (tab === "notifications") return <NotificationsView notifications={notifications} />;

  return null;
}

function GradeEntry({ classStudents, grades, setGrades, actorName, picker, notifications, notify }) {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [scores, setScores] = useState({});

  const submit = () => {
    const entries = Object.entries(scores).filter(([, v]) => v !== "" && v !== undefined);
    if (entries.length === 0) return;
    const newGrades = entries.map(([studentId, score]) => ({ id: uid(), studentId, subject, score: Number(score), maxScore: 100, type: "kundalik", date: todayStr(), teacherName: actorName }));
    setGrades([...grades, ...newGrades]);

    let log = notifications;
    entries.forEach(([studentId, score]) => {
      const st = classStudents.find((s) => s.id === studentId);
      if (st) log = notify(log, st.name, st.phone, "grade", `${st.name} ${subject} fanidan ${score} baho oldi (${todayStr()}).`);
    });
    setScores({});
  };

  return (
    <div>
      <SectionTitle sub="Tanlangan sinf o'quvchilariga kundalik baho qo'ying">Kunlik baholar</SectionTitle>
      {picker}
      <div style={{ marginBottom: 14, maxWidth: 220 }}>
        <Select value={subject} onChange={(e) => setSubject(e.target.value)}>
          {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      {classStudents.length === 0 ? <Empty text="Bu sinfda o'quvchilar yo'q." /> : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {classStudents.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 11, padding: "9px 13px" }}>
                <Avatar name={s.name} size={30} />
                <div style={{ flex: 1, fontSize: 13 }}>{s.name}</div>
                <Input type="number" min="0" max="100" placeholder="0-100" value={scores[s.id] ?? ""} onChange={(e) => setScores({ ...scores, [s.id]: e.target.value })} style={{ width: 84 }} />
              </div>
            ))}
          </div>
          <Btn style={{ marginTop: 16 }} onClick={submit}>Baholarni saqlash</Btn>
        </>
      )}

      <div style={{ height: 1, background: C.line, margin: "26px 0 20px" }} />

      <h3 className="sms-display" style={{ fontSize: 16, fontWeight: 600, color: C.ink, margin: "0 0 12px" }}>So'nggi qo'yilgan baholar</h3>
      {grades.slice(-10).reverse().length === 0 ? <Empty text="Hali baho qo'yilmagan." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 0, border: `1px solid ${C.line}`, borderRadius: 11, overflow: "hidden" }}>
          {grades.slice(-10).reverse().map((g, i) => {
            const st = classStudents.find((s) => s.id === g.studentId);
            return (
              <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 14px", background: i % 2 ? "#fff" : "#FCFAF4", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                <div style={{ flex: 1, fontSize: 12.5, fontWeight: 600 }}>{st ? st.name : "?"}</div>
                <div style={{ fontSize: 12, color: C.muted, minWidth: 110 }}>{g.subject}</div>
                <div style={{ fontSize: 12, color: C.muted, minWidth: 90 }}>{fmtDate(g.date)}</div>
                <div className="sms-display" style={{ fontSize: 16, fontWeight: 600, color: C.terracottaDeep, minWidth: 30, textAlign: "right" }}>{g.score}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ExamManager({ classes, students, exams, setExams, grades, setGrades, actorName, notifications, notify }) {
  const [form, setForm] = useState({ title: "", classId: classes[0]?.id || "", subject: SUBJECTS[0], date: todayStr() });
  const [openExam, setOpenExam] = useState(null);
  const [scores, setScores] = useState({});
  const [viewExam, setViewExam] = useState(null);

  const createExam = () => {
    if (!form.title.trim() || !form.classId) return;
    setExams([...exams, { id: uid(), ...form, title: form.title.trim(), createdBy: actorName }]);
    setForm({ ...form, title: "" });
  };

  const examStudents = openExam ? students.filter((s) => s.classId === openExam.classId) : [];

  const saveExamScores = () => {
    const entries = Object.entries(scores).filter(([, v]) => v !== "" && v !== undefined);
    if (!openExam || entries.length === 0) return;
    const newGrades = entries.map(([studentId, score]) => ({ id: uid(), studentId, subject: openExam.subject, score: Number(score), maxScore: 100, type: "imtihon", date: openExam.date, teacherName: actorName, examTitle: openExam.title, examId: openExam.id }));
    setGrades([...grades, ...newGrades]);

    let log = notifications;
    entries.forEach(([studentId, score]) => {
      const st = examStudents.find((s) => s.id === studentId);
      if (st) log = notify(log, st.name, st.phone, "grade", `${st.name} "${openExam.title}" imtihonidan ${score} ball oldi.`);
    });

    setScores({});
    setViewExam(openExam);
    setOpenExam(null);
  };

  return (
    <div>
      <SectionTitle sub="Imtihon yarating, natijalarni kiriting va eng yuqori ballni ko'ring">Imtihonlar</SectionTitle>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Input placeholder="Imtihon nomi (masalan: 2-chorak nazorat)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ flex: 2, minWidth: 200 }} />
          <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} style={{ flex: 1, minWidth: 120 }}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} style={{ flex: 1, minWidth: 140 }}>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} style={{ flex: 1, minWidth: 140 }} />
          <Btn onClick={createExam}>Yaratish</Btn>
        </div>
      </Card>

      {exams.length === 0 ? <Empty text="Hali imtihon yaratilmagan." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {exams.slice().reverse().map((ex) => {
            const cls = classes.find((c) => c.id === ex.classId);
            const results = grades.filter((g) => g.examId === ex.id);
            return (
              <div key={ex.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 11, padding: "11px 15px" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: C.ink }}>{ex.title}</div>
                  <div style={{ fontSize: 11.5, color: C.muted }}>{cls?.name} &middot; {ex.subject} &middot; {fmtDate(ex.date)} &middot; {results.length} natija kiritilgan</div>
                </div>
                {results.length > 0 && <Btn variant="ghost" small onClick={() => setViewExam(ex)}>Natijalarni ko'rish</Btn>}
                <Btn variant="subtle" small onClick={() => { setOpenExam(ex); setScores({}); }}>Ball kiritish</Btn>
              </div>
            );
          })}
        </div>
      )}

      {openExam && (
        <Modal onClose={() => setOpenExam(null)} title={openExam.title} sub={`${openExam.subject} \u00B7 ${fmtDate(openExam.date)}`}>
          {examStudents.length === 0 ? <Empty text="Bu sinfda o'quvchilar yo'q." /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {examStudents.map((s) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ flex: 1, fontSize: 13 }}>{s.name}</div>
                  <Input type="number" min="0" max="100" placeholder="0-100" value={scores[s.id] ?? ""} onChange={(e) => setScores({ ...scores, [s.id]: e.target.value })} style={{ width: 84 }} />
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
            <Btn variant="ghost" onClick={() => setOpenExam(null)}>Bekor qilish</Btn>
            <Btn onClick={saveExamScores}>Saqlash</Btn>
          </div>
        </Modal>
      )}

      {viewExam && (
        <Modal onClose={() => setViewExam(null)} title={viewExam.title} sub={`${viewExam.subject} \u00B7 ${fmtDate(viewExam.date)}`}>
          <ExamResultsTable exam={viewExam} grades={grades} students={students} />
        </Modal>
      )}
    </div>
  );
}

function ExamResultsTable({ exam, grades, students }) {
  const results = grades.filter((g) => g.examId === exam.id)
    .map((g) => ({ ...g, student: students.find((s) => s.id === g.studentId) }))
    .filter((r) => r.student)
    .sort((a, b) => b.score - a.score);

  const topScore = results.length ? results[0].score : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {results.map((r, i) => {
        const isTop = r.score === topScore;
        return (
          <div key={r.id} style={{
            display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 10,
            background: isTop ? C.sageTint : "#FCFAF4", border: `1px solid ${isTop ? "#5C7A6355" : C.line}`,
          }}>
            <div className="sms-display" style={{ fontSize: 13, fontWeight: 600, color: C.muted, width: 20 }}>{i + 1}</div>
            <Avatar name={r.student.name} size={28} bg={isTop ? "#c8dbcc" : C.terracottaTint} fg={isTop ? "#254531" : C.terracottaDeep} />
            <div style={{ flex: 1, fontSize: 13, fontWeight: isTop ? 700 : 500 }}>{r.student.name}</div>
            {isTop && <Pill bg="#5C7A63" fg="#fff">{"\uD83C\uDFC6"} Eng yuqori ball</Pill>}
            <div className="sms-display" style={{ fontSize: 19, fontWeight: 700, color: isTop ? "#254531" : C.terracottaDeep }}>{r.score}</div>
          </div>
        );
      })}
    </div>
  );
}

function Modal({ children, onClose, title, sub }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(32,24,15,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }} onClick={onClose}>
      <div className="sms-scroll" style={{ background: "#fff", borderRadius: 16, padding: "1.5rem 1.7rem", width: 440, maxHeight: "82vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="sms-display" style={{ fontWeight: 600, fontSize: 17, color: C.ink, marginBottom: 2 }}>{title}</div>
        {sub && <div style={{ fontSize: 12, color: C.muted, marginBottom: 16 }}>{sub}</div>}
        {children}
      </div>
    </div>
  );
}

// ============================================================
// Student / Parent panel
// ============================================================
function PersonPanel({ tab, data, studentId }) {
  const { students, classes, attendance, grades, exams } = data;
  const student = students.find((s) => s.id === studentId);
  if (!student) return <Empty text="O'quvchi topilmadi." />;

  const cls = classes.find((c) => c.id === student.classId);
  const myGrades = grades.filter((g) => g.studentId === studentId);
  const myAttendance = Object.entries(attendance)
    .filter(([k]) => k.startsWith(student.classId + "|"))
    .map(([k, v]) => ({ date: k.split("|")[1], status: v[studentId] }))
    .filter((r) => r.status)
    .sort((a, b) => b.date.localeCompare(a.date));

  if (tab === "my_attendance") {
    const total = myAttendance.length;
    const present = myAttendance.filter((r) => r.status === "bor").length;
    const rate = total ? Math.round((present / total) * 100) : null;
    const LABEL = { bor: "Bor", yoq: "Yo'q", kech: "Kechikdi" };
    const COLOR = { bor: [C.sageTint, "#254531"], yoq: [C.roseTint, C.terracottaDeep], kech: [C.goldTint, "#6B4E17"] };

    return (
      <div>
        <SectionTitle sub={`${student.name} \u00B7 ${cls?.name || "—"}`}>Davomat</SectionTitle>
        <Card style={{ marginBottom: 20, display: "inline-block" }}>
          <div style={{ fontSize: 12, color: C.terracottaDeep, fontWeight: 600 }}>Davomat foizi</div>
          <div className="sms-display" style={{ fontSize: 34, fontWeight: 600, color: C.ink }}>{rate === null ? "—" : `${rate}%`}</div>
        </Card>
        {myAttendance.length === 0 ? <Empty text="Hali davomat ma'lumoti yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0, border: `1px solid ${C.line}`, borderRadius: 11, overflow: "hidden" }}>
            {myAttendance.map((r, i) => {
              const [bg, fg] = COLOR[r.status];
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: i % 2 ? "#fff" : "#FCFAF4", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                  <span style={{ width: 110, color: C.muted, fontSize: 12.5 }}>{fmtDate(r.date)}</span>
                  <Pill bg={bg} fg={fg}>{LABEL[r.status]}</Pill>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (tab === "my_grades") {
    const daily = myGrades.filter((g) => g.type === "kundalik").sort((a, b) => b.date.localeCompare(a.date));
    const bySubject = {};
    daily.forEach((g) => { (bySubject[g.subject] ||= []).push(g.score); });

    return (
      <div>
        <SectionTitle sub={`${student.name} \u00B7 ${cls?.name || "—"}`}>Kunlik baholar</SectionTitle>
        {Object.keys(bySubject).length === 0 ? <Empty text="Hali baho qo'yilmagan." /> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 10, marginBottom: 22 }}>
            {Object.entries(bySubject).map(([subj, arr]) => {
              const avg = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
              return (
                <div key={subj} style={{ background: C.terracottaTint, borderRadius: 14, padding: "1rem 1.1rem" }}>
                  <div style={{ fontSize: 12, color: C.terracottaDeep, fontWeight: 600 }}>{subj}</div>
                  <div className="sms-display" style={{ fontSize: 26, fontWeight: 600, color: C.ink }}>{avg}</div>
                  <div style={{ fontSize: 10.5, color: C.muted }}>{arr.length} ta baho</div>
                </div>
              );
            })}
          </div>
        )}
        <div style={{ height: 1, background: C.line, margin: "4px 0 18px" }} />
        <h3 className="sms-display" style={{ fontSize: 16, fontWeight: 600, color: C.ink, margin: "0 0 12px" }}>Tafsilotlar</h3>
        {daily.length === 0 ? <Empty text="Ma'lumot yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 0, border: `1px solid ${C.line}`, borderRadius: 11, overflow: "hidden" }}>
            {daily.map((g, i) => (
              <div key={g.id} style={{ display: "flex", gap: 12, padding: "9px 14px", alignItems: "center", background: i % 2 ? "#fff" : "#FCFAF4", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                <span style={{ width: 100, color: C.muted, fontSize: 12 }}>{fmtDate(g.date)}</span>
                <span style={{ flex: 1, color: C.ink, fontSize: 12.5 }}>{g.subject}</span>
                <span className="sms-display" style={{ fontWeight: 700, color: C.terracottaDeep, fontSize: 16 }}>{g.score}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === "my_exams") {
    const examGrades = myGrades.filter((g) => g.type === "imtihon").sort((a, b) => b.date.localeCompare(a.date));
    return (
      <div>
        <SectionTitle sub={`${student.name} \u00B7 ${cls?.name || "—"}`}>Imtihon natijalari</SectionTitle>
        {examGrades.length === 0 ? <Empty text="Hali imtihon natijalari yo'q." /> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {examGrades.map((g) => {
              const examId = g.examId;
              const allForExam = examId ? grades.filter((gr) => gr.examId === examId) : [];
              const topScore = allForExam.length ? Math.max(...allForExam.map((gr) => gr.score)) : null;
              const isTop = topScore !== null && g.score === topScore;
              return (
                <div key={g.id} style={{ background: isTop ? C.sageTint : "#fff", border: `1px solid ${isTop ? "#5C7A6355" : C.line}`, borderRadius: 12, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{g.examTitle || g.subject}</div>
                    <div style={{ fontSize: 11.5, color: C.muted }}>{g.subject} &middot; {fmtDate(g.date)}</div>
                  </div>
                  {isTop && <Pill bg="#5C7A63" fg="#fff">{"\uD83C\uDFC6"} Eng yuqori ball</Pill>}
                  <div className="sms-display" style={{ fontSize: 24, fontWeight: 700, color: isTop ? "#254531" : C.terracottaDeep }}>{g.score}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return null;
}
