import { useEffect, useState } from "react";
import { newId, formatDate } from "../utils";
import type { Struktur, Tagesdatensatz as Day } from "../types";

import { readPlusEntries as rows, type PlusEntry as Row } from "../plusRecords";

function describe(r: Row) {
  return [
    r.name.trim() || "Satz +",
    r.kg && r.kg + " kg",
    r.reps && r.reps + " Wdh.",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function Status({ day }: { day: Day }) {
  const done = day.ereignisse?.["sport-abgeschlossen"];
  if (typeof done !== "boolean") return null;
  return (
    <span className={done ? "ht-ok" : "ht-open"}>
      {done
        ? "Training abgeschlossen"
        : "Training nicht erfolgreich abgeschlossen"}
    </span>
  );
}
export function PlusHistory({
  day,
  structure,
}: {
  day: Day;
  structure: Struktur;
}) {
  return (
    <>
      {Object.keys(day.ereignisse)
        .filter((k) => k.endsWith("::plus"))
        .map((k) => {
          const id = k.slice(0, -6);
          return (
            <div key={id} className="ht-history">
              <b>{structure.tracker.find((t) => t.id === id)?.name} · Satz +</b>
              {rows(day, id).map((r) => (
                <div key={r.uid}>{describe(r)}</div>
              ))}
            </div>
          );
        })}
    </>
  );
}
export function PlusStats({ days, id }: { days: Day[]; id: string }) {
  const items = days
    .flatMap((day) => rows(day, id))
    .filter((r) => r.reps !== "");
  if (!items.length) return null;
  return (
    <p className="ht-history">
      Satz + · {items.length} Sätze ·{" "}
      {items.reduce((sum, r) => sum + Number(r.reps), 0)} Wdh.
    </p>
  );
}
const norm = (s: string) => s.trim().toLocaleLowerCase("de");
const hiddenKey = "hollowtrack-plus-hidden";
export function Plus({
  id,
  days,
  date,
  update,
}: {
  id: string;
  days: Day[];
  date: string;
  update: (key: string, value: string) => void;
}) {
  const [focus, setFocus] = useState("");
  const current = rows(
    days.find((d) => d.datum === date),
    id,
  );
  const last = days
    .filter((d) => d.datum < date && rows(d, id).length)
    .sort((a, b) => b.datum.localeCompare(a.datum))[0];
  const names = new Map<string, { name: string; count: number }>();
  for (const d of days)
    for (const k of Object.keys(d.ereignisse)) {
      if (!k.endsWith("::plus")) continue;
      for (const r of rows(d, k.slice(0, -6))) {
        const n = norm(r.name);
        if (!n || r.uid === focus) continue;
        names.set(n, {
          name: r.name.trim(),
          count: (names.get(n)?.count ?? 0) + 1,
        });
      }
    }
  const [hidden, setHidden] = useState<string[]>(() =>
    (() => {
      try {
        const entries: unknown = JSON.parse(localStorage.getItem(hiddenKey) ?? "[]");
        return Array.isArray(entries) ? entries.filter((v): v is string => typeof v === "string") : [];
      } catch { return []; }
    })(),
  );
  const save = (items: Row[]) =>
    update(id + "::plus", items.length ? JSON.stringify(items) : "");
  const change = (uid: string, patch: Partial<Row>) =>
    save(current.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  return (
    <div className="ht-plus">
      {last && (
        <div className="ht-history">
          Satz + · {formatDate(last.datum)}
          {rows(last, id).map((r) => (
            <div key={r.uid}>{describe(r)}</div>
          ))}
        </div>
      )}
      {current.map((r, i) => (
        <div className="ht-row" key={r.uid}>
          <div className="ht-line">
            <b>Satz + · {i + 1}</b>
            <button
              type="button"
              onClick={() => {
                if (confirm("Diesen Satz entfernen?"))
                  save(current.filter((x) => x.uid !== r.uid));
              }}
            >
              Entfernen
            </button>
          </div>
          <div
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setFocus("");
            }}
          >
            <label>
              Name
              <input
                className="field-input"
                autoComplete="off"
                placeholder="z. B. Dropsatz"
                value={r.name}
                onFocus={() => setFocus(r.uid)}
                onChange={(e) => {
                  setFocus(r.uid);
                  change(r.uid, { name: e.target.value });
                }}
              />
            </label>
            {focus === r.uid &&
              [...names.entries()]
                .filter(
                  ([n]) => !hidden.includes(n) && n.includes(norm(r.name)),
                )
                .sort((a, b) => b[1].count - a[1].count)
                .slice(0, 6)
                .map(([n, item]) => (
                  <div
                    className="ht-line ht-option"
                    key={n}
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        change(r.uid, { name: item.name });
                        setFocus("");
                      }}
                    >
                      {item.name}
                    </button>
                    <button
                      type="button"
                      aria-label={"Vorschlag löschen " + item.name}
                      onClick={() => {
                        const next = [...hidden, n];
                        localStorage.setItem(hiddenKey, JSON.stringify(next));
                        setHidden(next);
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
          </div>
          <div className="ht-line">
            <label>
              Gewicht (kg)
              <input
                className="field-input"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={r.kg}
                onChange={(e) => {
                  if (+e.target.value >= 0)
                    change(r.uid, { kg: e.target.value });
                }}
              />
            </label>
            <label>
              Wdh.
              <input
                className="field-input"
                type="number"
                min="0"
                inputMode="numeric"
                value={r.reps}
                onChange={(e) => {
                  if (/^\d*$/.test(e.target.value))
                    change(r.uid, { reps: e.target.value });
                }}
              />
            </label>
          </div>
        </div>
      ))}
      <button
        className="button"
        type="button"
        onClick={() =>
          save([...current, { uid: newId("plus"), name: "", kg: "", reps: "" }])
        }
      >
        Satz +
      </button>
    </div>
  );
}

const key = "hollowtrack-timer-v1";
const defaults = {
  sound: true,
  count: 3,
  volume: 70,
  hz: 880,
  vibrate: false,
  pauses: {} as Record<string, number>,
};
type Config = typeof defaults;
export function timerConfig(): Config {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key) || "{}") };
  } catch {
    return defaults;
  }
}
let audio: AudioContext | undefined;
function prepare() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}
function ring(c: Config) {
  if (c.vibrate) navigator.vibrate?.([150, 100, 150]);
  if (!c.sound || !audio) return;
  const ctx = audio;
  for (let i = 0; i < c.count; i++) {
    const t = ctx.currentTime + 0.03 + i * 0.32;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.frequency.value = c.hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(c.volume * 0.002, t + 0.01);
    gain.gain.linearRampToValueAtTime(0, t + 0.19);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(t);
    oscillator.stop(t + 0.2);
  }
}
export function useTimerTools(c: Config) {
  useEffect(() => {
    const vv = window.visualViewport;
    function position() {
      const bottom = vv ? vv.height + vv.offsetTop : window.innerHeight;
      document.documentElement.style.setProperty(
        "--ht-keyboard",
        Math.max(0, window.innerHeight - bottom) + "px",
      );
      const el = document.activeElement;
      if (
        el instanceof HTMLInputElement &&
        el.getBoundingClientRect().bottom > bottom - 95
      )
        el.scrollIntoView({ block: "center" });
    }
    position();
    vv?.addEventListener("resize", position);
    vv?.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    document.addEventListener("focusin", position);
    return () => {
      vv?.removeEventListener("resize", position);
      vv?.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
      document.removeEventListener("focusin", position);
      document.documentElement.style.removeProperty("--ht-keyboard");
    };
  }, []);
  return { prepare, ring: () => ring(c) };
}
export function TimerSettings() {
  const [c, set] = useState(timerConfig);
  function patch(data: Partial<Config>) {
    const next = { ...c, ...data };
    localStorage.setItem(key, JSON.stringify(next));
    set(next);
  }
  return (
    <details className="ht-settings">
      <summary>Timer · Satzpause</summary>
      <div className="ht-row">
        <label>
          <input
            type="checkbox"
            checked={c.sound}
            onChange={(e) => patch({ sound: e.target.checked })}
          />{" "}
          Signalton
        </label>
        <label>
          Pieptöne ({c.count}){" "}
          <input
            type="range"
            min="1"
            max="5"
            value={c.count}
            onChange={(e) => patch({ count: +e.target.value })}
          />
        </label>
        <label>
          Lautstärke ({c.volume} %){" "}
          <input
            type="range"
            min="0"
            max="100"
            value={c.volume}
            onChange={(e) => patch({ volume: +e.target.value })}
          />
        </label>
        <label>
          Tonhöhe{" "}
          <select
            className="field-input"
            value={c.hz}
            onChange={(e) => patch({ hz: +e.target.value })}
          >
            <option value="520">Tief</option>
            <option value="880">Mittel</option>
            <option value="1200">Hoch</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={c.vibrate}
            onChange={(e) => patch({ vibrate: e.target.checked })}
          />{" "}
          Vibration (wenn unterstützt)
        </label>
        <button
          className="button"
          type="button"
          onClick={() => {
            prepare();
            ring(c);
          }}
        >
          Signal testen
        </button>
        <strong>Pausenzeit je Trainingsart</strong>
        {Object.entries({
          Hypertrophie: 120,
          Maximalkraft: 180,
          Kraftausdauer: 60,
          Techniktraining: 120,
        }).map(([name, n]) => (
          <label key={name}>
            {name}
            <select
              className="field-input"
              value={c.pauses[name] ?? n}
              onChange={(e) =>
                patch({ pauses: { ...c.pauses, [name]: +e.target.value } })
              }
            >
              {[5, 15, 30, 45, 60, 90, 120, 150, 180, 210, 240, 300].map(
                (v) => (
                  <option key={v} value={v}>
                    {v} Sekunden
                  </option>
                ),
              )}
            </select>
          </label>
        ))}
        <small>
          Für ein zuverlässiges Signal die Sportansicht geöffnet und den
          Bildschirm aktiv lassen.
        </small>
      </div>
    </details>
  );
}
