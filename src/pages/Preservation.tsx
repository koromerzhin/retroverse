import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { formatBytes } from "../lib/format";
import { useI18n } from "../i18n";

export default function Preservation() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: jobs } = useQuery({ queryKey: ["transfer-jobs"], queryFn: () => api.listTransferJobs() });
  const { data: presSummary } = useQuery({ queryKey: ["preservation-summary"], queryFn: () => api.preservationSummary() });
  const { data: auditLog } = useQuery({ queryKey: ["audit-log"], queryFn: () => api.listAuditLog(20) });
  const { data: unknownDumps } = useQuery({ queryKey: ["unknown-dumps"], queryFn: () => api.countUnknownDumps() });
  const [hashing, setHashing] = useState(false);
  const [verifying, setVerifying] = useState(false);

  async function handleComputeHashes() {
    setHashing(true);
    try {
      const n = await api.computeHashes();
      api.showNotification("RETROVERSE", t("toast.hashesDoneFor", { n })).catch(() => {});
      qc.invalidateQueries({ queryKey: ["game"] });
    } catch (e: any) {
      api.showNotification("RETROVERSE", String(e)).catch(() => {});
    } finally {
      setHashing(false);
    }
  }

  async function handleExport() {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const dest = await save({ defaultPath: "retroverse-backup.json" });
    if (!dest) return;
    try {
      const p = await api.exportBackup(dest);
      api.showNotification("RETROVERSE", t("toast.backupExported", { p })).catch(() => {});
    } catch (e: any) {
      api.showNotification("RETROVERSE", String(e)).catch(() => {});
    }
  }

  async function handleImport() {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const src = await open({ multiple: false, filters: [{ name: "JSON", extensions: ["json"] }] });
    if (typeof src !== "string") return;
    try {
      const n = await api.importBackup(src);
      api.showNotification("RETROVERSE", t("toast.importDone", { n })).catch(() => {});
      qc.invalidateQueries();
    } catch (e: any) {
      api.showNotification("RETROVERSE", String(e)).catch(() => {});
    }
  }

  async function handleImportDat() {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const src = await open({ multiple: false, filters: [{ name: "DAT", extensions: ["dat", "xml"] }] });
    if (typeof src !== "string") return;
    try {
      const n = await api.importDat(src);
      api.showNotification("RETROVERSE", t("toast.datImported", { n })).catch(() => {});
      qc.invalidateQueries();
    } catch (e: any) {
      api.showNotification("RETROVERSE", String(e)).catch(() => {});
    }
  }

  async function handleVerifyLibrary() {
    setVerifying(true);
    try {
      const n = await api.verifyLibrary();
      api.showNotification("RETROVERSE", t("toast.verifyDone", { n })).catch(() => {});
      qc.invalidateQueries();
    } catch (e: any) {
      api.showNotification("RETROVERSE", String(e)).catch(() => {});
    } finally {
      setVerifying(false);
    }
  }

  return (
    <>
      <h1 className="page-title">{t("preservation.title")}</h1>
      <p className="page-sub">{t("preservation.subtitle")}</p>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t("preservation.dashboard")}</h3>
        <p style={{ color: "var(--text-dim)", fontSize: 13 }}>
          {(presSummary || []).map((p: any) => `${p[0]}: ${p[1]}`).join(" · ") || t("preservation.noCheck")}
        </p>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.integrity")}</h3>
        <p style={{ color: "var(--text-dim)", fontSize: 13 }}>{t("preservation.integrity.desc")}</p>
        <button className="btn primary" onClick={handleComputeHashes} disabled={hashing}>
          {hashing ? <span className="spinner" /> : t("preservation.computeHashes")}
        </button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.datVerify")}</h3>
        <p style={{ color: "var(--text-dim)", fontSize: 13 }}>{t("preservation.datDesc")}</p>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={handleImportDat}>{t("preservation.importDat")}</button>
          <button className="btn primary" onClick={handleVerifyLibrary} disabled={verifying}>
            {verifying ? <><span className="spinner" /> {t("preservation.verifying")}</> : t("preservation.verifyLibrary")}
          </button>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={async () => {
            const { save } = await import("@tauri-apps/plugin-dialog");
            const dest = await save({ defaultPath: "retroverse-preservation.zip" });
            if (!dest) return;
            try {
              const n = await api.exportPreservationPack(dest);
              api.showNotification("RETROVERSE", t("toast.packExported", { n })).catch(() => {});
            } catch (e: any) {
              api.showNotification("RETROVERSE", String(e)).catch(() => {});
            }
          }}>{t("preservation.exportPack")}</button>
        </div>
        <div style={{ marginTop: 8 }}>
          <button className="btn" onClick={async () => {
            const { open } = await import("@tauri-apps/plugin-dialog");
            const src = await open({ multiple: false, filters: [{ name: "ZIP", extensions: ["zip"] }] });
            if (typeof src !== "string") return;
            try {
              const n = await api.importPreservationPack(src);
              api.showNotification("RETROVERSE", t("toast.packImported", { n })).catch(() => {});
              qc.invalidateQueries();
            } catch (e: any) {
              api.showNotification("RETROVERSE", String(e)).catch(() => {});
            }
          }}>{t("preservation.importPack")}</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.backup")}</h3>
        <div className="row">
          <button className="btn primary" onClick={handleExport}>{t("preservation.exportBackup")}</button>
          <button className="btn" onClick={handleImport}>{t("preservation.importBackup")}</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.exportDatTitle")}</h3>
        <button className="btn" onClick={async () => {
          const { save } = await import("@tauri-apps/plugin-dialog");
          const dest = await save({ defaultPath: "retroverse-export.dat" });
          if (!dest) return;
          try {
            const n = await api.exportDat(dest);
            api.showNotification("RETROVERSE", t("toast.datExported", { n })).catch(() => {});
          } catch (e: any) {
            api.showNotification("RETROVERSE", String(e)).catch(() => {});
          }
        }}>{t("preservation.exportDat")}</button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.exportHyperspinTitle")}</h3>
        <button className="btn" onClick={async () => {
          const { save } = await import("@tauri-apps/plugin-dialog");
          const dest = await save({ defaultPath: "retroverse-export.xml" });
          if (!dest) return;
          try {
            const n = await api.exportHyperspin(dest);
            api.showNotification("RETROVERSE", t("toast.xmlExported", { n })).catch(() => {});
          } catch (e: any) {
            api.showNotification("RETROVERSE", String(e)).catch(() => {});
          }
        }}>{t("preservation.exportXml")}</button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.newDumps")}</h3>
        <p style={{ color: "var(--text-dim)", fontSize: 13 }}>
          {t("preservation.unknownDumps")} :
          <strong style={{ marginLeft: 6 }}>{unknownDumps ?? 0}</strong>
        </p>
        <button className="btn" onClick={async () => {
          try {
            const n = await api.countUnknownDumps();
            qc.invalidateQueries({ queryKey: ["unknown-dumps"] });
            api.showNotification("RETROVERSE", t("toast.unknownDumpsShort", { n })).catch(() => {});
          } catch (e: any) { api.showNotification("RETROVERSE", String(e)).catch(() => {}); }
        }}>{t("preservation.verify")}</button>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("preservation.auditLog")}</h3>
        <div style={{ maxHeight: 240, overflow: "auto", fontSize: 12, color: "var(--text-muted)", fontFamily: "monospace" }}>
          {(auditLog || []).map((a: any) => (
            <div key={a.id} style={{ marginBottom: 4 }}>
              {a.timestamp} — {a.action}{a.target_id ? ` (${a.target_id})` : ""}{a.details ? ` : ${a.details}` : ""}
            </div>
          ))}
          {(!auditLog || auditLog.length === 0) && <p>{t("preservation.noEntries")}</p>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Historique des transferts</h3>
        {(jobs || []).length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>{t("preservation.noTransfers")}</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>{t("preservation.date")}</th><th>{t("preservation.status")}</th><th>{t("preservation.bytes")}</th><th>{t("preservation.error")}</th></tr>
            </thead>
            <tbody>
              {(jobs || []).map((j: any) => (
                <tr key={j.id}>
                  <td>{new Date(j.created_at).toLocaleString()}</td>
                  <td><span className="badge">{j.status}</span></td>
                  <td>{formatBytes(j.transferred_bytes, { b: t("unit.byte"), kb: t("unit.kb"), mb: t("unit.mb"), gb: t("unit.gb") })} / {formatBytes(j.total_bytes, { b: t("unit.byte"), kb: t("unit.kb"), mb: t("unit.mb"), gb: t("unit.gb") })}</td>
                  <td style={{ fontSize: 12, color: "var(--danger)" }}>{j.error ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}