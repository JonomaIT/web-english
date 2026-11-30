import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useLocation } from "react-router";
import { useStudy } from "../app/studyContext";
import { SignIn } from "../components/SignIn";
import { SyncBadge } from "../components/SyncBadge";
import { exportProgress, importProgress } from "../progress/store";

/** Settings, apart from the review: the pace, the sign-in that syncs progress, and the backup. */
export default function SettingsPage() {
  const { progress, settings, setSettings, replaceProgress } = useStudy();
  const [message, setMessage] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { hash } = useLocation();

  // "Sign in to sync" (the header) lands on /settings#sync: the sign-in form.
  useEffect(() => {
    if (hash !== "#sync") return;
    const target = document.getElementById("sync");
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.querySelector<HTMLInputElement>("input[name=username]")?.focus({ preventScroll: true });
  }, [hash]);

  const download = () => {
    const blob = new Blob([exportProgress(progress)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `english-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      replaceProgress(importProgress(await f.text()));
      setMessage("Progress imported.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = "";
    }
  };

  return (
    <>
      <div className="section__head">
        <span className="eyebrow">Settings</span>
        <h1 className="page-title">Your pace</h1>
      </div>
      <div className="card settings">
        <label className="field">
          <span>New cards per day</span>
          <input
            type="number"
            name="newPerDay"
            inputMode="numeric"
            min={0}
            max={200}
            value={settings.newPerDay}
            onChange={(e) =>
              setSettings({
                ...settings,
                newPerDay: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
              })
            }
          />
        </label>
        <label className="field field--check">
          <input
            type="checkbox"
            checked={settings.autoplay}
            onChange={(e) => setSettings({ ...settings, autoplay: e.target.checked })}
          />
          <span>Play the English audio when the answer is revealed</span>
        </label>
        <div className="settings__backup" id="sync">
          <div className="settings__sync">
            <SyncBadge />
            <SignIn />
          </div>
          <p className="hint">A backup, or moving progress without signing in:</p>
          <div className="actions">
            <button className="btn btn--secondary" type="button" onClick={download}>
              Export progress
            </button>
            <button className="btn btn--secondary" type="button" onClick={() => file.current?.click()}>
              Import progress
            </button>
            <input ref={file} type="file" accept="application/json" hidden onChange={(e) => void upload(e)} />
          </div>
          {message ? (
            <p className="hint" role="status">
              {message}
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
