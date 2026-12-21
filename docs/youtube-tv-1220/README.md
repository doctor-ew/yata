# YATA YouTube episode links · 20 December 2026

The approved edition was [published](publication-receipt.json) on 20 December Eastern time. Both [public feeds](live-verification.json) passed the post-publication hash, count and source checks. The shared catalog changed. The catalog update preceded the [client rollout](../../CHANGELOG.md).

| Series | New entries | Alternate sources |
| --- | ---: | ---: |
| [Who’s the Boss?](https://www.youtube.com/show/SC43CEMh0tTGXie-U7fD1hAA) | 196 | 0 |
| [The Love Boat](https://www.youtube.com/show/SCaEbtixGjtT-JpVmx1Q7q_Q) | 101 | 1 |
| [Starsky & Hutch](https://www.youtube.com/show/SCFWTc0SOJBDjo1WfYrG9Ovw) | 56 | 2 |
| [Mighty Morphin Power Rangers](https://www.youtube.com/playlist?list=PLbt09tWqepBShiQ_Kyte8wlqZ5gOexnvj) | 0 | 145 |
| [Jem and the Holograms](https://www.youtube.com/playlist?list=PLS03fq25kjlSutAJSCx0B-4guWvyqjOqj) | 0 | 63 |

[The crosswalk](review.jsonl) records each provider title and URL, duration, [TVmaze](https://www.tvmaze.com/) episode link, YATA ID and access check. TVmaze episode data is [CC BY-SA](https://www.tvmaze.com/api#licensing). Existing numbers take precedence where catalog and broadcast orders differ. For Starsky & Hutch, Death Ride remains S1E2 and Texas Longhorn occupies S1E3. The Fix and A Coffin for Starsky retain their IDs and move from unnumbered items to season one. Three Love Boat listings with ambiguous parts or story titles were held. M.A.S.K. third-party uploads were left out.

YouTube listing and oEmbed checks confirm provider and title. In signed-out Chrome, The Way We Was and The Love Boat S1E10 failed to start. The Starsky pilot, Day of the Dumpster and The Beginning rejected embedding. All 564 sources are link-only. Of these, 97 returned a sign-in requirement. Others may also need sign-in. No full playback or device claim is made.

209 previously verified Archive sources point to items marked unavailable, with one HTTP 403 video sample per affected item. Their URLs are retained as unverified attribution. No other show changes. Existing clients still expose Original links. The new Open in YouTube label requires the updated web or mobile client.

## Catalog verification before the 0.8.24 client update

The [base snapshot](https://doctorew.com/tv/data/catalogs/05e2656b4a8fcb372f9005d4693e41a21f07d62a5e2c49a0d017ade14ff34405.json) and a new output path are the two arguments to [the offline preparation script](../../scripts/prepare-youtube-tv.mjs). It checks both hashes and rejects another base. The local reproduction was byte-identical to the preview. Both current and compatibility publisher previews added 353 episodes and 564 sources with no deletions. The published edition has 357 collections, 14,743 entries and 15,509 sources.

All 326 Node tests passed. The mobile web bundle built with the reviewed snapshot. A Chrome test of that local bundle compared all 564 episode handoff URLs with the crosswalk. External requests were blocked during this UI check. The playback samples above used separate live checks.

The 0.8.23 tvOS catalog tests accepted the downloaded production snapshot. Apple TV still filters playback to verified Archive videos. The Android 0.8.23 build 34 catalog reader was matched against the installed private package and ran against the live feed on the Mac. It accepted all 564 links. Use Original beside YouTube in existing clients. Device playback remains untested.
