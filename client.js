/**
 * dsh-flaky-doctor — Browser UI (Apple HIG Flaky Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-flaky-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-flaky-doctor-panel";
    const SIDE_ID = "dsh-flaky-doctor-side";
    const API_BASE = "/dsh-flaky-doctor/api";
    const STYLE_ID = "dsh-flaky-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Flaky Doctor",
        "subtitle": "Fixed Sleep · Unseeded Random · Wall Clock · Hardcoded Port · Live HTTP · .only Leaks",
        "auditTab": "Flake Causes",
        "guardTab": "Determinism Kit",
        "hits": "Flake Risks",
        "scanBtn": "Audit Test Suite",
        "genBtn": "Generate Test Kit",
        "noScan": "Click Audit Test Suite to spot fixed sleeps, port collisions, live network calls and .only skips hiding bugs in CI.",
        "cleanMsg": "Test suite looks deterministic: no fixed sleeps, hardcoded ports, or leaked .only calls!"
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Flaky Doctor 脆弱测试诊断师",
        "subtitle": "固定 Sleep · 无种子随机 · 裸系统时钟 · 写死端口 · 联网单测 · 漏删 .only",
        "auditTab": "脆弱诱因",
        "guardTab": "确定性套件生成",
        "hits": "脆弱风险",
        "scanBtn": "审计测试套件",
        "genBtn": "生成确定性工具",
        "noScan": "点击「审计测试套件」，找出在本地全绿一上 CI 就偶发红灯的脆弱测试隐患。",
        "cleanMsg": "测试套件很稳健！未发现固定睡眠、写死端口、外网直连或漏删 .only。"
      }
    };

    const CSS = `
.fd-root { --fd-bg:#f5f5f7; --fd-surface:#ffffff; --fd-glass:rgba(255,255,255,0.78); --fd-fill:rgba(118,118,128,0.12); --fd-border:rgba(60,60,67,0.12); --fd-text:#1d1d1f; --fd-text-2:rgba(29,29,31,0.68); --fd-blue:#0071e3; --fd-green:#248a3d; --fd-red:#d70015; --fd-red-tint:rgba(255,59,48,0.14); --fd-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --fd-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--fd-font); color:var(--fd-text); background:var(--fd-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .fd-root,[data-theme="dark"] .fd-root,[data-color-mode="dark"] .fd-root { --fd-bg:#000000; --fd-surface:#1c1c1e; --fd-glass:rgba(28,28,30,0.78); --fd-fill:rgba(118,118,128,0.24); --fd-border:rgba(255,255,255,0.12); --fd-text:#f5f5f7; --fd-text-2:rgba(245,245,247,0.70); --fd-blue:#0a84ff; --fd-green:#30d158; --fd-red:#ff453a; --fd-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .fd-root { --fd-bg:#000000; --fd-surface:#1c1c1e; --fd-glass:rgba(28,28,30,0.78); --fd-fill:rgba(118,118,128,0.24); --fd-border:rgba(255,255,255,0.12); --fd-text:#f5f5f7; --fd-text-2:rgba(245,245,247,0.70); --fd-blue:#0a84ff; --fd-green:#30d158; --fd-red:#ff453a; --fd-red-tint:rgba(255,69,58,0.18); } }
.fd-num { font-variant-numeric:tabular-nums; }
.fd-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--fd-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--fd-border); flex-wrap:wrap; }
.fd-seg { display:inline-flex; padding:2px; gap:2px; background:var(--fd-fill); border-radius:10px; }
.fd-seg button { border:0; background:transparent; color:var(--fd-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.fd-seg button[aria-selected="true"] { background:var(--fd-surface); color:var(--fd-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.fd-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--fd-fill); color:var(--fd-text); }
.fd-btn-primary { background:var(--fd-blue); color:#fff; }
.fd-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.fd-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.fd-card { background:var(--fd-surface); border:1px solid var(--fd-border); border-radius:14px; padding:13px 15px; }
.fd-kpi-label { font-size:11px; color:var(--fd-text-2); font-weight:500; }
.fd-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.fd-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--fd-border); background:var(--fd-fill); cursor:pointer; }
.fd-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.fd-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--fd-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--fd-text); font-family:var(--fd-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 12L8 12L10 5L14 19L16 12L20 12" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "fd-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("seed=42 timeoutMs=2000");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "fd-root" },
        h("div", { className: "fd-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--fd-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "fd-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "fd-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "fd-btn fd-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "fd-body" },
          h("div", { className: "fd-bento fd-num" },
            h("div", { className: "fd-card" }, h("div", { className: "fd-kpi-label" }, t.filesScanned), h("div", { className: "fd-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "fd-card" }, h("div", { className: "fd-kpi-label" }, t.hits), h("div", { className: "fd-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--fd-red)" : "var(--fd-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "fd-card" }, h("div", { className: "fd-kpi-label" }, t.critical), h("div", { className: "fd-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--fd-red)" : "var(--fd-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "fd-card" }, h("div", { className: "fd-kpi-label" }, t.liveAlerts), h("div", { className: "fd-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "fd-card", style: { color: "var(--fd-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "fd-card", style: { color: "var(--fd-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "fd-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--fd-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "fd-badge", style: { background: "var(--fd-red-tint)", color: "var(--fd-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--fd-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--fd-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "fd-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "fd-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "fd-btn fd-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--fd-mono)", fontSize: 11.5, background: "var(--fd-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "fd-pill fd-num", onClick, title: "Open Flaky Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `FLAKY · ${c} risks` : "FLAKY · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 84, label: () => "Flaky Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Flaky Doctor",
          guide: [{ id: "fdguide", order: 74, title: () => "Flaky Doctor", description: () => "Flaky Test & Determinism Auditor" }],
        }), "dsh-flaky-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-flaky-doctor-hdr", order: 56 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
