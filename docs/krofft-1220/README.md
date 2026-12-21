# YATA 0.8.25 · Sid and Marty Krofft

Open [Library](https://doctorew.com/tv/#library) and choose **Play Krofft lineup**. The preset takes turns across shows, plays episodes in order within each show and honors the viewer’s commercial settings. Each of its 120 episodes plays once per cycle. The custom lineup changes the active selection and retains any saved episode queue.

## Programming

The [episode crosswalk](krofft.jsonl) pairs 70 Archive files and 23 [Krofft channel](https://www.youtube.com/channel/UCdqi7WMKsN-Mj3s7J0JXSVQ) videos with their guide entries. The 16 additional copies are alternate sources. The existing 43 Land of the Lost entries keep their identifiers and numbering. The Sleestak God and Dopey were matched by title. The Bugaloos follows [TVmaze](https://www.tvmaze.com/shows/7094/the-bugaloos/episodes) where the upload order differs. A Sigmund upload labeled as another copy of episode two was excluded.

| Series | Episodes added |
| --- | ---: |
| [H.R. Pufnstuf](https://www.tvmaze.com/shows/4046/hr-pufnstuf/episodes) | 17 |
| [Lidsville](https://www.thetvdb.com/series/lidsville/allseasons/official) | 17 |
| [The Lost Saucer](https://www.tvmaze.com/shows/7087/the-lost-saucer/episodes) | 16 |
| The Bugaloos | 10 |
| [Sigmund and the Sea Monsters](https://www.tvmaze.com/shows/7305/sigmund-and-the-sea-monsters/episodes) | 10 |
| Wonderbug | 3 |
| Dr. Shrinker, Magic Mongo, Bigfoot and Wildboy, The Brady Bunch Variety Hour | 1 each |

The first nine shows are on Saturday Morning. The Brady Bunch Variety Hour is on 70s Prime Time. Apple TV’s Krofft picker plays 113 Archive episodes. Its Library offers a link and QR code for the seven YouTube-only entries. The native TV preset excludes commercial breaks.

## Source verification

The [prior link batch](../youtube-tv-1220/README.md) had 564 links. We tested 463 previously unconfirmed videos and repeated four earlier failures using YATA’s [YouTube player](../../src/players.mjs) in signed-out Chrome. The [results](playback.jsonl) record the player state, time, errors and duration. A pass required a playing event, at least 3.5 seconds of progress, no player error and duration within eight seconds of the listing. All 23 Krofft videos passed the same check. Audio and video frames decoded near the beginning, middle and end of each of the 70 Archive files. These are sample checks. Availability can vary by device, account, location and time.

- 145 Mighty Morphin Power Rangers and 63 Jem links joined playback. Channel 00 accepts these entries directly from Library.
- 58 Starsky & Hutch videos rejected embedding. The 102 Love Boat videos and 99 Who’s the Boss? videos failed in this browser. The other 97 Who’s the Boss? entries retained their sign-in label. These 356 links remain manual.
- The Archive URLs for One Jem Too Many, Roxy Rumbles and Mighty Morphin Power Rangers Live returned HTTP 403. Their listings remain available for future source updates.

## Release checks

The [publication receipt](publication-receipt.json) records the release on December 21 UTC. Both [registry](https://doctorew.com/tv/data/published-catalog-v3-manifest.json) and [compatibility](https://doctorew.com/tv/data/published-catalog-v2-manifest.json) snapshots matched their reviewed SHA-256 values after publication. Each contained 367 collections, 14,820 items and 15,602 sources. Neither diff removed an item or source.

All 330 JavaScript tests, syntax checks and the Swift catalog tests passed. The five deployed modules matched the build and the TV page HTML stayed unchanged. In Chrome, Day of the Dumpster played inside YATA. Next started a vintage commercial break and the player automatically continued to Food Fight. The Krofft button started Cha-Ka. Two separate seeks into the last seconds of the first episode returned a YouTube player error. A full episode was not watched end to end.

Private Fold build 36 installed over build 35 and launched. [Android public distribution remains paused](../releases/ANDROID-SECURITY-HOLD.md). [Apple build 7](../../mobile/APPLE-TESTFLIGHT.md) was uploaded for internal testing. Playback on physical phones remains unverified. The ignored local evidence directory is `mobile/artifacts/YATA-Krofft-1220/` in the original checkout.
