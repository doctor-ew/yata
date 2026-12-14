# G.I. Joe playback and plot search

The shared catalog contains 95 repaired original-era G.I. Joe episodes. Each retains its episode ID, uses the reviewed TVmaze title/numbering, and selects an official Hasbro YouTube upload before the unavailable Archive source. Other shows and channel assignments are preserved. Nine additional collection, duplicate or unchecked entries are outside this repair.

## Source decisions

`source-health.json` records per-item Archive metadata and per-URL byte-range results. All three source items (`gi-joe-1`, `gi-joe-2`, `gi-joe-3`) report `is_dark`; all 95 URLs returned 403. All 95 replacement uploads identify Hasbro channel `UC-r13SLLdZtZNmuC2bMnlmw`, allow embedding and list US availability in `youtube-verification.json`. Title and duration checks are enforced by `prepare-gi-joe.py`.

Metadata is not an audio/language or full-decoding test. The live YATA player started The Viper Is Coming and advanced its clock. A public buddy query returned Cold Slither with attribution; clicking Play this episode started the matching YouTube video. Search alone preserved paused playback. The other 93 episodes have provider-level checks, not full playback certification. Review beginning, middle and end audio before marking an episode's language/audio quality confirmed. A failed request alone is not proof of deletion; this repair also has item-level dark metadata.

For future replacements, preserve the episode ID, match the actual episode title/number/duration, record failure reason and check time, rank verified US free sources first, and distinguish direct embedded playback from account-required provider handoff. Do not substitute a whole show because one episode failed. Retain source attribution; never derive launch URLs from model prose.

## Search evidence

TVmaze provides identities but no summaries for this series. `episode-evidence.json` contains a reviewed 95-episode crosswalk and Wikipedia summaries pinned to revision 1381928546, with episode anchors and CC BY-SA 4.0 attribution. Text is normalized; reference markers and trailing production notes are removed. These are whole-episode plots, not transcripts, exact quotes or timed scenes.

The corpus keeps 4,191 prior records and adds 95 (4,286 total). Twenty-six prior Dukes records are rebound to already-published YouTube replacements. One Dukes record without a verified direct source is retained in `withheld-evidence.json`, excluded from playable search. No previously covered series is removed.

Titan Text Embeddings V2 uses 512 dimensions. Exact-text caches are reused only after checking model/dimensions and validating the vector. The existing staged-ingestion protocol activates a revision only after all chunk receipts match. The catalog revision and source IDs are validated again before ingestion. Both Titan hybrid retrieval and the buddy's Jev path require live query validation. Search suggestions never start playback automatically.

Live validation exposed title-word crowding: the original shortlist omitted Cold Slither for a rock-band query. Ranking now uses inverse-frequency plot terms, recognizes subtitle-free series names and dotted initialisms, removes series/request boilerplate from vector queries, and requires plot-word corroboration for explicit-series and near-tie matches. New cache namespaces prevent reuse of old abstentions. The ranked provider shortlist is capped at 40 even for named series to stay within the public buddy timeout; explicit-series searches exclude other shows from vector results. Regression tests cover Cold Slither, the Viper, Excalibur and a fabricated story.

## Delivery and verification

The worktree starts from the deployed feedback-web branch `140353d`. The narrow shared-backend overlay changes only `dist/src/episodeRetrieval.js`; the Lambda's environment, role, runtime, handler, timeout and memory are unchanged. CloudFormation updates the two retrieval Lambda functions without resource replacement. The existing daily allowance remains 2,000,000 microUSD. Web publication updates only two citation modules, release notes and attribution, guarded by preimage ETags.

Catalog, backend, web, embedding reuse, ingestion and query receipts reside in this directory. `web-verification.json` compares public bytes with published hashes. Local checks: 317 Node tests, 55 Python tests, syntax checks. One broad Gargoyles fixture conservatively abstained in Jev (support 0.84, below the unchanged 0.85 threshold) despite the correct episode ranking first; hybrid retrieval still returned The Mirror. Raw results are preserved rather than counted as a successful Jev match. The scripts are release-specific and consume reviewed `/tmp` inputs; they are not unattended catalog publishers. Do not rerun a publication without a fresh live snapshot and reviewed revisions.

Remote Pensieve publication is blocked by personal sign-in; see `PENSIEVE-HANDOFF.md`. A local handoff is not a remote receipt.
