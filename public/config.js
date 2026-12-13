// Konfigurasi web. Ubah file ini lalu push ke GitHub; Netlify build ulang otomatis.
window.APP_CONFIG = {
  // Nama Space backend (ZeroGPU), format "user/nama-space"
  apiSpace: "wahyunan/sidewalk-obstacle-geolocation-api",
  // Key ArcGIS untuk peta satelit. JANGAN diisi di sini: diisi otomatis saat build dari
  // environment variable ESRI_API_KEY di Netlify. Kosong = hanya peta OSM.
  esriApiKey: "",
  // Link ke repo dan paper
  repoUrl: "https://github.com/wahyunanandika/sidewalk-obstacle-geolocation",
  paperUrl: "https://isprs-archives.copernicus.org/articles/XLIX-B2-2026/1117/2026/",
  // Untuk pengujian tanpa backend: isi URL file JSON hasil contoh
  mockResultUrl: ""
};
