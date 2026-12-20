# Android security hold — 2026-12-20

Distribution of Android 0.8.23 is suspended after Bitdefender Mobile Security reported “Malicious file detected” on the production APK download. Do not install the flagged APK or bypass device protections. Use the [web app](https://doctorew.com/tv/) in the interim. An installed preview running normally does not establish its safety; scan it using the existing device protections.

## Evidence retained for vendor review

| Artifact | SHA-256 |
| --- | --- |
| 0.8.23 production debug | `3c545a5b01b8d39d99e3dab4b0465b1c5e5bb3229d8bb3f546c7e24bd80aa960` |
| 0.8.23-preview.1 | `498679a10374c03ef516284a59a14d84c69a8230fc24d3b45567964067f4364b` |

The production hash matches the published checksum. Independent static inspection found all nine DEX files identical across preview and production, with the same APK entry names and permission set. Both are debuggable and have distinct signing certificates. The production APK signature v2 and content digest verified; this verifies integrity, not absence of malware. The vendor verdict remains pending. The original artifact must remain unchanged for analysis; it is not a recommended install.

## Fail-closed build lane

The workflow produces an unsigned, non-debuggable candidate from locked dependencies; checks package identity/version and signature absence; records a streamed SHA-256 and source commit; retains review-only artifacts; and has read-only repository permission. It does not sign or publish. Third-party workflow steps and the Gradle distribution are pinned. Debug builds remain local development only. Candidate checks are not a malware scan or release approval.

## Owner-controlled release signing (after security review)

Use a trusted owner-managed Mac and official Android SDK tools. Prefer the existing *release* signing key if one exists; do not generate a new key just to clear a scan. If none exists, create one persistent key locally, store and back it up securely, and record its public SHA-256 certificate fingerprint as the trusted pin. Never share the private keystore or its password in chat, git, logs or artifacts. A new signing certificate does not support an in-place upgrade of existing debug-signed installations; preserve local preferences and plan migration with the owner before uninstalling anything.

For a new owner-controlled key only:

```sh
mkdir -p "$HOME/.yata-signing"
chmod 700 "$HOME/.yata-signing"
keytool -genkeypair -keystore "$HOME/.yata-signing/yata-release.p12" \
  -storetype PKCS12 -alias yata-release -keyalg RSA -keysize 3072 -validity 10000
chmod 600 "$HOME/.yata-signing/yata-release.p12"
keytool -list -v -keystore "$HOME/.yata-signing/yata-release.p12" -alias yata-release
```

Keep the public certificate SHA-256 in a protected owner-approved release configuration. Do not use the certificate extracted from the candidate as the trusted pin.

Once the vendor verdict and source/dependency review permit signing, from `mobile/`:

```sh
version=$(node -p "require('./package.json').version")
unsigned="artifacts/YATA-${version}-android-unsigned.apk"
signed="artifacts/YATA-${version}-android-release.apk"
tools="$ANDROID_HOME/build-tools/36.0.0"
node android-release-policy.mjs candidate "$unsigned"
"$tools/zipalign" -c -P 16 -v 4 "$unsigned"
"$tools/apksigner" sign --ks "$HOME/.yata-signing/yata-release.p12" \
  --ks-key-alias yata-release --out "$signed" "$unsigned"
# Set YATA_RELEASE_CERT_SHA256 to the previously pinned public fingerprint.
node android-release-policy.mjs signed "$signed"
```

Signing prompts for passwords locally. Do not put passwords on the command line. Stop if alignment or verification fails.

## Release approval

Before any replacement is published: resolve the original vendor report; review source and the dependency/build provenance; verify the signed candidate against the independently pinned owner certificate, version, and package ID; obtain clean security review of the exact signed bytes; test on a clean emulator/device with protections enabled; review migration for existing installs; record the final SHA-256 and source commit. Require explicit owner approval and use GitHub Releases to distribute only the reviewed signed artifact and checksum. The old APK remains held; never substitute different bytes under its filename/tag. Automated public distribution is intentionally disabled pending a protected signing/promotion process.
