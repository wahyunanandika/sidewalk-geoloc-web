export type AppConfig = {
  apiSpace: string;
  esriApiKey: string;
  repoUrl: string;
  paperUrl: string;
  mockResultUrl: string;
};

declare global {
  interface Window { APP_CONFIG?: Partial<AppConfig> }
}

export const CONFIG: AppConfig = {
  apiSpace: "wahyunan/sidewalk-obstacle-geolocation-api",
  esriApiKey: "",
  repoUrl: "https://github.com/wahyunanandika/sidewalk-obstacle-geolocation",
  paperUrl: "https://isprs-archives.copernicus.org/articles/XLIX-B2-2026/1117/2026/",
  mockResultUrl: "",
  ...(window.APP_CONFIG || {}),
};
