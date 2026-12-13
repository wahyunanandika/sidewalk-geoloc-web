import { useEffect, useMemo, useRef, useState } from "react";
import exifr from "exifr";
import { DICTS, type Lang } from "./i18n";
import Onboarding, { onboardingSeen } from "./Onboarding";
import MapView from "./MapView";
import { errMessage, exportResult, processPhotos, utmZone, type Detection, type Result } from "./api";
import type { Dict } from "./i18n";
import { CONFIG } from "./config";

const MAX_PHOTOS = 5;
type ExifState = "checking" | "ok" | "nogps" | "noheading";
type Item = { file: File; url: string; exif: ExifState };

function initialLang(): Lang {
  try {
    const s = localStorage.getItem("sog_lang");
    if (s === "id" || s === "en") return s;
  } catch { /* storage tidak tersedia */ }
  return navigator.language?.toLowerCase().startsWith("id") ? "id" : "en";
}

async function checkExif(f: File): Promise<ExifState> {
  try {
    const gps = await exifr.gps(f);
    if (!gps || gps.latitude == null) return "nogps";
    const d = await exifr.parse(f, { gps: true, pick: ["GPSImgDirection"] });
    return d && d.GPSImgDirection != null ? "ok" : "noheading";
  } catch {
    return "nogps";
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = DICTS[lang];
  const [showGuide, setShowGuide] = useState(!onboardingSeen());
  const [items, setItems] = useState<Item[]>([]);
  const [camHeight, setCamHeight] = useState(1.4);
  const [minConf, setMinConf] = useState(0.5);
  const [maxDist, setMaxDist] = useState(15);
  const [focal, setFocal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [crs, setCrs] = useState<"wgs84" | "utm">("wgs84");
  const [fmt, setFmt] = useState<"gpkg" | "shp">("gpkg");
  const [exporting, setExporting] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("sog_lang", lang); } catch { /* */ }
  }, [lang]);

  function addFiles(list: FileList | File[]) {
    const jpgs = Array.from(list).filter((f) => /\.jpe?g$/i.test(f.name) || f.type === "image/jpeg");
    const room = MAX_PHOTOS - items.length;
    const fresh = jpgs.slice(0, Math.max(0, room)).map((file) => ({ file, url: URL.createObjectURL(file), exif: "checking" as ExifState }));
    if (!fresh.length) return;
    setItems((cur) => [...cur, ...fresh]);
    fresh.forEach(async (it) => {
      const s = await checkExif(it.file);
      setItems((cur) => cur.map((c) => (c.file === it.file ? { ...c, exif: s } : c)));
    });
  }

  async function loadExample() {
    const name = "IMG_20250905_172550.jpg";
    const blob = await (await fetch(`examples/${name}`)).blob();
    setItems([]);
    addFiles([new File([blob], name, { type: "image/jpeg" })]);
  }

  async function run() {
    if (!items.length) { setError(t.errNoFiles); return; }
    setBusy(true); setError(""); setStatus("");
    try {
      const r = await processPhotos(items.map((i) => i.file), { camHeight, minConf, maxDist, focal }, setStatus);
      setResult(r);
    } catch (e) {
      const m = errMessage(e);
      setError(/quota|ZeroGPU|GPU task aborted/i.test(m) ? t.errQuota : m === "NO_FILES" ? t.errNoFiles : `${t.errGeneric}: ${m}`);
    } finally {
      setBusy(false); setStatus("");
    }
  }

  async function download() {
    if (!result || (!result.obstacles.length && !result.cameras.length)) { setError(t.errNoResults); return; }
    setExporting(true); setError("");
    try { await exportResult(result, crs, fmt); }
    catch (e) { setError(`${t.errGeneric}: ${errMessage(e)}`); }
    finally { setExporting(false); }
  }

  const zone = useMemo(() => {
    const c = result?.cameras[0] || result?.obstacles[0];
    return c ? utmZone(c.lat, c.lon) : null;
  }, [result]);

  const statusText = status.startsWith("queue:") ? `${t.queue}${status.slice(6)}` : t.processing;
  const exifLabel: Record<ExifState, string> = { checking: t.exifChecking, ok: t.exifOk, nogps: t.exifNoGps, noheading: t.exifNoHeading };

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>{t.appTitle}</h1>
          <p className="sub">{t.appSub}</p>
        </div>
        <div className="top-actions">
          <button className="btn ghost" onClick={() => setShowGuide(true)}>{t.guide}</button>
          <div className="lang" role="group" aria-label="language">
            {(["id", "en"] as Lang[]).map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      <main className="grid">
        <section className="panel">
          <h2>{t.upload}</h2>
          <div
            className={`drop ${drag ? "drag" : ""}`}
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter") input.current?.click(); }}
          >
            <span>{t.dropHint}</span>
            <input ref={input} type="file" accept=".jpg,.jpeg,image/jpeg" multiple hidden
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
          </div>
          <button className="link" onClick={loadExample}>{t.tryExample}</button>

          {items.length > 0 && (
            <ul className="files">
              {items.map((it) => (
                <li key={it.url}>
                  <img src={it.url} alt="" />
                  <div>
                    <div className="fname">{it.file.name}</div>
                    <div className={`badge ${it.exif}`}>{exifLabel[it.exif]}</div>
                  </div>
                  <button className="x small" aria-label={t.remove}
                    onClick={() => setItems((cur) => cur.filter((c) => c !== it))}>×</button>
                </li>
              ))}
            </ul>
          )}

          <label className="field">
            <span>{t.camHeight}</span>
            <input type="number" step="0.05" min="0.3" max="3" value={camHeight}
              onChange={(e) => setCamHeight(parseFloat(e.target.value) || 1.4)} />
            <small>{t.camHeightHelp}</small>
          </label>

          <details className="adv">
            <summary>{t.advanced}</summary>
            <label className="field">
              <span>{t.minConf}: {minConf.toFixed(2)}</span>
              <input type="range" min="0.05" max="0.95" step="0.05" value={minConf} onChange={(e) => setMinConf(parseFloat(e.target.value))} />
            </label>
            <label className="field">
              <span>{t.maxDist}: {maxDist}</span>
              <input type="range" min="5" max="30" step="1" value={maxDist} onChange={(e) => setMaxDist(parseInt(e.target.value))} />
            </label>
            <label className="field">
              <span>{t.focal}</span>
              <input type="number" min="0" step="1" value={focal} onChange={(e) => setFocal(parseFloat(e.target.value) || 0)} />
            </label>
          </details>

          <button className="btn big" disabled={busy || !items.length} onClick={run}>
            {busy ? statusText : t.process}
          </button>
          {busy && <div className="bar"><div /></div>}
          {error && <div className="error" role="alert">{error}</div>}
        </section>

        <section className="panel map-panel">
          <h2>{t.map}</h2>
          <MapView t={t} cameras={result?.cameras || []} obstacles={result?.obstacles || []} />
        </section>
      </main>

      <section className="panel results">
        <h2>{t.results}</h2>
        {!result && <p className="muted">{t.noResults}</p>}
        {result && (
          <>
            <div className="export">
              <h3>{t.download}</h3>
              <div className="opts">
                <fieldset>
                  <legend>{t.crs}</legend>
                  <label><input type="radio" checked={crs === "wgs84"} onChange={() => setCrs("wgs84")} /> WGS84 (EPSG:4326)</label>
                  <label><input type="radio" checked={crs === "utm"} onChange={() => setCrs("utm")} /> {zone ? t.utmLabel(zone) : "UTM"}</label>
                </fieldset>
                <fieldset>
                  <legend>{t.format}</legend>
                  <label><input type="radio" checked={fmt === "gpkg"} onChange={() => setFmt("gpkg")} /> GeoPackage (.gpkg)</label>
                  <label><input type="radio" checked={fmt === "shp"} onChange={() => setFmt("shp")} /> Shapefile (.zip)</label>
                </fieldset>
                <button className="btn" disabled={exporting} onClick={download}>{exporting ? "…" : t.downloadBtn}</button>
              </div>
            </div>

            {result.photos.map((p) => {
              const rows = result.obstacles.filter((o) => o.image === p.name);
              return (
                <article className="photo" key={p.name}>
                  <div className="photo-head">
                    <h3>{p.name}</h3>
                    <span className="pill">{t.photoCount(p.n_obs)}</span>
                  </div>
                  {p.status === "no_gps_heading" && <p className="error">{t.statusNoGps}</p>}
                  {p.status === "no_focal" && <p className="error">{t.statusNoFocal}</p>}
                  <div className="duo">
                    <figure>
                      <img className="det" src={p.image_seg} alt="" />
                      <figcaption>{t.segCaption}</figcaption>
                    </figure>
                    <figure>
                      <img className="det" src={p.image_det} alt="" />
                      <figcaption>{t.detCaption}</figcaption>
                    </figure>
                  </div>
                  {p.detections.length > 0 && <Legend t={t} dets={p.detections} maxDist={maxDist} />}
                  {rows.length > 0 && (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>{t.thName}</th><th>{t.thConf}</th><th>{t.thDist}</th><th title={t.diffHelp}>{t.thDiff} ⓘ</th><th>Lat</th><th>Lon</th></tr></thead>
                        <tbody>
                          {rows.map((o, k) => (
                            <tr key={k}>
                              <td>{t.classNames[o.name] || o.name}</td><td>{o.conf.toFixed(2)}</td><td>{o.dist_m.toFixed(1)}</td>
                              <td className={o.diff_m != null && o.diff_m <= 1 ? "ok" : "warn"}>{o.diff_m == null ? "–" : o.diff_m.toFixed(2)}</td>
                              <td>{o.lat.toFixed(7)}</td><td>{o.lon.toFixed(7)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <details className="tech">
                    <summary>{t.details}</summary>
                    <dl>
                      <dt>Camera</dt><dd>{p.camera ?? "–"}</dd>
                      <dt>Focal</dt><dd>{p.f_px ? `${p.f_px.toFixed(0)} px (${p.f_src})` : "–"}</dd>
                      <dt>Heading</dt><dd>{p.heading != null ? `${p.heading.toFixed(1)}° (decl ${p.decl?.toFixed(2)}°)` : "–"}</dd>
                      <dt>Plane fit</dt><dd>{p.h_fit != null ? `h_fit ${p.h_fit.toFixed(2)} m · scale ${p.scale?.toFixed(3)} · pitch ${p.pitch_fit != null ? p.pitch_fit.toFixed(1) + "°" : "–"} (${p.method})` : "–"}</dd>
                    </dl>
                  </details>
                </article>
              );
            })}
            <details className="tech">
              <summary>{t.log}</summary>
              <pre>{result.log}</pre>
            </details>
          </>
        )}
      </section>

      <footer className="foot">
        <span>{t.footer}</span>
        <a href={CONFIG.repoUrl} target="_blank" rel="noreferrer">GitHub</a>
        <a href={CONFIG.paperUrl} target="_blank" rel="noreferrer">ISPRS 2026</a>
      </footer>

      {showGuide && <Onboarding t={t} onClose={() => setShowGuide(false)} />}
    </div>
  );
}

function Legend({ t, dets, maxDist }: { t: Dict; dets: Detection[]; maxDist: number }) {
  const groups = new Map<string, { color: string; total: number; mapped: number }>();
  for (const d of dets) {
    const g = groups.get(d.name) || { color: d.color, total: 0, mapped: 0 };
    g.total += 1;
    if (d.status === "mapped") g.mapped += 1;
    groups.set(d.name, g);
  }
  const dropped = dets.filter((d) => d.status !== "mapped");
  return (
    <div className="legend-box">
      <h4>{t.foundTitle}</h4>
      <div className="chips">
        {[...groups.entries()].map(([name, g]) => (
          <span className="chip" key={name}>
            <i style={{ background: g.color }} />
            {t.classNames[name] || name} <b>{g.mapped}/{g.total}</b>
          </span>
        ))}
      </div>
      {dropped.length > 0 && (
        <>
          <h4>{t.notMappedTitle}</h4>
          <ul className="drop-list">
            {dropped.map((d) => (
              <li key={d.n}>
                <span className="num" style={{ background: d.color }}>{d.n}</span>
                {t.classNames[d.name] || d.name} ({d.conf.toFixed(2)}): {t.reason[d.status] || d.status}
                {d.status === "too_far" && d.dist_m != null ? ` (${d.dist_m.toFixed(1)} m > ${maxDist} m)` : ""}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
