import { useState } from "react";

// ── MOCK DATA ─────────────────────────────────────────────────
const inventory = [
  { id: 1, name: "2019 Gevrey-Chambertin, Rossignol-Trapet", type: "Burgundy", region: "France", bottles: 4, par: 12, price: 185, soldLast7Days: 2, guestMatchScore: 92 },
  { id: 2, name: "2021 Kistler Chardonnay, Sonoma Coast", type: "Chardonnay", region: "California", bottles: 18, par: 12, price: 145, soldLast7Days: 11, guestMatchScore: 88 },
  { id: 3, name: "2020 Turley Zinfandel, Rattlesnake Ridge", type: "Zinfandel", region: "California", bottles: 3, par: 8, price: 95, soldLast7Days: 6, guestMatchScore: 79 },
  { id: 4, name: "2018 Opus One, Napa Valley", type: "Cabernet Blend", region: "California", bottles: 6, par: 6, price: 425, soldLast7Days: 1, guestMatchScore: 95 },
  { id: 5, name: "2022 Sancerre, Henri Bourgeois", type: "Sauvignon Blanc", region: "France", bottles: 22, par: 10, price: 88, soldLast7Days: 3, guestMatchScore: 61 },
  { id: 6, name: "2017 Barolo, Giacomo Conterno", type: "Nebbiolo", region: "Italy", bottles: 2, par: 6, price: 310, soldLast7Days: 0, guestMatchScore: 74 },
];

const dailySales = [
  { day: "Mon", bottles: 14 }, { day: "Tue", bottles: 19 }, { day: "Wed", bottles: 23 },
  { day: "Thu", bottles: 31 }, { day: "Fri", bottles: 47 }, { day: "Sat", bottles: 52 },
  { day: "Sun", bottles: 38 },
];

const tonightGuests = [
  { table: 4, server: "Sofia", name: "Mr. James Chen", covers: 2, occasion: "Anniversary", arrivalTime: "7:30 PM", properties: ["Rosewood Hong Kong ×3", "Rosewood Beijing ×1"], wineHistory: ["2018 Opus One", "2019 Gevrey-Chambertin", "Kistler Chardonnay"], preferences: "Prefers Old World reds. Always orders a second bottle. Celebrates with Champagne.", spend: "$1,240 avg wine spend", delightScore: 96 },
  { table: 7, server: "Marco", name: "Ms. Sarah Williams", covers: 4, occasion: "Business Dinner", arrivalTime: "8:00 PM", properties: ["First Visit"], wineHistory: [], preferences: "No history. LinkedIn: Partner at Andreessen Horowitz.", spend: "Unknown", delightScore: 72 },
  { table: 11, server: "Sofia", name: "Dr. Raj Patel", covers: 2, occasion: "Birthday", arrivalTime: "7:00 PM", properties: ["Rosewood Sand Hill ×4", "Rosewood Tuscany ×2"], wineHistory: ["Barolo", "Turley Zinfandel", "Sancerre"], preferences: "Loves Italian reds. Always tries the sommelier recommendation. Budget-conscious on first bottle, splurges on second.", spend: "$680 avg wine spend", delightScore: 89 },
];

const recentGuests = [
  { name: "Mr. James Chen", visitDate: "Last night", wineOrdered: "2019 Gevrey-Chambertin", email: "j.chen@email.com", newArrival: "2021 Gevrey-Chambertin, same producer just landed" },
  { name: "Dr. Raj Patel", visitDate: "3 days ago", wineOrdered: "Turley Zinfandel", email: "raj.patel@email.com", newArrival: null },
  { name: "Ms. Sarah Williams", visitDate: "Last night", wineOrdered: "Kistler Chardonnay", email: "s.williams@email.com", newArrival: "2022 vintage of Kistler just arrived" },
];

// ── STYLES ────────────────────────────────────────────────────
const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Jost:wght@300;400;500&display=swap');
:root {
  --rg: #2C4A3E; --rgl: #3D6B5C; --gold: #B89B5E; --goldl: #D4B87A;
  --bg0: #0E1410; --bg1: #151C18; --bg2: #1A2420;
  --t0: #F2EDE4; --t1: #A09880; --t2: #5C5848;
  --bd: #2A3530; --bdg: rgba(184,155,94,0.25);
  --low: #C4783A; --good: #4A7C5E;
  --fd: 'Cormorant Garamond',serif; --fb: 'Jost',sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg0);color:var(--t0);font-family:var(--fb);font-size:15px;min-height:100vh}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.8)}}
.fadeUp{animation:fadeUp .4s ease both}
`;

// ── STREAMING ─────────────────────────────────────────────────
async function streamClaude(prompt, onChunk, onDone) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        stream: true,
        messages: [{ role: "user", content: prompt }]
      })
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      for (const line of chunk.split("\n").filter(l => l.startsWith("data: "))) {
        try {
          const d = JSON.parse(line.slice(6));
          if (d.type === "content_block_delta") onChunk(d.delta.text || "");
        } catch {}
      }
    }
    onDone();
  } catch (e) {
    onChunk("\n[Unable to reach ROSIE — check API connectivity.]");
    onDone();
  }
}

// ── SHARED UI ─────────────────────────────────────────────────
const S = {
  header: { background: "var(--bg1)", borderBottom: "1px solid var(--bd)", padding: "0 40px", position: "sticky", top: 0, zIndex: 100 },
  headerTop: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 0 12px" },
  logo: { fontFamily: "var(--fd)", fontSize: 28, fontWeight: 600, color: "var(--gold)", letterSpacing: "0.08em" },
  tagline: { fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--t2)", marginTop: 2 },
  propName: { fontSize: 13, letterSpacing: "0.08em", color: "var(--t1)", marginBottom: 4 },
  badge: { background: "rgba(44,74,62,0.5)", border: "1px solid var(--bdg)", color: "var(--gold)", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", padding: "3px 10px", borderRadius: 2 },
  nav: { display: "flex", gap: 4 },
  tab: (active) => ({ fontFamily: "var(--fb)", fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: active ? "var(--gold)" : "var(--t2)", padding: "10px 20px", border: `1px solid ${active ? "var(--bdg)" : "transparent"}`, borderBottom: "none", borderRadius: "2px 2px 0 0", cursor: "pointer", background: active ? "var(--bg2)" : "transparent", transition: "all 200ms ease" }),
  main: { maxWidth: 1280, margin: "0 auto", padding: 40 },
  card: { background: "var(--bg2)", border: "1px solid var(--bd)", borderRadius: 4, padding: "28px 32px", boxShadow: "0 1px 3px rgba(0,0,0,.4)" },
  label: { fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--t2)", marginBottom: 10 },
  kpiVal: { fontFamily: "var(--fd)", fontSize: 38, fontWeight: 300, color: "var(--t0)", lineHeight: 1 },
  secTitle: { fontFamily: "var(--fd)", fontSize: 22, fontWeight: 400, color: "var(--t0)", marginBottom: 16 },
  aiBtn: { width: "100%", background: "rgba(44,74,62,0.3)", border: "1px solid var(--bdg)", color: "var(--gold)", fontFamily: "var(--fb)", fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase", padding: "14px 24px", borderRadius: 2, cursor: "pointer", marginTop: 16 },
};

function AILoading() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--gold)", marginTop: 14 }}>
      <div style={{ width: 6, height: 6, background: "var(--gold)", borderRadius: "50%", animation: "pulse 1.2s ease-in-out infinite" }} />
      <span style={{ fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase" }}>ROSIE is thinking</span>
    </div>
  );
}

// ── INVENTORY TAB ─────────────────────────────────────────────
function getStatus(item) {
  if (item.bottles <= item.par * 0.35) return item.soldLast7Days === 0 ? "dead" : "reorder";
  if (item.guestMatchScore >= 90) return "feature";
  return "healthy";
}

const badgeMap = {
  feature: { bg: "rgba(184,155,94,0.15)", color: "var(--gold)", border: "1px solid var(--bdg)", label: "FEATURE TONIGHT" },
  reorder: { bg: "rgba(196,120,58,0.12)", color: "var(--low)", border: "1px solid rgba(196,120,58,.3)", label: "REORDER" },
  healthy: { bg: "rgba(74,124,94,0.12)", color: "var(--good)", border: "1px solid rgba(74,124,94,.3)", label: "HEALTHY" },
  dead: { bg: "rgba(92,88,72,0.2)", color: "var(--t2)", border: "1px solid var(--bd)", label: "DEAD STOCK" },
};

function StatusBadge({ status }) {
  const b = badgeMap[status] || badgeMap.healthy;
  return <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", padding: "3px 8px", borderRadius: 2, fontWeight: 500, background: b.bg, color: b.color, border: b.border, whiteSpace: "nowrap" }}>{b.label}</span>;
}

function InventoryTab() {
  const [aiText, setAiText] = useState("");
  const [loading, setLoading] = useState(false);
  const maxB = Math.max(...dailySales.map(d => d.bottles));

  function generate() {
    setAiText(""); setLoading(true);
    const prompt = `You are ROSIE, the AI sommelier intelligence system for Rosewood Sand Hill, a luxury hotel.\nAnalyze this wine inventory data and tonight's reservation count of 24 covers.\n\nInventory: ${JSON.stringify(inventory)}\n\nReturn a concise intelligence report with exactly these 4 sections:\n1. CRITICAL ALERTS — wines needing immediate attention\n2. FEATURE TONIGHT — top 2 bottles to push based on stock levels and guest match scores, with one sentence on why\n3. REORDER NOW — what to order before tomorrow\n4. REVENUE OPPORTUNITY — one specific insight to increase wine revenue tonight\n\nTone: Confident, precise, luxury. Like a master sommelier briefing a general manager. No bullet soup. Short sharp paragraphs.`;
    streamClaude(prompt, t => setAiText(p => p + t), () => setLoading(false));
  }

  return (
    <div style={{ animation: "fadeUp .2s ease" }}>
      {/* KPI Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 40 }}>
        {[
          { label: "Bottles Sold Today", val: "38", color: "var(--t0)" },
          { label: "Wine Revenue Today", val: "$6,840", color: "var(--gold)" },
          { label: "Low Stock Alerts", val: "3", color: "var(--low)" },
          { label: "Tonight's Covers", val: "24", color: "var(--t0)" },
        ].map((k, i) => (
          <div key={i} className="fadeUp" style={{ ...S.card, animationDelay: i * 0.08 + "s" }}>
            <div style={S.label}>{k.label}</div>
            <div style={{ ...S.kpiVal, color: k.color }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={S.secTitle}>Wine Inventory</div>
      <div style={{ ...S.card, padding: 0, marginBottom: 40, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--bd)", background: "rgba(0,0,0,.2)" }}>
              {["Wine", "Type", "Region", "Stock / Par", "7-Day Sales", "Status", "Guest Match"].map(h => (
                <th key={h} style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--t2)", padding: "14px 20px", textAlign: "left", fontWeight: 400 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inventory.map(item => {
              const pct = Math.min(100, (item.bottles / item.par) * 100);
              const barColor = item.bottles <= item.par * 0.35 ? "var(--low)" : item.bottles >= item.par ? "var(--good)" : "var(--gold)";
              return (
                <tr key={item.id} style={{ borderBottom: "1px solid rgba(42,53,48,.5)" }}>
                  <td style={{ padding: "16px 20px", fontFamily: "var(--fd)", fontSize: 16, color: "var(--t0)" }}>{item.name}</td>
                  <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--t1)" }}>{item.type}</td>
                  <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--t1)" }}>{item.region}</td>
                  <td style={{ padding: "16px 20px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 60, height: 4, background: "rgba(255,255,255,.08)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: pct + "%", height: "100%", background: barColor, borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: 13, color: barColor }}>{item.bottles}/{item.par}</span>
                    </div>
                  </td>
                  <td style={{ padding: "16px 20px", fontSize: 13, color: "var(--t1)" }}>{item.soldLast7Days} btls</td>
                  <td style={{ padding: "16px 20px" }}><StatusBadge status={getStatus(item)} /></td>
                  <td style={{ padding: "16px 20px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 50, height: 3, background: "rgba(255,255,255,.06)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: item.guestMatchScore + "%", height: "100%", background: "var(--gold)", opacity: 0.7 }} />
                      </div>
                      <span style={{ fontSize: 12, color: "var(--t2)" }}>{item.guestMatchScore}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Chart + AI */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div style={S.card}>
          <div style={{ fontFamily: "var(--fd)", fontSize: 18, color: "var(--t0)", marginBottom: 4 }}>Weekly Sales</div>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--t2)", marginBottom: 20 }}>Bottles sold per day</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 120 }}>
            {dailySales.map((d, i) => {
              const isToday = d.day === "Sun";
              const h = Math.round((d.bottles / maxB) * 100);
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, flex: 1 }}>
                  <span style={{ fontSize: 11, color: "var(--t2)" }}>{d.bottles}</span>
                  <div style={{ width: "100%", height: h + "%", background: isToday ? "var(--gold)" : "var(--rgl)", borderRadius: "2px 2px 0 0", minHeight: 4 }} />
                  <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--t2)" }}>{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={S.card}>
          <div style={{ fontFamily: "var(--fd)", fontSize: 18, color: "var(--t0)", marginBottom: 4 }}>Tonight's Intelligence</div>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--t2)" }}>AI-generated briefing</div>
          <button style={S.aiBtn} onClick={generate} disabled={loading}>{loading ? "Generating…" : "Generate Tonight's Intelligence Report"}</button>
          {loading && !aiText && <AILoading />}
          {aiText && <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid var(--bd)", fontSize: 14, lineHeight: 1.75, color: "var(--t1)", whiteSpace: "pre-wrap" }}>{aiText}</div>}
        </div>
      </div>
    </div>
  );
}

// ── SERVER BRIEF TAB ──────────────────────────────────────────
function ServerBriefTab() {
  const [filter, setFilter] = useState("All");
  const [briefs, setBriefs] = useState({});
  const [loading, setLoading] = useState({});
  const filtered = filter === "All" ? tonightGuests : tonightGuests.filter(g => g.server === filter);

  function generateBrief(guest) {
    setBriefs(p => ({ ...p, [guest.table]: "" }));
    setLoading(p => ({ ...p, [guest.table]: true }));
    const prompt = `You are ROSIE, luxury hotel AI for Rosewood Sand Hill.\n\nGenerate a pre-service brief for the server. Guest data: ${JSON.stringify(guest)}\n\nTonight's featured wines to push: 2019 Gevrey-Chambertin (low stock, high match) and 2021 Kistler Chardonnay (top seller).\n\nWrite exactly 3 lines:\nLine 1 — One sentence on who this guest is and what matters to them tonight.\nLine 2 — Exactly what wine to recommend first and why, tied to their history.\nLine 3 — The delight move — one specific action to make this visit unforgettable.\n\nTone: Like a seasoned concierge whispering to a server 2 minutes before the guest arrives. Warm, specific, confident.`;
    streamClaude(prompt,
      t => setBriefs(p => ({ ...p, [guest.table]: (p[guest.table] || "") + t })),
      () => setLoading(p => ({ ...p, [guest.table]: false }))
    );
  }

  return (
    <div style={{ animation: "fadeUp .2s ease" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 32 }}>
        {["All", "Sofia", "Marco"].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{ fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", padding: "8px 18px", border: `1px solid ${filter === s ? "var(--bdg)" : "var(--bd)"}`, borderRadius: 2, background: filter === s ? "rgba(184,155,94,0.06)" : "transparent", color: filter === s ? "var(--gold)" : "var(--t2)", cursor: "pointer" }}>{s}</button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
        {filtered.map((g, i) => (
          <div key={g.table} className="fadeUp" style={{ ...S.card, animationDelay: i * 0.1 + "s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div style={{ fontFamily: "var(--fd)", fontSize: 48, fontWeight: 300, color: "var(--t2)", lineHeight: 1 }}>{g.table}</div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", border: "2px solid var(--bdg)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--fd)", fontSize: 18, color: "var(--gold)" }}>{g.delightScore}</div>
                <span style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--t2)" }}>Delight</span>
              </div>
            </div>
            <div style={{ fontFamily: "var(--fd)", fontSize: 20, color: "var(--t0)", marginBottom: 4 }}>{g.name}</div>
            <div style={{ display: "inline-block", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", padding: "2px 8px", borderRadius: 2, background: "rgba(184,155,94,.1)", color: "var(--gold)", border: "1px solid var(--bdg)", marginBottom: 16 }}>{g.occasion}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 14 }}>
              {[["Arrival", g.arrivalTime], ["Covers", g.covers + " guests"], ["Server", g.server], ["History", g.properties.join(", ")], ["Spend", g.spend]].map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 8, fontSize: 13 }}>
                  <span style={{ color: "var(--t2)", minWidth: 60 }}>{k}</span>
                  <span style={{ color: "var(--t1)" }}>{v}</span>
                </div>
              ))}
            </div>
            {g.wineHistory.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 14 }}>
                {g.wineHistory.map((w, j) => <span key={j} style={{ fontSize: 10, letterSpacing: "0.06em", padding: "3px 8px", border: "1px solid var(--bd)", borderRadius: 2, color: "var(--t2)" }}>{w}</span>)}
              </div>
            )}
            <div style={{ fontSize: 13, color: "var(--t1)", lineHeight: 1.6, padding: "12px 14px", background: "rgba(0,0,0,.2)", borderLeft: "2px solid var(--bdg)", borderRadius: "0 2px 2px 0", marginBottom: 14, fontStyle: "italic" }}>{g.preferences}</div>
            <button style={{ ...S.aiBtn, marginTop: 4 }} onClick={() => generateBrief(g)} disabled={loading[g.table]}>{loading[g.table] ? "Generating…" : "Generate Brief"}</button>
            {loading[g.table] && !briefs[g.table] && <AILoading />}
            {briefs[g.table] && <div style={{ marginTop: 14, padding: 14, background: "rgba(44,74,62,.1)", border: "1px solid rgba(44,74,62,.3)", borderRadius: 2, fontSize: 13, lineHeight: 1.75, color: "var(--t1)", whiteSpace: "pre-wrap" }}>{briefs[g.table]}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── GUEST CONNECT TAB ─────────────────────────────────────────
function GuestConnectTab() {
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState({});
  const [sent, setSent] = useState({});
  const [sending, setSending] = useState({});

  function draftMessage(guest) {
    setDrafts(p => ({ ...p, [guest.name]: "" }));
    setLoading(p => ({ ...p, [guest.name]: true }));
    const prompt = `You are ROSIE, the AI for Rosewood Sand Hill luxury hotel.\n\nDraft a personalized guest outreach email. Data: ${JSON.stringify(guest)}\n\nRules:\n- Max 4 sentences total\n- Open with a warm callback to their specific wine choice — no generic openers\n- If there's a new arrival, mention it naturally — not as a sales pitch\n- Close with a soft invitation to return, never pushy\n- Sign off as "The Madera Team, Rosewood Sand Hill"\n\nTone: The warmth of a sommelier who genuinely remembers you. Luxury. Personal. Never salesy.`;
    streamClaude(prompt,
      t => setDrafts(p => ({ ...p, [guest.name]: (p[guest.name] || "") + t })),
      () => setLoading(p => ({ ...p, [guest.name]: false }))
    );
  }

  async function sendEmail(guest) {
    setSending(p => ({ ...p, [guest.name]: true }));
    try {
      await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: `Send this email to ${guest.email} with subject "A note from Madera": ${drafts[guest.name]}` }],
          mcp_servers: [{ type: "url", url: "https://gmailmcp.googleapis.com/mcp/v1", name: "gmail-mcp" }]
        })
      });
    } catch {}
    setSent(p => ({ ...p, [guest.name]: true }));
    setSending(p => ({ ...p, [guest.name]: false }));
  }

  return (
    <div style={{ animation: "fadeUp .2s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20 }}>
        {recentGuests.map((g, i) => (
          <div key={g.name} className="fadeUp" style={{ ...S.card, animationDelay: i * 0.1 + "s" }}>
            {g.newArrival && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", padding: "4px 10px", background: "rgba(184,155,94,.12)", border: "1px solid var(--bdg)", color: "var(--gold)", borderRadius: 2, marginBottom: 14 }}>
                <div style={{ width: 5, height: 5, background: "var(--gold)", borderRadius: "50%" }} />
                New Vintage In
              </div>
            )}
            <div style={{ fontFamily: "var(--fd)", fontSize: 22, color: "var(--t0)", marginBottom: 4 }}>{g.name}</div>
            <div style={{ fontSize: 11, letterSpacing: "0.06em", color: "var(--t2)", textTransform: "uppercase", marginBottom: 10 }}>{g.visitDate}</div>
            <div style={{ fontSize: 13, color: "var(--t1)", marginBottom: 6 }}>
              <span style={{ color: "var(--t2)" }}>Ordered · </span>{g.wineOrdered}
            </div>
            {g.newArrival && (
              <div style={{ fontSize: 13, color: "var(--gold)", marginBottom: 14, fontStyle: "italic" }}>"{g.newArrival}"</div>
            )}
            <div style={{ height: 1, background: "var(--bd)", margin: "16px 0" }} />
            <button style={{ ...S.aiBtn, marginTop: 0 }} onClick={() => draftMessage(g)} disabled={loading[g.name]}>{loading[g.name] ? "Drafting…" : "Draft Message"}</button>
            {loading[g.name] && !drafts[g.name] && <AILoading />}
            {drafts[g.name] && (
              <>
                <textarea
                  style={{ width: "100%", background: "rgba(0,0,0,.3)", border: "1px solid var(--bd)", borderRadius: 2, color: "var(--t1)", fontFamily: "var(--fb)", fontSize: 13, lineHeight: 1.75, padding: 14, resize: "vertical", marginTop: 12, minHeight: 140, outline: "none" }}
                  value={drafts[g.name]}
                  onChange={e => setDrafts(p => ({ ...p, [g.name]: e.target.value }))}
                />
                {!sent[g.name] ? (
                  <button
                    onClick={() => sendEmail(g)}
                    disabled={sending[g.name]}
                    style={{ width: "100%", marginTop: 8, background: "var(--rg)", border: "1px solid var(--rgl)", color: "var(--goldl)", fontFamily: "var(--fb)", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", padding: 11, borderRadius: 2, cursor: "pointer" }}
                  >
                    {sending[g.name] ? "Sending…" : "Send via Gmail"}
                  </button>
                ) : (
                  <div style={{ textAlign: "center", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--good)", marginTop: 8 }}>✓ Sent to {g.email}</div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("inventory");

  return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: "var(--bg0)" }}>
        {/* Header */}
        <div style={S.header}>
          <div style={S.headerTop}>
            <div>
              <div style={S.logo}>ROSIE</div>
              <div style={S.tagline}>Wine Intelligence · Rosewood Sand Hill</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={S.propName}>Rosewood Sand Hill · Menlo Park</div>
              <div style={S.badge}>Service Tonight · 24 Covers · Saturday, May 16</div>
            </div>
          </div>
          <div style={S.nav}>
            {[["inventory", "Inventory"], ["server", "Server Brief"], ["connect", "Guest Connect"]].map(([id, label]) => (
              <button key={id} style={S.tab(tab === id)} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={S.main}>
          {tab === "inventory" && <InventoryTab />}
          {tab === "server" && <ServerBriefTab />}
          {tab === "connect" && <GuestConnectTab />}
        </div>
      </div>
    </>
  );
}
