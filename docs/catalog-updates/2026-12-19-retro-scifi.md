# Retro science-fiction content wave

Date: 2026-12-19 (US Eastern). Scope: existing Sci-Fi and Midnight Matinee; no new channel, player/provider, application version or native capability.

## Inventory

| Title | In-station full videos | External Tubi entries |
| --- | ---: | ---: |
| Thunderbirds (1965) | 31 | 1 (Security Hazard, full episode) |
| Captain Scarlet and the Mysterons (1967) | 1 | 1 (series browse) |
| Terrahawks (1983) | 39 | 0 |
| Fireball XL5 (1962) | 1 | 1 (series browse) |
| Space Precinct (1994) | 24 | 0 |
| Battle Beyond the Stars (1980) | 1 | 0 |
| Dark Star (1974) | 1 | 0 |
| The Adventures of Buckaroo Banzai Across the 8th Dimension (1984) | 0 | 1 |

Five new series plus three films in the existing movie collection; 102 source entries in total (98 YouTube, 4 external Tubi). In-station films are limited to the explicitly selected Midnight Matinee stream. Tubi entries open the provider and do not enter continuous rotation. Buckaroo Banzai's Tubi page published an offer end of 2027-01-01T07:59:00Z; this is time-limited and must be rechecked.

The reviewed authoritative v3 snapshot was `ff7188207d64a640d3f138a4658a2d71135a842931b6afc2fd4bbbb2120d8886`; compatible v2 snapshot was `3a775a4a52b1af987adacd172eead0fb407f149c1483c22edacaba6cba2b798f`. Both contained 352 shows and collections, 14,288 entries and 14,843 sources. The additive reviewed candidates contain 357 shows and collections, 14,390 entries and 14,945 sources. Every prior show's episode records are preserved exactly; no existing shows, episodes or source URLs are removed. The registry, channel assignments and legacy compatibility projection are retained.

Already present and unchanged: V, Buck Rogers, Battlestar Galactica, Space: 1999, UFO, Logan's Run (TV), Space Academy (4 entries), Jason of Star Command (28), The Starlost (16), Star Blazers, Robotech, Battle of the Planets, Ulysses 31. The Star Wars and Star Trek entries already present are preserved.

## Provenance and limits

The reviewed source records are in [retro-scifi-wave-selections.json](../../data/retro-scifi-wave-selections.json). Sources include the [official Gerry Anderson Terrahawks episode guide](https://gerryanderson.com/pages/terrahawks-episode-guide), [official Space Precinct episode index](https://gerryanderson.com/blogs/shows/space-precinct), [Shout! Studios Thunderbirds playlist](https://www.youtube.com/playlist?list=PLBrrfZs-ew7NPrjnTZ_j-kNFTSaRzLt-Q), and the exact official Shout! Studios videos for Captain Scarlet, Fireball XL5, Battle Beyond the Stars and Dark Star. Original-era artwork and metadata references are in library-art.json, with TVmaze IDs and image-source attribution.

Every included YouTube video returned a public player response with OK status, playableInEmbed true, official channel identity and a full-program runtime. The 21-minute Security Hazard upload was excluded; its full-length provider page on Tubi was checked instead. Thunderbirds and Terrahawks season-zero numbers follow the reviewed playlist/guide order rather than invented broadcast season numbers. Tubi pages returned HTTP 200 and matching original-program metadata; external availability can change. Media remains on original provider hosts. These checks do not establish full decoding, spoken language or worldwide playback.

Held for later verification; not added as playable:
- Quark: official Classic TV Rewind uploads identified, but YouTube rate-limited the player checks; oEmbed alone is not sufficient. Retain original-source candidates for a later check.
- Ark II and Star Fleet/X-Bomber: no confirmed authorized playable source in supported providers.
- The Last Starfighter: paid rental/store sources, no verified free compatible source. The Black Hole and Flight of the Navigator: Disney+ sources, not a currently supported YATA provider.
- Silent Running and Explorers: no confirmed playable supported source during this pass; YouTube verification was limited by the traffic block and the Explorers Tubi listing was unavailable.
- Spaceballs: Tubi listing currently reports content unavailable.
- Space Academy: existing partial entries preserved; no additional confirmed authorized episodes.

## Validation and delivery

`scripts/retro-scifi-wave.mjs` applies the reviewed selection to a fresh authoritative registry snapshot, refuses ambiguous show identity, skips duplicate exact URLs and normalized titles/episode numbers, and produces canonical and compatibility candidates without publishing. Unit tests verify repeat application leaves the catalog unchanged and that external links stay out of station rotation. The current live canonical and compatible snapshots were hash-checked before editing; both candidate diffs preserve all existing episode objects and sources. Artwork schema validates; the five new original-show metadata records and image files are independent of the immutable TV data.

311 automated client tests passed; syntax checks passed, including the new script and release-notes module. The canonical channel offer has 345 show choices (25,053 UTF-8 bytes in its JSON array). No new retrieval index entries, new APK, iOS build, tvOS build or physical-device playback are claimed. Compatible apps refresh the catalog; older clients remain on the projected v2 feed.

Canonical candidate: `05e2656b4a8fcb372f9005d4693e41a21f07d62a5e2c49a0d017ade14ff34405`.
Compatible candidate: `75b3d21638adc15e31fdfb98db20d2e22fa387521f385b4d2d98c7a03581dc17`.

Publication: both reviewed immutable snapshots and all five images were uploaded with conditional create-only writes and matched their public readback byte-for-byte. Artwork feed and both manifest heads were updated conditionally against their reviewed ETags. CloudFront invalidation `I6P6H0JIPLTIC6RHTIUE4PWLWP` was requested. Public v3 and v2 heads and artwork feed match the reviewed files. The pre-v2 head was left untouched. Both published revisions have the exact candidate counts above. Existing web release-note file was newer than the repository's main branch; no full static deployment or replacement of that newer application was attempted.
