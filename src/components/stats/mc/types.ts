export type GroupBy = "project" | "gameVersion";
export type Interval = "day" | "week" | "month";
export type ChartKind = "line" | "area" | "bar";

export interface DownloadsQuery {
  days: number;
  gameVersion?: string;
  project?: string;
  groupBy: GroupBy;
}

export interface DownloadCount {
  key: string;
  downloads: number;
}

export interface DownloadSeries {
  key: string;
  name: string;
  slug?: string;
  icon?: string;
  total: number;
  points: number[];
}

export interface DownloadsResponse {
  generatedAt: string;
  from: string;
  to: string;
  total: number;
  gameVersions: DownloadCount[];
  /** Platform family (fabric, paper, neoforge, ...) of the downloaded files */
  platforms: DownloadCount[];
  series: DownloadSeries[];
}

export interface HistoryResponse {
  generatedAt: string;
  days: string[];
  versions: { version: string; installs: number[] }[];
}

export type Counts = Record<string, number>;

export interface Range {
  min: number;
  max: number;
  avg: number;
}

export interface VMBuild {
  platform: string;
  mcVersion: string;
  version: string;
  installs: number;
}

export interface VMStats {
  generatedAt: string;
  servers: {
    total: number;
    integrated: number;
    platforms: Counts;
    mcVersions: Counts;
    versions: Counts;
    enchantVersions: Counts;
    groups: Range;
    defaultConfig: number;
    overridesDefault: number;
    /** Documented default, otherwise the most common value */
    settingDefaults: Record<string, string>;
    enchantDefaults: Record<string, string>;
    builds: VMBuild[];
    settings: Record<string, Counts>;
    enchantSettings: Record<string, Counts>;
  };
  clients: {
    total: number;
    platforms: Counts;
    mcVersions: Counts;
    versions: Counts;
    patterns: Range;
    whitelistPatterns: Range;
  };
}

/** active = installs right now, the rest sums up the last usageDays days */
export interface MCHUsage {
  active: number;
  played: number;
  starts: number;
  minutes: number;
}

export interface MCHChallenge {
  key: string;
  keyed: MCHUsage;
  free: MCHUsage;
  allTime?: { played: number; starts: number; minutes: number; since: string };
}

export interface MCHStats {
  generatedAt: string;
  usageDays: number;
  servers: {
    total: number;
    /** Servers with a connected MUtils account */
    keyed: number;
    platforms: Counts;
    mcVersions: Counts;
    versions: Counts;
    addons: Range;
    withAddons: number;
  };
  challenges: MCHChallenge[];
}

export interface MCHHistory extends HistoryResponse {
  challenges: { key: string; active: number[]; played: number[]; starts: number[]; minutes: number[] }[];
}

export interface PlatformProject {
  id: string;
  slug: string;
  name: string;
  summary: string;
  icon: string | null;
  downloads: number;
  url: string;
  type: string;
  loaders: string[];
  updated: string | null;
}

export interface MinecraftProjects {
  downloads: number;
  projectCount: number;
  modrinth?: { url: string; downloads: number; projectCount: number; projects: PlatformProject[] };
  curseforge?: { url: string; downloads: number; projectCount: number; projects: PlatformProject[] };
  updatedAt: string;
}

export interface RailConfig {
  visible: string[];
}

/** A series ready for the chart: one value per bucket */
export interface ChartSeries {
  key: string;
  name: string;
  color: string;
  total: number;
  values: number[];
}
