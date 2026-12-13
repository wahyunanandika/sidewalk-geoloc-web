import { Client, handle_file } from "@gradio/client";
import { CONFIG } from "./config";

export type Photo = {
  name: string; status: "ok" | "no_gps_heading" | "no_focal"; n_obs: number; image: string;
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

let clientPromise: Promise<Client> | null = null;
function client() {
  if (!clientPromise) clientPromise = Client.connect(CONFIG.apiSpace);
  return clientPromise;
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
  const c = await client();
  const job = c.submit("/process", {
    files: files.map((f) => handle_file(f)),
    cam_height: p.camHeight, min_conf: p.minConf, max_dist: p.maxDist, focal_override: p.focal,
  });
  for await (const msg of job) {
    if (msg.type === "status") {
      if (msg.stage === "error") throw new Error(typeof msg.message === "string" ? msg.message : JSON.stringify(msg.message ?? "error"));
      if (msg.stage === "pending" && msg.position != null) onStatus(`queue:${msg.position + 1}`);
      else if (msg.stage === "generating" || msg.stage === "pending") onStatus("run");
    }
    if (msg.type === "data") return msg.data[0] as Result;
  }
  throw new Error("no data");
}

export async function exportResult(res: Result, crs: "wgs84" | "utm", fmt: "gpkg" | "shp"): Promise<void> {
  if (CONFIG.mockResultUrl) throw new Error("Export needs the backend (mock mode)");
  const c = await client();
  const slim = { obstacles: res.obstacles, cameras: res.cameras };   // gambar tidak perlu dikirim balik
  const out = await c.predict("/export", { result_json: JSON.stringify(slim), crs, fmt });
  const file = (out.data as { url: string; orig_name?: string }[])[0];
  const blob = await (await fetch(file.url)).blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.orig_name || `sidewalk_obstacles.${fmt === "gpkg" ? "gpkg" : "zip"}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export { errMessage };

export function utmZone(lat: number, lon: number): string {
  return `${Math.floor((lon + 180) / 6) + 1}${lat >= 0 ? "N" : "S"}`;
}
