# Harbourlist

[Open the Sydney rental finder](https://vchangv520-lgtm.github.io/sydney-rental-finder/) · [简体中文](https://vchangv520-lgtm.github.io/sydney-rental-finder/?lang=zh) · [Single-occupant options near UNSW up to A$400 with four bills and a year listed](https://vchangv520-lgtm.github.io/sydney-rental-finder/?area=unsw&mode=solo&max=400&extras=1&term=year&bills=core&sort=low)

Harbourlist is an independent, dated rental search for Sydney CBD, UNSW Kensington and surrounding suburbs. It runs entirely in the browser. The first visit opens in English. Choose **中文** for Simplified Chinese.

## Finding a place

- **Weekly rent** offers the advertised rate, a one-person budget and a whole-home split for two to eight people. Prices are in AUD per week. Known separately charged weekly costs can be included. Check the original ad for unlisted expenses and conditional charges.
- The **One person** switch (**Solo** on small screens) uses the full price of a private bedroom or a shared-room amount explicitly quoted for one person. It excludes ambiguous rates, whole homes and offers that require a pair. The split calculator gives estimates only. It applies recorded occupancy limits and explicit per-person rent above the base occupancy when available.
- **Bills** distinguishes four named utilities, some bills, unitemised inclusions, extras and unclear terms. Specify electricity, gas, water, internet or home essentials to require those items together. Administration fees, utility caps, deposits and conditional costs such as parking are shown where identified. Do not assume a missing fee is zero.
- **Lease length** separates explicit annual offers, terms capped below a year, shorter minimums, flexible arrangements and cases that need confirmation. A 12-month ceiling gives no information on renewal. When only the annual filter is active, a separately identified 12-month rate takes priority over the headline rent.
- Filter by suburb, distance, advertised move-in date, bond, property type, bathroom, furnishings, bed type, accessibility, parking and facilities. Click any result for the original Flatmates link and the other room options in that ad.
- The map summarises options by suburb. Pins show the median displayed price or the number of distinct ads. Zoom in to reveal overlapping labels. Distances use suburb centroids and are approximate straight-line distances.
- The heart saves an option on this browser. Compare up to four options. The three-dot menu exports every filtered option to CSV or copies the search link. Saved items and personal notes stay out of exported data and shared links.

## Coverage and provenance

The snapshot is dated **26 December 2026, Sydney time**. It has no scheduled refresh. Availability, fees and eligibility can change. Confirm terms with the advertiser using the original listing before acting. The site has no affiliation with Flatmates.com.au.

The survey covers 63 suburbs. We matched **2,202 distinct listing IDs** to **2,539 room or property options** across 219 search pages. This includes 503 listings observed in the browser and 1,699 from same-day public index results. Each listing has a corresponding detail page checked for a withdrawal notice. A suburb qualifies if its centre is within 4 km or a boundary is within 3 km of either Sydney Town Hall or UNSW Kensington. Some suburbs belong to both areas. This broad definition can include properties farther away within the same suburb.

Open the snapshot date or **Sources & coverage** for the full suburb list, the results-page totals, distinct ads collected and a link to each source. Starting points include [Sydney](https://flatmates.com.au/rooms/sydney-2000), [Haymarket](https://flatmates.com.au/rooms/haymarket-2000), [Kensington](https://flatmates.com.au/rooms/kensington-2033), [Kingsford](https://flatmates.com.au/rooms/kingsford-2032) and [Randwick](https://flatmates.com.au/rooms/randwick-2031).

- Public result cards from the browser and same-day indexed pages were matched against individual ad details. Nearby recommendations beyond each suburb's own results were excluded. Repeated listing IDs were collapsed. A property can still have several independent ads.
- Every option links to its source. Several prices in a single ad remain separately filterable. Prices, stay terms and bills are matched on the same option. Some corrections use explicit room headings or pricing statements from the description. Where a source specifies a price range, a maximum budget must cover the top of that range. Potential contradictions are flagged for review.
- The snapshot contains selected facts and URLs. It omits advertiser names, contact information, street addresses, listing descriptions, photos, account information and raw source pages.
- Matching dates on the index do not imply an instantaneous census. Ordering, withdrawals and access limitations can leave gaps. The coverage table preserves discrepancies. In Chippendale, for example, different passes showed 121 to 128 ads. We matched 126 IDs to the first-page count of 126. Matching totals do not establish that all observations were simultaneous. “Available now” refers to the snapshot date.

## Running locally

The site is served by GitHub Pages from `main` at `/docs`. All scripts, map assets, fonts and the data file are served from relative paths. To preview it, run the following from the repository root and open [the local site](http://127.0.0.1:4380/).

```sh
python3 -m http.server 4380 --bind 127.0.0.1 --directory docs
```

The public dataset is [snapshot.json](docs/data/snapshot.json). The `areas` object records source URLs, page counts, repeats, withdrawals and recovered ads. The signed `offset` is the difference between the selected first-page count and the number of populated slots in the corresponding paginated results before recovering missing IDs. Each `ads` entry has one stable listing ID, the original URL, a suburb, property facts and a `rooms` array. `p` is the advertised weekly price. `basis` is the unit of that price. `term` describes the evidence for a year. `min` and `max` store stated limits, with `w` for weeks and `m` for months. `inc` lists named bills. Source ages `-1` and `0` denote a live result page seen at collection and a same-day indexed page respectively.

Run `node tools/check-data.mjs` with Node 22 or newer to verify the published dataset, filter semantics, original links, area reconciliation, language-independent CSV exports and example counts. The following checks exercise the page in a fresh, isolated test browser. The price tests use real examples from this snapshot to cover lease-specific rates, occupancy limits, extra fees, range ceilings and conflicting terms.

```sh
playwright-cli -s=harbour-test open 'http://127.0.0.1:4380/' --browser chrome
playwright-cli -s=harbour-test run-code --filename tools/browser-check.js
playwright-cli -s=harbour-test run-code --filename tools/layout-check.js
playwright-cli -s=harbour-test run-code --filename tools/price-check.js
playwright-cli -s=harbour-test close
```

[assemble.py](tools/assemble.py) is an offline compiler for the local research notes. Those inputs are excluded from this repository. A checkout contains all assets needed to serve the snapshot and run the public tests. The compiler performs no web requests. Change the snapshot day alongside any future collection.

## Map and design credits

[build_map.py](tools/build_map.py) projects the map to UTM zone 56S. It uses Python with Shapely 2.1 and pyproj. Rebuilding is optional. Place the [Greater Sydney suburb boundaries](https://github.com/thanhan910/AusGeo/blob/main/data/suburbs/suburbs-1GSYD.geojson) at `.work/geo/syd.geojson` and the results of the [main](tools/map/streets.query) and [local](tools/map/locals.query) Overpass queries at `.work/geo/streets.json` and `.work/geo/locals.json`. Run `python3 tools/build_map.py`.

Map geometry uses [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0 and simplified [Australian Bureau of Statistics ASGS](https://www.abs.gov.au/statistics/statistical-geography/australian-statistical-geography-standard-asgs) boundaries via [AusGeo](https://github.com/thanhan910/AusGeo) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [licence notices](docs/assets/licenses) cover AusGeo, Leaflet, Lucide, Fraunces and DM Sans.

The [harbour illustration](docs/assets/harbour.webp) was generated with OpenAI ImageGen using this [art direction](tools/illustration-prompt.txt). It is decorative. Individual photos are available on the original listings.
