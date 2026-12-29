import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { listen } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import { api } from "./lib/api";
import { formatNumber, formatBytes, formatDuration } from "./lib/format";
import { useI18n } from "./i18n";
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
const Home = lazy(() => import("./pages/Home"));
const Library = lazy(() => import("./pages/Library"));
const GameDetail = lazy(() => import("./pages/GameDetail"));
const Platforms = lazy(() => import("./pages/Platforms"));
const Sources = lazy(() => import("./pages/Sources"));
const Companion = lazy(() => import("./pages/Companion"));
const Discovery = lazy(() => import("./pages/Discovery"));
const Preservation = lazy(() => import("./pages/Preservation"));
const Settings = lazy(() => import("./pages/Settings"));
const Developers = lazy(() => import("./pages/Developers"));
const Publishers = lazy(() => import("./pages/Publishers"));
const Genres = lazy(() => import("./pages/Genres"));
const Duplicates = lazy(() => import("./pages/Duplicates"));
const Stats = lazy(() => import("./pages/Stats"));
const Collections = lazy(() => import("./pages/Collections"));
const Classifications = lazy(() => import("./pages/Classifications"));
const Kiosk = lazy(() => import("./pages/Kiosk"));

const nav = [
  { to: "/", labelKey: "nav.home", icon: "🏠" },
  { to: "/library", labelKey: "nav.library", icon: "📚" },
  { to: "/platforms", labelKey: "nav.platforms", icon: "🎮" },
  { to: "/sources", labelKey: "nav.sources", icon: "📁" },
  { to: "/companion", labelKey: "nav.companion", icon: "🕹️" },
  { to: "/discovery", labelKey: "nav.discovery", icon: "🧭" },
  { to: "/developers", labelKey: "nav.developers", icon: "👨‍💻" },
  { to: "/publishers", labelKey: "nav.publishers", icon: "🏢" },
  { to: "/genres", labelKey: "nav.genres", icon: "🏷️" },
  { to: "/duplicates", labelKey: "nav.duplicates", icon: "🔍" },
  { to: "/stats", labelKey: "nav.stats", icon: "📊" },
  { to: "/collections", labelKey: "nav.collections", icon: "📂" },
  { to: "/classifications", labelKey: "nav.classifications", icon: "🛡️" },
  { to: "/preservation", labelKey: "nav.preservation", icon: "🛡️" },
  { to: "/settings", labelKey: "nav.settings", icon: "⚙️" },
  { to: "/kiosk", labelKey: "nav.kiosk", icon: "🖥️" },
];

export default function App() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const isKiosk = location.pathname === "/kiosk";
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ scanned: number; total: number; status: string; sourceId?: string; file?: string; folder?: string } | null>(null);
  const [hashProgress, setHashProgress] = useState<{ scanned: number; total: number; status: string; file?: string; done?: number; game?: string; platform?: string; size?: number; startedAt?: number } | null>(null);
  const [hashHistory, setHashHistory] = useState<{ file: string; game?: string; ok: boolean; ts: number }[]>([]);
  const [hashDetails, setHashDetails] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appVersion, setAppVersion] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    getVersion()
      .then(setAppVersion)
      .catch(() => setAppVersion(""));
  }, []);
  useEffect(() => {
    if (!hashProgress) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hashProgress]);
  const { t } = useI18n();
  const [scanDetails, setScanDetails] = useState(false);
  const [sources, setSources] = useState<any[]>([]);
  const lastProgressUpdate = useRef(0);

  useEffect(() => {
    api.listSources().then((s) => setSources(s || [])).catch(() => {});
  }, []);

  // Global keyboard shortcuts.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      const mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        const inp = document.querySelector<HTMLInputElement>("input[data-search='true']");
        if (inp) { inp.focus(); inp.select(); }
        return;
      }
      if (mod && /^\d$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < nav.length) {
          e.preventDefault();
          navigate(nav[idx].to);
        }
        return;
      }
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setShortcutsOpen(false);
        return;
      }
      if (!inInput && (e.key === "?" || (e.shiftKey && e.key === "/") || (e.code === "Slash" && e.shiftKey))) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [navigate]);

  // Preload data, then ask Rust to reveal the main window and close the splashscreen.
  useEffect(() => {
    (async () => {
      try {
        const [platforms, sources, stats] = await Promise.all([
          api.listPlatforms().catch(() => []),
          api.listSources().catch(() => []),
          api.stats().catch(() => null),
        ]);
        qc.setQueryData(["platforms"], platforms);
        qc.setQueryData(["sources"], sources);
        if (stats) qc.setQueryData(["stats"], stats);
      } catch {
        // Non-fatal: the app can still start.
      } finally {
        try { await api.appReady(); } catch { /* ignore */ }
      }
    })();
  }, [qc]);

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    listen<any>("hash-progress", (ev) => {
      if (ev.payload?.status === "cancelled") {
        setHashProgress(null);
        api.showNotification("RETROVERSE", t("toast.hashCancelled")).catch(() => {});
      } else if (ev.payload?.status === "done") {
        setHashProgress(null);
        api.showNotification("RETROVERSE", t("toast.hashesDone", { n: ev.payload?.done ?? 0 })).catch(() => {});
      } else {
        const status = ev.payload?.status ?? "scanning";
        setHashProgress({ scanned: ev.payload?.scanned ?? 0, total: ev.payload?.total ?? 0, status, file: ev.payload?.file, done: ev.payload?.done, game: ev.payload?.game, platform: ev.payload?.platform, size: ev.payload?.size, startedAt: ev.payload?.started_at });
        if (status === "file_done" && ev.payload?.file) {
          setHashHistory((prev) => [{ file: ev.payload.file, game: ev.payload?.game, ok: ev.payload?.ok !== false, ts: Date.now() }, ...prev].slice(0, 50));
        }
      }
    }).then((u) => { unlisten = u; });
    return () => { if (unlisten) unlisten(); };
  }, []);

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    listen<any>("scan-progress", (ev) => {
      const now = Date.now();
      if (ev.payload?.status !== "done" && ev.payload?.status !== "cancelled" && now - lastProgressUpdate.current < 200) {
        return;
      }
      lastProgressUpdate.current = now;
      const scanAll = (window as any).__retroverseScanAll;
      const scanPlatform = (window as any).__retroverseScanningPlatform;
      if ((scanAll || scanPlatform) && (ev.payload?.status === "done" || ev.payload?.status === "cancelled" || ev.payload?.status === "skipped")) {
        qc.invalidateQueries();
        qc.refetchQueries();
        setScanProgress(null);
        return;
      }
      if (ev.payload?.status === "cancelled") {
        setScanProgress(null);
        api.showNotification("RETROVERSE", t("toast.scanCancelled")).catch(() => {});
      } else if (ev.payload?.status === "skipped") {
        setScanProgress(null);
        api.showNotification("RETROVERSE", t("toast.sourceInaccessible")).catch(() => {});
      } else if (ev.payload?.status === "done") {
        setScanProgress((prev) => ({ scanned: ev.payload?.scanned ?? 0, total: ev.payload?.total ?? 0, status: "done", sourceId: ev.payload?.source_id ?? prev?.sourceId, file: ev.payload?.file, folder: ev.payload?.folder ?? prev?.folder }));
        const created = ev.payload?.games_created ?? 0;
        const updated = ev.payload?.games_updated ?? 0;
        const files = ev.payload?.files_found ?? 0;
        let msg = t("toast.scanDone");
        if (created > 0 || updated > 0) {
          msg += ` : ${formatNumber(created)} ${t("toast.newGames")}, ${formatNumber(updated)} ${t("toast.updated")} (${formatNumber(files)} ${t("toast.files")})`;
        } else {
          msg += ` : ${formatNumber(files)} ${t("toast.files")}, ${t("toast.noNew")}`;
        }
        api.showNotification("RETROVERSE", msg).catch(() => {});
        api.countUnknownDumps().then((n) => {
          if (n && n > 0) {
            api.showNotification("RETROVERSE", t("toast.unknownDumps", { n })).catch(() => {});
          }
        }).catch(() => {});
        qc.invalidateQueries();
        qc.refetchQueries();
        setScanProgress(null);
      } else {
        setScanProgress((prev) => ({
          scanned: ev.payload?.scanned ?? 0,
          total: ev.payload?.total ?? 0,
          status: ev.payload?.status ?? "scanning",
          sourceId: ev.payload?.source_id ?? prev?.sourceId,
          file: ev.payload?.file,
          folder: ev.payload?.folder ?? prev?.folder,
        }));
      }
    }).then((u) => { unlisten = u; });
    return () => { if (unlisten) unlisten(); };
  }, []);


  const statusLabel = (s: string) => {
    switch (s) {
      case "scanning": return t("scan.status.scanning");
      case "folder_done": return t("scan.status.folderDone");
      case "done": return t("scan.status.done");
      case "cancelled": return t("scan.status.cancelled");
      case "skipped": return t("scan.status.skipped");
      default: return s;
    }
  };

  // No auto-scan on startup (user request).

  return (
    <div className="app">
      {scanProgress && (
        <div
          onClick={() => setScanDetails((v) => !v)}
          style={{
            position: "fixed", top: 0, left: 240, right: 0, zIndex: 200,
            background: "var(--bg-2)", borderBottom: "1px solid var(--border)",
            padding: "6px 16px", fontSize: 12, color: "var(--text-dim)",
            display: "flex", alignItems: "center", gap: 12,
            cursor: "pointer",
          }}
        >
          <span>{t("scan.inProgress")} {formatNumber(scanProgress.scanned)}{scanProgress.total > 0 ? ` / ${formatNumber(scanProgress.total)}` : ""} {t("common.files")}{scanProgress.total > 0 ? ` (${Math.round((scanProgress.scanned / scanProgress.total) * 100)}%)` : ""}</span>
          <div style={{ flex: 1, height: 4, background: "var(--bg-3)", borderRadius: 2, overflow: "hidden", maxWidth: 300 }} role="progressbar" aria-valuenow={scanProgress.scanned} aria-valuemin={0} aria-valuemax={scanProgress.total || 100}>
            <div style={{
              height: "100%",
              width: scanProgress.total > 0 ? `${Math.min(100, (scanProgress.scanned / scanProgress.total) * 100)}%` : "100%",
              background: "var(--accent)",
              transition: "width .2s",
            }} />
          </div>
          <span style={{ fontSize: 10, color: "var(--text-muted)" }}>({t("common.clickDetails")})</span>
          <button className="btn danger" style={{ fontSize: 11, padding: "2px 8px" }} onClick={async (e) => { e.stopPropagation(); try { await api.cancelScan(); } catch (err) { console.error(err); } }}>{t("common.stop")}</button>
        </div>
      )}
      {scanDetails && scanProgress && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setScanDetails(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{t("scan.details")}</h3>
            <p style={{ fontSize: 13, color: "var(--text-dim)" }}>
              Source : {sources.find((s: any) => s.id === scanProgress.sourceId)?.name || scanProgress.sourceId || "—"}
            </p>
            <p style={{ fontSize: 13, color: "var(--text-dim)" }}>
              {t("scan.progress", { scanned: formatNumber(scanProgress.scanned), total: formatNumber(scanProgress.total || 0), pct: scanProgress.total ? ` (${Math.round((scanProgress.scanned / scanProgress.total) * 100)}%)` : "" })}
            </p>
            <div style={{ background: "var(--bg-3)", border: "1px solid var(--accent)", borderRadius: 8, padding: 12, marginTop: 8, marginBottom: 8 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", marginTop: 0, marginBottom: 6 }}>{t("scan.currentFile")}</p>
              {scanProgress.file ? (
                <>
                  <p style={{ fontSize: 13, color: "var(--text)", fontWeight: 600, marginBottom: 4, wordBreak: "break-all" }}>
                    {scanProgress.file.substring(scanProgress.file.lastIndexOf("/") + 1)}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--text-muted)", wordBreak: "break-all", fontFamily: "monospace", marginBottom: 4 }}>
                    {scanProgress.file}
                  </p>
                  {scanProgress.folder && <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0" }}>{t("scan.folder")} : {scanProgress.folder}</p>}
                  <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0" }}>{t("common.status")} : {statusLabel(scanProgress.status)}</p>
                </>
              ) : (
                <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>{t("hash.noFilesInProgress")}</p>
              )}
            </div>
            <p style={{ fontSize: 13, color: "var(--text-dim)" }}>
              {t("common.status")} : {statusLabel(scanProgress.status)}
            </p>
            <div className="row" style={{ marginTop: 16, justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setScanDetails(false)}>{t("common.close")}</button>
              <button className="btn danger" onClick={async () => { try { await api.cancelScan(); } catch {} setScanDetails(false); }}>{t("common.stop")}</button>
            </div>
          </div>
        </div>
      )}
      {hashProgress && (
        <div
          onClick={() => setHashDetails((v) => !v)}
          style={{
            position: "fixed", top: scanProgress ? 40 : 0, left: 240, right: 0, zIndex: 199,
            background: "var(--bg-2)", borderBottom: "1px solid var(--border)",
            padding: "6px 16px", fontSize: 12, color: "var(--text-dim)",
            display: "flex", alignItems: "center", gap: 12,
            cursor: "pointer",
          }}
        >
          <span>{t("hash.calculating", { scanned: formatNumber(hashProgress.scanned), total: formatNumber(hashProgress.total), pct: hashProgress.total > 0 ? ` (${Math.round((hashProgress.scanned / hashProgress.total) * 100)}%)` : "" })}</span>
          <div style={{ flex: 1, height: 4, background: "var(--bg-3)", borderRadius: 2, overflow: "hidden", maxWidth: 300 }} role="progressbar" aria-valuenow={hashProgress.scanned} aria-valuemin={0} aria-valuemax={hashProgress.total || 100}>
            <div style={{
              height: "100%",
              width: hashProgress.total > 0 ? `${Math.min(100, (hashProgress.scanned / hashProgress.total) * 100)}%` : "100%",
              background: "var(--accent-2)",
              transition: "width .2s",
            }} />
          </div>
          <span style={{ fontSize: 10, color: "var(--text-muted)" }}>({t("common.clickDetails")})</span>
          <button className="btn danger" style={{ fontSize: 11, padding: "2px 8px" }} onClick={(e) => { e.stopPropagation(); api.cancelHash().catch(() => {}); }}>{t("common.stop")}</button>
        </div>
      )}
      {hashDetails && hashProgress && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setHashDetails(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{t("hash.details")}</h3>
            <p style={{ fontSize: 13, color: "var(--text-dim)" }}>
              {t("hash.progress", { scanned: formatNumber(hashProgress.scanned), total: formatNumber(hashProgress.total), pct: hashProgress.total > 0 ? ` (${Math.round((hashProgress.scanned / hashProgress.total) * 100)}%)` : "" })}
            </p>
            {hashProgress.platform && (
              <p style={{ fontSize: 13, color: "var(--text-dim)" }}>{t("stats.platform")} : {hashProgress.platform}</p>
            )}
            {hashProgress.game && (
              <p style={{ fontSize: 13, color: "var(--text-dim)" }}>{t("common.game")} : {hashProgress.game}</p>
            )}
            <div style={{ background: "var(--bg-3)", border: "1px solid var(--accent-2)", borderRadius: 8, padding: 12, marginTop: 8, marginBottom: 8 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-2)", marginTop: 0, marginBottom: 6 }}>{t("hash.currentFileProcessing")}</p>
              {hashProgress.file ? (
                <>
                  <p style={{ fontSize: 13, color: "var(--text)", fontWeight: 600, marginBottom: 4, wordBreak: "break-all" }}>
                    {hashProgress.file.substring(hashProgress.file.lastIndexOf("/") + 1)}
                  </p>
                  <p style={{ fontSize: 11, color: "var(--text-muted)", wordBreak: "break-all", fontFamily: "monospace", marginBottom: 6 }}>
                    {hashProgress.file}
                  </p>
                  {typeof hashProgress.size === "number" && <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0" }}>{t("common.size")} : {formatBytes(hashProgress.size, { b: t("unit.byte"), kb: t("unit.kb"), mb: t("unit.mb"), gb: t("unit.gb") })}</p>}
                  <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0" }}>
                    {t("hash.operation")} : {hashProgress.status === "reading" ? t("hash.reading") : hashProgress.status === "file_done" ? t("common.done") : hashProgress.status === "done" ? t("common.done") : hashProgress.status}
                  </p>
                  {hashProgress.startedAt && hashProgress.status === "reading" && (
                    <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0" }}>
                      {t("hash.elapsed")} : {formatDuration(Math.max(0, Math.round((now - hashProgress.startedAt) / 1000)), { s: t("unit.s"), min: t("unit.min"), h: t("unit.h") })}
                    </p>
                  )}
                  {hashProgress.status === "reading" && <span className="spinner" />}
                </>
              ) : (
                <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>{t("hash.noFilesInProgress")}</p>
              )}
            </div>
            {hashHistory.length > 0 && (
              <div style={{ marginTop: 12, maxHeight: 200, overflow: "auto" }}>
                <p style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{t("hash.recentFiles")} :</p>
                <ul style={{ fontSize: 11, color: "var(--text-muted)", paddingLeft: 16, margin: 0 }}>
                  {hashHistory.map((h, i) => (
                    <li key={i} style={{ wordBreak: "break-all" }}>
                      {h.ok ? "✓" : "✗"} {h.file.substring(h.file.lastIndexOf("/") + 1)}{h.game ? ` (${h.game})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="row" style={{ marginTop: 16, justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setHashDetails(false)}>{t("common.close")}</button>
              <button className="btn danger" onClick={() => { api.cancelHash().catch(() => {}); setHashDetails(false); }}>{t("common.stop")}</button>
            </div>
          </div>
        </div>
      )}
      {!isKiosk && <button className="btn hamburger" aria-label="Menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((v) => !v)} style={{ position: "fixed", top: 8, left: 8, zIndex: 301 }}>☰</button>}
      {!isKiosk && <aside className={"sidebar" + (sidebarOpen ? " open" : "")}>
        <div className="brand">
          <div className="logo"><img src="/favicon.png" alt="RETROVERSE" style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: 10 }} /></div>
          <div>
            RETROVERSE
            <small>{t("app.subtitle")}</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === "/"}
            className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}
            onClick={() => setSidebarOpen(false)}
          >
            <span aria-hidden="true">{n.icon}</span>
            {t(n.labelKey)}
          </NavLink>
        ))}
        </nav>
        <div style={{ marginTop: "auto", padding: "6px 14px 2px", fontSize: 11, color: "var(--text-muted)", letterSpacing: ".3px" }}>
          {appVersion ? `Version ${appVersion}` : ""}
        </div>
        <button
          className="nav-item"
          style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", width: "100%" }}
          onClick={async () => {
            await api.quit();
          }}
        >
          <span>🚪</span>
          {t("common.quit")}
        </button>
      </aside>}
      <main className="main" style={isKiosk ? { marginLeft: 0 } : undefined}>
        <Suspense fallback={<div className="empty"><div className="spinner" /></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/game/:id" element={<GameDetail />} />
          <Route path="/platforms" element={<Platforms />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/companion" element={<Companion />} />
          <Route path="/discovery" element={<Discovery />} />
          <Route path="/preservation" element={<Preservation />} />
          <Route path="/developers" element={<Developers />} />
          <Route path="/publishers" element={<Publishers />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/duplicates" element={<Duplicates />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/classifications" element={<Classifications />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/kiosk" element={<Kiosk />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </main>
      {shortcutsOpen && (
        <div onClick={() => setShortcutsOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-card, #fff)", padding: 20, borderRadius: 8, maxWidth: 420, width: "90%" }}>
            <h3 style={{ marginTop: 0 }}>{t("shortcuts.title")}</h3>
            <ul style={{ listStyle: "none", padding: 0, fontSize: 13, lineHeight: 1.8 }}>
              <li><kbd>Ctrl/⌘+K</kbd> — {t("shortcuts.search")}</li>
              <li><kbd>Ctrl/⌘+1..9</kbd> — {t("shortcuts.navigate")}</li>
              <li><kbd>?</kbd> — {t("shortcuts.toggle")}</li>
              <li><kbd>Esc</kbd> — {t("shortcuts.close")}</li>
            </ul>
            <button className="btn" onClick={() => setShortcutsOpen(false)}>{t("common.close")}</button>
          </div>
        </div>
      )}
    </div>
  );
}