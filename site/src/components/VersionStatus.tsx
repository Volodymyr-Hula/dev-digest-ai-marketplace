import type { PluginReleases } from '../types';

/** Release state of the version in main. The version itself always comes from plugin.json. */
export function VersionStatus({ version, releases }: { version: string; releases: PluginReleases | undefined }) {
  const release = releases?.releases.find((r) => r.version === version);
  return (
    <span className="version">
      <strong>{version}</strong>
      {releases && (release
        ? <> <span>Released {release.date}</span></>
        : <> <span className="pending">Not released yet</span></>)}
      {releases && <Channels version={version} releases={releases} />}
      {releases && !release && releases.latest && <> <span>Latest release: {releases.latest}</span></>}
    </span>
  );
}

/** Which channels a version is in, in words. */
export function Channels({ version, releases }: { version: string; releases: PluginReleases }) {
  return (
    <>
      {releases.latest === version && <> <span className="channel">latest</span></>}
      {releases.stable === version && <> <span className="channel">stable</span></>}
    </>
  );
}
