# Pending remote YATA update

Remote save is blocked: list_pools returned SIGN_IN_REQUIRED, 2026-12-14. This file is a retry handoff, not a remote receipt.

Published all 24 full-length Laff-A-Lympics catalog entries on Saturday Morning: 16 season-one and eight season-two episodes. Archive byte-range and MP4-header checks passed for all 24; first-megabyte probes found H.264 Main and stereo AAC-LC; Chromium decoded initial video for all 24 (two initial timeouts succeeded on retry). Live YATA lists 24 items and first-episode playback advanced. Full-episode audio/language audit is incomplete; source availability can change. Existing shows, episodes and channel assignments were preserved.

User's PiP report: macOS, Zen, embedded YouTube, overlay button missing. In the user's Zen browser, YATA Dukes S1E1 opened successfully in a Picture-in-Picture window through right-click video > Watch in Picture-in-Picture. Advancing English captions and transport controls were observed. No browser settings changed; overlay disappearance root cause remains unproven.

Night Court and Laff plot embeddings remain outstanding after the prioritized catalog and PiP work. Night Court's existing source returned video/mp4 and decoded in Chromium; do not classify it as removed based on the MIME report alone.

Sources: https://doctorew.com/tv/data/published-catalog-v3-manifest.json ; https://archive.org/details/scoobys-laff-a-lympics-18-new-york-turkey ; https://api.tvmaze.com/shows/8715/episodes ; https://docs.zen-browser.app/user-manual/pip ; docs/laff-night-court/VERIFICATION.md and catalog-publication.json on fix/laff-night-court.
