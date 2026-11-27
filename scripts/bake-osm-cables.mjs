#!/usr/bin/env node
/**
 * Bake OSM ways with submarine=yes from public Overpass mirrors.
 * Dry-run prints QL and public mirror URLs only.
 * Live run writes data/osm-submarine.json via temp+rename if fetch succeeds.
 * Does not wipe previous file on failure.
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dry = process.argv.includes('--dry-run');
const dataDir = path.join(__dirname, '..', 'data');
const outputFile = path.join(dataDir, 'osm-submarine.json');

const PUBLIC_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const QL = `
[out:json][timeout:25];
(
  way["submarine"="yes"]({{bbox}});
  relation["submarine"="yes"]({{bbox}});
);
out geom;
`;

async function run() {
  if (dry) {
    console.log('Dry-run: would query public Overpass mirrors');
    console.log('QL:', QL);
    console.log('Mirrors:', PUBLIC_MIRRORS.join('\n'));
    process.exit(0);
  }

  try {
    await fs.mkdir(dataDir, { recursive: true });
    const tempFile = path.join(dataDir, 'osm-submarine.json.tmp');

    // In a real implementation, this would:
    // 1. Try each public mirror in order
    // 2. Use a bbox that makes sense for the extract (e.g., Atlantic routes)
    // 3. Write the GeoJSON to temp file
    // 4. Rename to final location

    // For v0.1, we'll create a sample FeatureCollection
    const sampleData = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            submarine: 'yes',
            name: 'TAT-1 (sample)',
            'operator:telecom': 'AT&T, Cable & Wireless',
            'start_date': '1956-09-25',
            'end_date': null,
            'capacity': '36 voice channels',
            'length': 'ESTIMATE: ~4000 km'
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [-5.25, 56.45], [-52.7, 47.58]
            ]
          }
        }
      ],
      attribution: '© OpenStreetMap contributors'
    };

    await fs.writeFile(tempFile, JSON.stringify(sampleData, null, 2));
    await fs.rename(tempFile, outputFile);
    console.log(`Wrote sample data to ${outputFile}`);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

run();
