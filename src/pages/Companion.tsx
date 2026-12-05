import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { formatNumber } from "../lib/format";
import { useI18n } from "../i18n";
import { EmptyState } from "../components";

export default function Companion() {
  const { t } = useI18n();
  const { data: emudeck } = useQuery({ queryKey: ["emudeck"], queryFn: () => api.detectEmudeck() });
  const { data: emus } = useQuery({ queryKey: ["emus"], queryFn: () => api.detectEmulators() });
  const { data: stats } = useQuery({ queryKey: ["session-stats"], queryFn: () => api.sessionStats() });
  const { data: sessions } = useQuery({ queryKey: ["sessions"], queryFn: () => api.listSessions() });

  return (
    <>
      <h1 className="page-title">{t("companion.title")}</h1>
      <p className="page-sub">{t("companion.subtitle")}</p>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>EmuDeck</h3>
        {emudeck ? (
          <p style={{ color: "var(--success)" }}>{t("companion.detected")} <code>{emudeck}</code></p>
        ) : (
          <EmptyState icon="🎮" message={t("companion.notDetected")} />
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("companion.runningEmulators")}</h3>
        {(emus || []).length === 0 ? (
          <EmptyState icon="🎮" message={t("companion.noEmulators")} />
        ) : (
          <div className="row">{(emus || []).map((e: string) => <span className="badge" key={e}>{e}</span>)}</div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("companion.sessionStats")}</h3>
        <div className="row">
          <span className="badge">{t("companion.sessions")} : {formatNumber(stats?.total_sessions ?? 0)}</span>
          <span className="badge">{t("companion.totalTime")} : {formatNumber(Math.round((stats?.total_seconds ?? 0) / 60))} {t("companion.minutes")}</span>
        </div>
        {(stats?.top || []).length > 0 && (
          <table className="table" style={{ marginTop: 12 }}>
            <thead><tr><th>{t("companion.game")}</th><th>{t("companion.sessions")}</th><th>{t("companion.time")} ({t("companion.minutes")})</th></tr></thead>
            <tbody>
              {stats.top.map((t: any) => (
                <tr key={t.game_id}><td>{t.game_id.slice(0,8)}</td><td>{t.sessions}</td><td>{Math.round(t.seconds/60)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>{t("companion.recentSessions")}</h3>
        {(sessions || []).length === 0 ? (
          <EmptyState icon="🎮" message={t("companion.noSessions")} />
        ) : (
          <table className="table">
            <thead><tr><th>{t("companion.game")}</th><th>{t("companion.start")}</th><th>{t("companion.duration")}</th></tr></thead>
            <tbody>
              {(sessions || []).slice(0, 20).map((s: any) => (
                <tr key={s.id}>
                  <td>{s.game_id.slice(0,8)}</td>
                  <td>{new Date(s.started_at).toLocaleString()}</td>
                  <td>{s.duration_seconds ? Math.round(s.duration_seconds/60) + " " + t("companion.minutes") : t("companion.inProgress")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}