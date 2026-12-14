# Laff-A-Lympics and Zen PiP — 2026-12-14

## Scope

Prioritize full Laff-A-Lympics episodes and embedded YouTube PiP in Zen on macOS. Night Court is deferred by user direction. Episode plot embeddings are a separate outstanding step, not part of this catalog publication.

## Source checks

- The [Archive collection](https://archive.org/details/scoobys-laff-a-lympics-18-new-york-turkey) contains 24 MP4 episode files. All returned HTTP 206, video/mp4, and MP4 headers; see laff-source-checks.json.
- All 24 first-megabyte codec probes found H.264 Main video and stereo AAC-LC audio. Probes are in laff-codecs.json. Runtime is approximately 23–24 minutes per episode.
- Chromium loaded decoded video data for all 24. Episodes 1 and 20 timed out initially and succeeded on retry; episode 20 returned duration 1446.187 and 640×480 video on retry. Episodes 2–8 passed in the first browser batch; episodes 9–24 and the episode 1 retry are recorded in browser-batch-2.json.
- Titles and season/episode numbers were manually cross-checked against [TVmaze show 8715](https://api.tvmaze.com/shows/8715/episodes): 16 in season 1, eight in season 2. Source filename typos Transylvanis and Wshington are retained in provenance; display titles use TVmaze. See episode-crosswalk.json.
- These checks establish availability, containers, codecs and initial decoding. They do not establish uninterrupted playback, English dialogue throughout, or audio quality throughout all 24 episodes. No media is rehosted and no rights claim is inferred from uploader metadata.

## Zen PiP reproduction

Opened live YATA in Zen on macOS, selected The Dukes of Hazzard S1E1, One Armed Bandits (YouTube video 8S23j_wMSM4). Right-clicking the embedded video exposed the browser menu item Watch in Picture-in-Picture. Selecting it opened a window titled Picture-in-Picture with advancing English captions, 0:28 / 49:08, Pause, seek, mute and return-to-tab controls.

This confirms the browser menu route works despite the user's missing overlay button. It does not establish why Zen hid the overlay. No browser preferences or YATA player code were changed. Instructions agree with [Zen's PiP documentation](https://docs.zen-browser.app/user-manual/pip).

## Catalog review

catalog-review.json adds only laff-a-lympics with 24 episodes and 24 sources on cartoons (Saturday Morning). No existing shows, episodes, sources or channel assignments are changed or removed. Publication uses the publisher's reviewed revision and concurrency guards.

## Remote memory

Pensieve list_pools returned SIGN_IN_REQUIRED on 2026-12-14. A local handoff is not a remote receipt; remote publication remains blocked pending authentication.

## Published result

The canonical catalog revision is ff7188207d64a640d3f138a4658a2d71135a842931b6afc2fd4bbbb2120d8886; compatibility revision 3a775a4a52b1af987adacd172eead0fb407f149c1483c22edacaba6cba2b798f. The publisher reported no pending compatibility or cache work. See catalog-publication.json.

Live YATA's refreshed library displayed Laff-A-Lympics (1977), 24 of 24 available items, and season 1/2 filters. Selecting the first episode through the live episode dialog started playback: currentTime 1.013891, duration 1431.125, paused false, 640×480 decoded video, no media error. This is a start check, not a complete viewing audit.

Twelve release-note and catalog-publisher tests passed, zero failures. git diff --check passed. Release-note publication used the existing object's ETag and verified its old bytes against the branch base; see web-release-receipt.json. No native package rebuild was performed.
