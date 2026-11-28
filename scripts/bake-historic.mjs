#!/usr/bin/env node
/**
 * Historic cables bake script.
 * This script is a no-op since the historic cables data is manually maintained
 * in data/historic-cables.json. The --dry-run flag is supported for compatibility
 * with the bake script pattern.
 */
const dry = process.argv.includes('--dry-run');

if (dry) {
  console.log('dry-run: historic cables data is maintained manually in data/historic-cables.json');
  console.log('No network fetch required for this dataset');
  process.exit(0);
}

console.log('Historic cables data is maintained manually in data/historic-cables.json');
console.log('No action needed - the JSON file is the source of truth');
process.exit(0);
