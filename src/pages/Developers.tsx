import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../i18n";
import { SearchInput } from "../components";

export default function Developers() {
  const { t } = useI18n();
  const { data } = useQuery({ queryKey: ["developers-full"], queryFn: () => api.listDevelopersFull() });
  const [search, setSearch] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [cols, setCols] = useState<Record<string, boolean>>(() => { try { const c = JSON.parse(localStorage.getItem("retroverse.developers.cols") || "{}"); return Object.keys(c).length ? c : { name: true, games: true }; } catch { return { name: true, games: true }; } });
  const [view, setView] = useState<"cards" | "list">(() => (localStorage.getItem("retroverse.developers.view") as "cards" | "list") || "list");

  useEffect(() => { localStorage.setItem("retroverse.developers.cols", JSON.stringify(cols)); }, [cols]);

  const filtered = (data || [])
    .filter((d: any) => !search || d.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a: any, b: any) => sortDir === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));

  return (
    <>
      <h1 className="page-title">{t("nav.developers")}</h1>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row" style={{ gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <SearchInput value={search} onChange={setSearch} maxWidth={240} />
          <button className="btn" aria-label="Sort" onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}>{sortDir === "asc" ? "▲" : "▼"}</button>
          <div className="row" style={{ gap: 4, marginLeft: "auto" }}>
            <button className={`btn ${view === "cards" ? "primary" : ""}`} onClick={() => { setView("cards"); localStorage.setItem("retroverse.developers.view", "cards"); }}>Cards</button>
            <button className={`btn ${view === "list" ? "primary" : ""}`} onClick={() => { setView("list"); localStorage.setItem("retroverse.developers.view", "list"); }}>Liste</button>
          </div>
        </div>
        <div className="row" style={{ gap: 8, marginBottom: 8, flexWrap: "wrap", fontSize: 12, color: "var(--text-dim)" }}>
          {Object.keys(cols).map((c) => (
            <label key={c} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <input type="checkbox" aria-label={c} checked={cols[c]} onChange={(e) => setCols({ ...cols, [c]: e.target.checked })} />
              {c}
            </label>
          ))}
        </div>
        {view === "cards" ? (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
          {filtered.map((d: any) => (
            <div className="card" key={d.id} style={{ padding: 12 }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{d.name}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{t("library.count", { n: d.game_count ?? 0 })}</div>

            </div>
          ))}
        </div>
        ) : (
        <div style={{ maxHeight: 400, overflow: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
        <table className="table" style={{ width: "100%" }}>
          <thead style={{ position: "sticky", top: 0, background: "var(--bg-2)", zIndex: 1 }}><tr><th style={{ cursor: "pointer" }} tabIndex={0} onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSortDir((d) => (d === "asc" ? "desc" : "asc")); } }}>{t("common.name")} {sortDir === "asc" ? "▲" : "▼"}</th><th>{t("common.games")}</th></tr></thead>
          <tbody>
            {filtered.map((d: any) => (
              <tr key={d.id}>
                {cols.name && <td>{d.name}</td>}
                {cols.games && <td>{d.game_count ?? 0}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        )}
        <p style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 8 }}>{filtered.length} {t("developers.count")}</p>
      </div>
    </>
  );
}
