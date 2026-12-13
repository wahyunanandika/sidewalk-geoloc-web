// Konfigurasi yang bisa diubah langsung di Hugging Face (tab Files -> config.js -> Edit), tanpa build ulang.
window.APP_CONFIG = {
  // Nama Space backend (ZeroGPU), format "user/nama-space"
  apiSpace: "wahyunan/sidewalk-obstacle-geolocation-api",
  // API key ArcGIS Developer (gratis) untuk peta satelit. Kosongkan = hanya peta OSM.
  esriApiKey: "",
  // Link ke repo dan paper
  repoUrl: "https://github.com/wahyunanandika/sidewalk-obstacle-geolocation",
  paperUrl: "https://isprs-archives.copernicus.org/articles/XLIX-B2-2026/1117/2026/",
  // Untuk pengujian tanpa backend: isi URL file JSON hasil contoh
  mockResultUrl: ""
};
