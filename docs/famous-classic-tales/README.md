# Famous Classic Tales — issue 73

## Review status (December 25, 2026)

The 31-special [discovery pack](../../data/famous-classic-tales-discovery.json) is metadata only. The proposed collection belongs to Saturday Morning (`cartoons`). The stage script requires a hash-verified registry manifest and snapshot, rejects anthology aliases and episode identity conflicts, retains existing records, reports cross-collection title matches, and writes independent canonical and compatibility candidates. It cannot publish.

Sources: [TVDB aired order](https://www.thetvdb.com/series/344390-show/seasons/official/1), [1970 Broadcasting report](https://www.worldradiohistory.com/Archive-BC/BC-1970/1970-11-16-BC.pdf#page=32), [API filmography](https://www.bcdb.com/cartoons/2209-air-programs-international). The final two specials are ordered by reported date rather than TVDB number. Kidnapped has conflicting air dates; leave unset.

## Playback discovery

Prime Video lists the correct 1970 Tales of Washington Irving and 1972 Robinson Crusoe; see provider references in the discovery pack. These are not supported YATA player sources; availability varies and actual playback was not tested. Both listings show TV-14, so do not assign a series-wide rating from them. The broad Archive metadata search returned 19 listings, primarily unrelated titles, other adaptations, or unverified uploads. It included API A Christmas Carol copies without a license field and a composite of the API and Richard Williams adaptations with an uncorroborated public-domain mark. A second episode-by-episode Archive metadata search completed all 31 queries without errors, returning 21 listing hits in aggregate. A 1979 Gulliver's Travels listing carries a public-domain mark without corroborating rights provenance. No full-program authorized supported source was verified. Exclude composite recordings, trailers, and unofficial uploads from rotation. Do not infer rights from the age of the underlying novels.

All 31 candidate episodes have null playback durations and empty sources. They are wishlist entries, not schedulable programs. Existing commercial routing remains untouched; channel-specific ad behavior must be tested with eligible sources before enabling playback. There is no need for an app binary rebuild for the metadata-only update.

## Actual validation

- Retrieved both live public manifest snapshots and verified their SHA-256 digests and counts. v3 base: `aac6187e13eaaf74e47d78ea8b0b030f9dc0857cb0c2525deb2c82e8a268ca27`. v2 base: `48eefc4508f0b90108f8dadadb7ff861054038387cac6f26c7746a96957db5c9`.
- Candidate v3: `b582de7ee7f12292110fe964ecdb2cd96a6219d040c4f31d26c92ca00fe6f50a`. Candidate v2: `4b4fd6669b7b33dae00ee405c2f74115b8ecab8f40b35f5e310eee8803951b04`. Both go from 367 collections / 14,820 items / 15,602 sources to 368 / 14,851 / 15,602. Zero existing items, sources, or collections removed or changed.
- Sole cross-collection normalized episode title match: Frisky Dingo's "Kidnapped!" (distinct series and adaptation; retain both).
- Recovered exact main commit `52d1f82` through the GitHub source archive after the git clone certificate error. All 335 Node tests (including 5 targeted tests), `npm run check`, and explicit stage-script syntax check passed. Client smoke tests and Swift/Apple device tests were not run.
- AWS MCP requires reauthentication; no publisher dry-run against the owner AWS account, S3 writes, CDN invalidation, public release, or remote Pensieve receipt exists yet.

## Owner-side release continuation

Run from an authenticated checkout on the owner Mac. Download the current public v3 manifest and exact revision snapshot; download and hash-check v2 for comparison. Stage into a fresh directory:

```sh
node --test test/famous-classic-tales.test.mjs
npm test
npm run check
node scripts/famous-classic-tales.mjs V3_MANIFEST BASE_SNAPSHOT OUTPUT_DIR
node scripts/publish-catalog.mjs --catalog OUTPUT_DIR/canonical.json --dry-run
```

Inspect the complete diff, reconcile any alias/identity conflicts, and confirm the compatibility base. User authorized end-to-end work; publish only when all relevant checks pass and the reviewed revision is unchanged:

```sh
node scripts/publish-catalog.mjs --catalog OUTPUT_DIR/canonical.json --publish \\
  --expected-revision CURRENT_V3_HASH --reviewed-revision REVIEWED_CANDIDATE_HASH \\
  --compatibility-base-revision CURRENT_V2_HASH
```

Re-read both public heads and verify hashes, counts and title search in Library on web and Apple clients. Do not claim playback until playable sources are checked. Keep issue 73 open for source discovery; document the actual release receipt and update the remote YATA Pensieve pool after publication. Do not manufacture a receipt or store credentials in the repository.