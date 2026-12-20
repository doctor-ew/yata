# Commercial content service (v1)

**Decision:** Publish reviewed commercial inventory and eligibility together at
`/tv/data/commercial-policy-v1.json`. Use the existing S3/CloudFront delivery tier
as read-only content middleware, with an owner-side validated publishing service.
Do not add a network dependency to individual breaks or modify catalog v2/v3.

## Contract and boundaries

- `commercial-policy.mjs`: shared routing contract, version and conservative
  eligibility ceiling. The feed may narrow/change allowed pools within that
  ceiling; a new pool or audience class requires a contract update.
- `themed-ad-overlay.mjs`: bounded/asynchronously validated reader, SHA-256
  content revision (JSON.stringify of rules and pools), source and ID uniqueness,
  cache fallback and viewer-only composition. Revision checks detect corruption,
  not malicious publisher compromise; HTTPS and restricted S3 write access are
  the trust boundary. Unavailable first launch keeps kids routing, skips adult ads.
- `domain.mjs`: local deterministic scheduling and one indexed lookup map per
  themed schedule, with reusable seeded cursors across programs. No per-break
  API callbacks. Guide and playback share the same contract. Mixed and custom
  show channels use the preceding program; explicit episode queues stay as-is.
- Native JS, Android and Apple bridges allow only the exact new public JSON path.
  They still require a fresh binary. Static build includes a bundled snapshot.
- Owner drafts and immutable published program snapshots remain separate.
  Existing old binaries continue to see their compatible program catalog.

## Publication

Review sources, verify duration/codec/seekability/full decode and check duplicates
before editing the feed; retain source evidence in `data/themed-ad-evidence.json`.
Use `node scripts/publish-commercial-policy.mjs REVIEWED_JSON EXPECTED_ETAG` from
a configured owner AWS environment. Supply the current S3 ETag including its
quotes, or `new` for initial creation. The service computes the revision, validates
the complete document, checks account, then writes with If-Match/If-None-Match.
An ETag conflict stops publication: review the current edition before retrying.
One object is atomic; there is no distributed transaction with the catalog.
If invalidation fails after PUT, check the object and invalidate separately.
Ordinary static deploys deliberately skip overwriting the independent feed.
Check public readback and record the S3/invalidation receipt. Rollback publishes
the previous reviewed edition with the current ETag. Clients adopt a changed
revision on catalog refresh (about one minute while visible), or relaunch.

Media remains at original Archive URLs; availability and rights can change.
