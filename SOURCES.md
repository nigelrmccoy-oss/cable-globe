# Sources — Cable Globe

Public, openly licensed layers only. **Do not use TeleGeography Submarine Cable Map data** (subscriber database; geocoded use requires an annual licence; do not bake or redistribute it).

## Open cable and pipeline layers (used in: offshore platforms, subsea pipelines, underwater power cables, offshore wind farms)

- OpenStreetMap `submarine=yes` ways (telecom, power and pipelines are mixed — keep tags). ODbL. © OpenStreetMap contributors. Query via public Overpass mirrors, not the Ontario extract.
- OpenStreetMap offshore platforms (`man_made=offshore_platform`), subsea pipelines (`man_made=pipeline` + `location=underwater`), underwater power cables (`power=cable` + `location=underwater`), and offshore wind farms (`generator:source=wind`). ODbL. © OpenStreetMap contributors.
- EMODnet Human Activities, CC BY 4.0 (Dutch telecom removed from some layers). Records:
  - https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/39ebe289-410b-4a5d-88a4-51bfcde538de
  - https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/41b339f8-b29c-4550-b787-3d68f08fdbcc
  - https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/aca3dd01-77ac-47fe-8291-6ca916daaa6d
- GEM oil & gas pipelines (GOIT/GGIT), CC BY 4.0: https://github.com/GlobalEnergyMonitor/GOIT-GGIT-pipeline-routes
- NOAA Marine Cadastre submarine cables (US waters): https://www.fisheries.noaa.gov/inport/item/66190

## Bathymetry (used in: globe terrain)

- GEBCO 2024 (public domain-like, attribution required) web map / tiles: https://www.gebco.net/data-products/gebco-web-services/web-map-service
  Cache under the 16 GB LRU. No Cesium ion / Bing / Google persistence.
- EMODnet Bathymetry WMS: https://ows.emodnet-bathymetry.eu/wms (CC BY 4.0)

## Marine Charts (used in: hazards)

- NOAA Chart Display WMS: https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer
- OpenSeaMap seamarks: https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png (ODbL, © OpenStreetMap contributors)

## Buoys (used in: buoys layer)

- NOAA NDBC active stations XML: https://www.ndbc.noaa.gov/activestations.xml (public domain)
- NOAA DART tsunami buoys: https://www.ndbc.noaa.gov/dart.dhtml (public domain)

## Ocean Observatories (used in: observatories layer)

- Ocean Networks Canada (NEPTUNE, VENUS): https://www.oceannetworks.ca (CC BY 4.0)
- OOI Regional Cabled Array: https://ooi.oceanobservatories.org (CC BY 4.0)
- DONET (Japan): https://www.jamstec.go.jp/e/donet/ (CC BY 4.0)
- MARS (Monterey Bay): https://www.mbari.org/mars/ (CC BY 4.0)

## Hydroacoustic Stations (used in: observatories layer)

- CTBTO IMS hydroacoustic stations: https://www.ctbto.org (public domain)

## Historic landmark cables (used in: historic cables layer) (routes are ESTIMATE)

Routes should run from documented landing points and follow the shelf, not a pure great circle.

- Dover–Calais: 28 Aug 1850 (failed within a day); lasting 1851.
- 1858 transatlantic (weeks); 1866 first lasting Atlantic cable.
- TAT-1: 25 Sep 1956, Oban–Clarenville, 36 voice channels.
- TAT-8: 14 Dec 1988, first transatlantic fibre, 280 Mbit/s, ~40,000 channels.
- History narrative: https://atlantic-cable.com (ask before copying scans or long verbatim text).
- Library of Congress 1858 chart, public domain: https://www.loc.gov/item/99466769
- Mediterranean telegraph 1850–1950 dataset: https://doi.org/10.12795/11441/166658

## Cut / repair context (used in: scenarios) (for scenarios; do not invent attribution of blame)

- Repair fleet size cited via SubTel / Verge 2024 (~77 cable ships, ~22 repair) — treat as **ESTIMATE** and cite.
- 2008 Mediterranean cuts (SEA-ME-WE-4, FLAG, ~10 days).
- Tonga volcanic eruption: 15 Jan–22 Feb 2022.
- Red Sea, 24 Feb 2024 (AAE-1, Seacom/TGN, EIG; *Rubymar* anchor reports).
- Baltic, 17–18 Nov 2024 (C-Lion1, BCS East; **no conclusive public proof** the cuts were deliberate).

## Marine Hazards (used in: hazards layer)

- NGA Maritime Safety Information broadcast warnings: https://msi.nga.mil/api/publications/broadcast-warn (public domain)
- NOAA AWOIS / ENC wrecks and obstructions: https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer (public domain)
- NSIDC Sea Ice Index: https://nsidc.org/data/seaice_index (public domain)
- NOAA/NASA GIBS AMSRU2 Sea Ice Concentration: https://earthdata.nasa.gov/eosdis/sensor-views/gibs (public domain)
- OpenStreetMap military danger areas and hazards: ODbL (© OpenStreetMap contributors)
- NOAA NHC tropical cyclone tracks: https://www.nhc.noaa.gov/CurrentStorms.json (public domain)

## Not used

TeleGeography maps, databases, KMLs or tile APIs. Any other subscriber cable atlas.

## Wreck positions (used in: wrecks layer)

Wreck coordinates from English Wikipedia articles (CC BY-SA 4.0):
- Ship wrecks: various articles
- Submarine wrecks:
  - USS Thresher: https://en.wikipedia.org/wiki/USS_Thresher_(SSN-593)
  - USS Scorpion: https://en.wikipedia.org/wiki/USS_Scorpion_(SSN-589)
  - K-141 Kursk: https://en.wikipedia.org/wiki/Russian_submarine_Kursk
  - K-278 Komsomolets: https://en.wikipedia.org/wiki/Russian_submarine_Komsomolets
  - K-129: https://en.wikipedia.org/wiki/Soviet_submarine_K-129
  - ARA San Juan: https://en.wikipedia.org/wiki/ARA_San_Juan_(S-42)
  - KRI Nanggala: https://en.wikipedia.org/wiki/Indonesian_submarine_Nanggala
  - INS Dakar: https://en.wikipedia.org/wiki/INS_Dakar
  - Minerve: https://en.wikipedia.org/wiki/French_submarine_Minerve
  - HMS Affray: https://en.wikipedia.org/wiki/HMS_Affray_(P421)
  - Titan submersible: https://en.wikipedia.org/wiki/2023_Titan_submersible_explosion
