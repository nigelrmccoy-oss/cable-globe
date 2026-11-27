#!/usr/bin/env node
/**
 * Bake EMODnet Human Activities layers (CC BY 4.0).
 * Unit tests call this with --dry-run and must not hit the network.
 */
const dry = process.argv.includes('--dry-run');
if (dry) {
  console.log('EMODnet Human Activities records:');
  console.log('- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/39ebe289-410b-4a5d-88a4-51bfcde538de');
  console.log('- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/41b339f8-b29c-4550-b787-3d68f08fdbcc');
  console.log('- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/aca3dd01-77ac-47fe-8291-6ca916daaa6d');
  console.log('\nIntended WFS endpoints:');
  console.log('- https://ows.emodnet-humanactivities.eu/wfs');
  console.log('- https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:HumanActivities&outputFormat=application/json');
  process.exit(0);
}
console.error('Refusing to fetch without --dry-run in the scaffold. See queue/v01/.');
process.exit(2);
