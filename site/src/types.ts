// Shape of the files written by scripts/build-index.mjs. Described in docs/SITE-SPEC.md.
export const SCHEMA_VERSION = 1;

export type ArtifactKind = 'skill' | 'agent' | 'hook';
export type Kind = 'plugin' | ArtifactKind;
export const KINDS: readonly Kind[] = ['plugin', 'skill', 'agent', 'hook'];

export type Invocation = 'user-and-model' | 'user-only' | 'model-only' | 'agent' | 'automatic';

export interface Dependency {
  name: string;
  range: string;
  direct: boolean;
}

export interface Plugin {
  name: string;
  version: string;
  description: string;
  owners: string[];
  author: string;
  license: string;
  keywords: string[];
  compatibility: string;
  dependencies: Dependency[];
  usedBy: string[];
  artifacts: string[];
  sourcePath: string;
  readme: string;
  compatibilityBody: string;
}

export interface HookDetails {
  event: string;
  groups: { matcher: string; commands: string[] }[];
}

interface ArtifactBase {
  id: string;
  name: string;
  plugin: string;
  fullName: string;
  description: string;
  invocation: Invocation;
  sourcePath: string;
}

export interface TextArtifact extends ArtifactBase {
  kind: 'skill' | 'agent';
  details: Record<string, string>;
  body: string;
}

export interface HookArtifact extends ArtifactBase {
  kind: 'hook';
  details: HookDetails;
}

export type Artifact = TextArtifact | HookArtifact;

export interface CatalogIndex {
  schemaVersion: number;
  commit: string;
  marketplace: { name: string; description: string; owner: string; repository: string };
  plugins: Plugin[];
  artifacts: Artifact[];
}

export interface Release {
  version: string;
  tag: string;
  commit: string;
  date: string;
  notes: string;
}

export interface PluginReleases {
  current: string;
  currentReleased: boolean;
  latest: string | null;
  stable: string | null;
  unreleasedNotes: string | null;
  releases: Release[];
}

export interface Releases {
  schemaVersion: number;
  commit: string;
  plugins: Record<string, PluginReleases>;
}

export interface Stats {
  schemaVersion: number;
  commit: string;
  counts: { plugins: number; skills: number; agents: number; hooks: number; releases: number };
}
