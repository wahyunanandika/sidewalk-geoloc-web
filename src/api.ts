// Memanggil Space backend lewat API HTTP Gradio dengan fetch biasa (tanpa cookie).
// Library @gradio/client tidak dipakai karena selalu mengirim credentials: "include",
// yang diblokir CORS saat web di-host di domain lain (mis. Netlify).
import { CONFIG } from "./config";

export type Detection = {
  n: number; name: string; conf: number; color: string; dist_m: number | null;
  status: "mapped" | "low_conf" | "off_sidewalk" | "above_horizon" | "too_far" | "not_checked";
};
export type ClassInfo = { name: string; color: string };
export type Photo = {
  name: string; status: "ok" | "no_gps_heading" | "no_focal"; n_obs: number;
  image_seg: string; image_det: string; detections: Detection[];
  camera?: string; f_px?: number; f_src?: string; heading?: number; decl?: number; method?: string;
  h_fit?: number; scale?: number; pitch_fit?: number; make?: string; model?: string;
};
export type Obstacle = {
  image: string; name: string; conf: number; dist_m: number; diff_m: number | null;
  lat: number; lon: number; east_m: number; north_m: number; [k: string]: unknown;
};
export type Camera = { image: string; lat: number; lon: number; heading: number; camera?: string; n_obs: number };
export type Result = { photos: Photo[]; obstacles: Obstacle[]; cameras: Camera[]; log: string };
export type Params = { camHeight: number; minConf: number; maxDist: number; focal: number };
type FileData = { path: string; url?: string; orig_name?: string; meta: { _type: "gradio.FileData" } };

// "user/nama-space" -> https://user-nama-space.hf.space (bisa ditimpa dengan CONFIG.apiUrl)
function apiRoot(): string {
  if (CONFIG.apiUrl) return CONFIG.apiUrl.replace(/\/$/, "");
  const sub = CONFIG.apiSpace.toLowerCase().replace(/[/_.]/g, "-");
  return `https://${sub}.hf.space`;
}

async function upload(files: File[]): Promise<FileData[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f, f.name));
  const r = await fetch(`${apiRoot()}/gradio_api/upload`, { method: "POST", body: form });
  if (!r.ok) throw new Error(`upload ${r.status}`);
  const paths: string[] = await r.json();
  return paths.map((path, i) => ({ path, orig_name: files[i].name, meta: { _type: "gradio.FileData" } }));
}

// POST /gradio_api/call/<endpoint> -> event_id, lalu baca hasil dari stream SSE
async function call(endpoint: string, data: unknown[], onStatus?: (s: string) => void): Promise<unknown> {
  const root = apiRoot();
  const r = await fetch(`${root}/gradio_api/call/${endpoint}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }),
  });
  if (!r.ok) throw new Error(`${endpoint} ${r.status}`);
  const { event_id } = await r.json();
  const s = await fetch(`${root}/gradio_api/call/${endpoint}/${event_id}`);
  if (!s.ok || !s.body) throw new Error(`${endpoint} stream ${s.status}`);

  const reader = s.body.getReader();
  const dec = new TextDecoder();
  let buf = "", event = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).replace(/\r$/, "");
      buf = buf.slice(nl + 1);
      if (line.startsWith("event:")) {
        event = line.slice(6).trim();
        if (event === "generating" || event === "heartbeat") onStatus?.("run");
      } else if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (event === "complete") return (JSON.parse(payload) as unknown[])[0];
        if (event === "error") {
          let msg = "server error";
          try { const p = JSON.parse(payload); if (p) msg = typeof p === "string" ? p : JSON.stringify(p); } catch { /* */ }
          throw new Error(msg);
        }
      }
    }
  }
  throw new Error("no data");
}

function errMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}

export async function processPhotos(files: File[], p: Params, onStatus: (s: string) => void): Promise<Result> {
  if (CONFIG.mockResultUrl) {
    onStatus("mock");
    await new Promise((r) => setTimeout(r, 600));
    return (await fetch(CONFIG.mockResultUrl)).json();
  }
  onStatus("run");
  const fds = await upload(files);
  return (await call("process", [fds, p.camHeight, p.minConf, p.maxDist, p.focal], onStatus)) as Result;
}

export async function exportResult(res: Result, crs: "wgs84" | "utm", fmt: "gpkg" | "shp"): Promise<void> {
  if (CONFIG.mockResultUrl) throw new Error("Export needs the backend (mock mode)");
  const slim = { obstacles: res.obstacles, cameras: res.cameras };   // gambar tidak perlu dikirim balik
  const file = (await call("export", [JSON.stringify(slim), crs, fmt])) as FileData;
  const url = file.url || `${apiRoot()}/gradio_api/file=${file.path}`;
  const blob = await (await fetch(url)).blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.orig_name || `sidewalk_obstacles.${fmt === "gpkg" ? "gpkg" : "zip"}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export async function fetchClasses(): Promise<ClassInfo[]> {
  if (CONFIG.mockResultUrl) return [];
  return (await call("classes", [])) as ClassInfo[];
}

export { errMessage };

export function utmZone(lat: number, lon: number): string {
  return `${Math.floor((lon + 180) / 6) + 1}${lat >= 0 ? "N" : "S"}`;
}
