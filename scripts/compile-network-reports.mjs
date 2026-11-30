import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

// FIN's reporting entities are geographic evidence. Keep them out of the checkout catalog.
export function writeNetworkReports(directory) {
  const source = new URL('../src/data/geography/fin-network-reports.json.gz', import.meta.url);
  const { networks } = JSON.parse(gunzipSync(readFileSync(source)));
  const regions = new Map();
  for (const [, name, zips] of networks) {
    if (!name) continue;
    for (const zip of zips) {
      const prefix = zip.slice(0, 3);
      if (!regions.has(prefix)) regions.set(prefix, new Map());
      const region = regions.get(prefix);
      if (!region.has(zip)) region.set(zip, new Set());
      region.get(zip).add(name);
    }
  }
  for (const [prefix, region] of regions) {
    const names = [...new Set([...region.values()].flatMap(set => [...set]))].sort();
    const indices = new Map(names.map((name, index) => [name, index]));
    const rows = Object.fromEntries([...region].map(([zip, set]) => [
      zip, [...set].map(name => indices.get(name)).sort((a, b) => a-b)
    ]));
    writeFileSync(join(directory, 'networks-' + prefix + '.json'), JSON.stringify({ names, rows }));
  }
  return regions.size;
}
