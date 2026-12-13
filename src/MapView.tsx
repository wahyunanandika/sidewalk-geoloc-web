import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Camera, Obstacle } from "./api";
import type { Dict } from "./i18n";
import { CONFIG } from "./config";

// titik sejauh d meter dari (lat, lon) ke arah heading (pendekatan bidang lokal, cukup untuk panah 5 m)
function offset(lat: number, lon: number, headingDeg: number, d: number): [number, number] {
  const h = (headingDeg * Math.PI) / 180;
  const dN = d * Math.cos(h), dE = d * Math.sin(h);
  return [lat + dN / 111320, lon + dE / (111320 * Math.cos((lat * Math.PI) / 180))];
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export default function MapView({ t, cameras, obstacles }: { t: Dict; cameras: Camera[]; obstacles: Obstacle[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const control = useRef<L.Control.Layers | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true }).setView([-2.5, 118], 5);
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 21, maxNativeZoom: 19, attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    const bases: Record<string, L.TileLayer> = { OpenStreetMap: osm };
    if (CONFIG.esriApiKey) {
      bases["Satellite"] = L.tileLayer(
        `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${CONFIG.esriApiKey}`,
        { maxZoom: 21, maxNativeZoom: 19, attribution: "Powered by Esri | Esri, Maxar, Earthstar Geographics, and the GIS User Community" },
      );
    }
    control.current = L.control.layers(bases, undefined, { collapsed: false }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    // nama layer satelit ikut bahasa
    const c = control.current as unknown as { _layers?: { name: string }[]; _update?: () => void } | null;
    if (c?._layers) {
      c._layers.forEach((l) => { if (l.name === "Satellite" || l.name === "Satelit") l.name = t.satellite; });
      c._update?.();
    }
  }, [t]);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: [number, number][] = [];
    for (const c of cameras) {
      const tip = offset(c.lat, c.lon, c.heading, 5);
      L.polyline([[c.lat, c.lon], tip], { color: "#1f2a24", weight: 3 }).addTo(g);
      L.circleMarker([c.lat, c.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#1f2a24", fillOpacity: 1 })
        .bindPopup(`<b>${esc(c.image)}</b><br>heading ${c.heading.toFixed(1)}°`).addTo(g);
      pts.push([c.lat, c.lon], tip);
    }
    for (const o of obstacles) {
      const good = o.diff_m != null && o.diff_m <= 1;
      L.circleMarker([o.lat, o.lon], { radius: 6, color: "#fff", weight: 1.5, fillColor: good ? "#1f8a4c" : "#d9482b", fillOpacity: 0.95 })
        .bindPopup(`<b>${esc(t.classNames[o.name] || o.name)}</b><br>${t.thConf}: ${o.conf.toFixed(2)}<br>${t.thDist}: ${o.dist_m.toFixed(1)}<br>${t.thDiff}: ${o.diff_m == null ? "–" : o.diff_m.toFixed(2)}<br><small>${esc(o.image)}</small>`)
        .addTo(g);
      pts.push([o.lat, o.lon]);
    }
    if (pts.length) m.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 20 });
  }, [cameras, obstacles, t]);

  return (
    <div className="map-wrap">
      <div ref={el} className="map" />
      <div className="legend">
        <span><i className="lg cam" />{t.legendCam}</span>
        <span><i className="lg good" />{t.legendGood}</span>
        <span><i className="lg bad" />{t.legendBad}</span>
      </div>
    </div>
  );
}
