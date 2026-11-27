#!/usr/bin/env node
/**
 * Bake GEM GOIT/GGIT pipeline routes (CC BY 4.0).
 * Fetches pipeline data from https://github.com/GlobalEnergyMonitor/GOIT-GGIT-pipeline-routes
 * and writes to data/gem-pipelines.json.
 *
 * Usage:
 *   --dry-run: Print info and exit without network access
 *   (no flags): Fetch and bake pipeline data
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dry = process.argv.includes('--dry-run');

const GEM_REPO_URL = 'https://github.com/GlobalEnergyMonitor/GOIT-GGIT-pipeline-routes';
const GEM_RAW_URL = 'https://raw.githubusercontent.com/GlobalEnergyMonitor/GOIT-GGIT-pipeline-routes/main/data';
const OUTPUT_FILE = path.join(__dirname, '../data/gem-pipelines.json');

async function run() {
  if (dry) {
    console.log('Dry-run: would fetch from:', GEM_REPO_URL);
    console.log('Intended output:', OUTPUT_FILE);
    console.log('Filter: pipelines with "subsea" or "offshore" in tags');
    process.exit(0);
  }

  try {
    // Note: GEM repo may require authentication for some files.
    // For public access, we'll try to fetch the main pipeline GeoJSON.
    const pipelineUrl = `${GEM_RAW_URL}/pipelines.geojson`;

    console.log('Fetching pipeline data from GEM repository...');
    const response = await fetch(pipelineUrl);

    if (!response.ok) {
      console.error(`Failed to fetch pipeline data: ${response.status} ${response.statusText}`);
      console.error('GEM repository may require authentication. Using fallback empty dataset.');
      const emptyDataset = {
        type: 'FeatureCollection',
        features: [],
        attribution: 'GEM GOIT/GGIT (CC BY 4.0)'
      };
      await fs.writeFile(OUTPUT_FILE, JSON.stringify(emptyDataset, null, 2));
      return;
    }

    const geojson = await response.json();

    // Filter for subsea/offshore pipelines if tags exist
    const filteredFeatures = geojson.features.filter(feature => {
      const props = feature.properties || {};
      const tags = props.tags || {};
      return tags.subsea === 'yes' || tags.offshore === 'yes' ||
             props.subsea === 'yes' || props.offshore === 'yes';
    });

    const output = {
      type: 'FeatureCollection',
      features: filteredFeatures,
      attribution: 'GEM GOIT/GGIT (CC BY 4.0)'
    };

    // Write to temp file first, then rename for atomic write
    const tempFile = `${OUTPUT_FILE}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(output, null, 2));
    await fs.rename(tempFile, OUTPUT_FILE);

    console.log(`Successfully baked ${filteredFeatures.length} subsea/offshore pipelines to ${OUTPUT_FILE}`);
  } catch (error) {
    console.error('Error baking GEM pipelines:', error);
    process.exit(1);
  }
}

run();
