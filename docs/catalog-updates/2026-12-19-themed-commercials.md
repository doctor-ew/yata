# Themed vintage commercial breaks — December 19, 2026

## Scope

33 individual 1970s/1980s clips from Internet Archive, including Big Red and Carefree gum, Pontiac, Chevrolet, Ford, Kodak, Pepsi, Polaroid, AT&T, Budweiser, Miller Lite, Stroh's and Coors. 14 general, 9 automotive, 10 beer. The existing 14 children's ads and channel idents remain. The entire MP4 of each selected clip was retrieved temporarily, probed and decoded successfully using FFmpeg; all use H.264/AAC and have distinct SHA-256 values. Exact source/item URLs, durations and archive-provided licensing declarations are in `data/themed-ad-evidence.json` and `src/themed-ad-overlay.mjs`. No media files rehosted or included in the repo. Archival availability is not a statement that copyright has expired; source pages retain attribution and rights notices.

## Rotation

- Saturday Morning and Nickelodeon: existing children's clips and network bumpers.
- Action Adventure and 70s Prime Time: general, auto and historical beer clips.
- Sci-Fi: general and automotive only.
- Comedy and game shows: general.
- Drama: general and archival beer.
- Late Night Toons: general, archival beer and existing Adult Swim bumps.
- Mixed, show-only and custom-show stations: select ads after each program from its own audience pool. Explicit episode-only queues continue as before.

The overlay is attached only to viewer catalog copies after their existing integrity verification. It is deliberately absent from the v2 and v3 shared master and owner publisher, because older clients would treat all custom bumper collections as valid across mixed channels. A cached older scheduler fails closed and cannot activate the overlay. Existing source records and manifest heads remain unchanged. Older app binaries continue the prior commercial behavior; update the client for themed ads.

## Validation

All 314 automated tests pass; syntax checks pass. Simulation against the full production catalog: all 10 rows and mixed station had zero child/adult category misroutes; mixed and custom station selection, manual streams, both ordered and random modes, and commercials-off are covered. Media decoding was verified on the executor, not physical devices. Provider access can change.

## Release

This branch is stacked on catalog PR #65, which preserves the existing content release. The currently deployed web includes newer application features than GitHub main; preserve them when applying the minimal web patch. Do not deploy a full static bundle from the old main branch. Native builds, RAG/Pensieve handoff and physical device testing remain separate.

Web publication completed: the exact newer deployed app/domain sources were patched in place, preserving saved lineups and prior release notes. Five conditional S3 writes succeeded; all five public CDN files matched the reviewed bytes. Invalidation I2L96H9OFDEVQM4J57HGSJXA1N requested. Live browser confirmed 360 viewer collections and 14,423 items including all three commercial pools; automotive collection lists the nine source links. No shared manifest changes.
