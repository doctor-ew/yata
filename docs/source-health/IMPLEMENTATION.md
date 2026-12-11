# Source availability and playback recovery

Status: implemented locally; not deployed. Branch: `fix/archive-source-health`.

## Behavior

Before Archive playback, check the collection metadata with an eight-second deadline. Cache collection results for 15 minutes; coalesce simultaneous checks. Only explicit `is_dark: true` marks a whole collection unavailable. Empty metadata, HTTP errors, CORS errors and timeouts remain unknown and do not prevent a playback attempt. Metadata with files does not prove an individual video plays.

Media failures and a 20-second initial metadata timeout suppress only the failed URL for one minute. Try a different source for the same episode before moving forward in the existing playback queue. Skip all entries in a known unavailable collection at once. Allow at most three automatic fallback attempts before showing Retry/choose another episode. Successful playback resets the budget. Autoplay restrictions require a click, not an episode skip. A generation check prevents late metadata responses from replacing a newer tuning choice.

Check the active Archive collection again every 15 minutes while the page is visible. This is browser-session monitoring, not an installed server scheduler or a sweep of the entire catalog. Retry clears the selected source's cached evidence. Known failures are labeled when the episode list is opened. Listings and the authoritative shared catalog are preserved; fallback moves playback off the shared clock rather than changing the shared schedule.

## Read-only audit

`npm run check:source-health -- --show dukes` reads and integrity-validates the published shared catalog, deduplicates Archive collection IDs, and checks them sequentially. Omit the show option to audit all shows. JSON output includes snapshot revision, time, reference counts and item status. The command never publishes a catalog or changes episode records.

Live audit on 2026-12-11: snapshot `e6fcea9b8cae48d80eb226b34651cd79a0b4f96ccc15cbf73a659f77bf978023`; the `the-dukes-of-hazzard-1x-04-repo-men` collection is unavailable (146 references). The separate `the-dukes-of-hazzard-s-01-e-05-high-octane` item lists files (one reference); full playback was not tested.

## Validation

All 318 tests passed, repository syntax checks passed, and the static build completed (531 files).

Unit tests cover collection-wide removal, expiration/recovery, transient failures, request deduplication, host constraints, per-URL cooldown, alternative-source priority, skipping 146 failed entries, finite queues, autoplay denial and initial-load timeout/disposal.

A separate Playwright browser with synthetic metadata and aborted media requests observed automatic fallback and a terminal PLAYBACK NEEDS ATTENTION state when both fixture sources failed. This verifies recovery controls, not actual streaming or Apple native playback. Earlier owner-mode exploratory checks did not load the intended fixtures and are not fixture acceptance evidence.

Source: `src/source-health.mjs`, `src/players.mjs`, `src/app.mjs`, `scripts/check-source-health.mjs`. No shared catalog publication, web deployment or device installation was performed.
