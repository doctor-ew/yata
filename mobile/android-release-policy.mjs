import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
export function releaseIdentity() {
  const {version} = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const gradle = readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
  const applicationId = gradle.match(/^\s*applicationId "([^"]+)"\s*$/m)?.[1];
  const versionCode = gradle.match(/^\s*versionCode (\d+)\s*$/m)?.[1];
  const versionName = gradle.match(/^\s*versionName "([^"]+)"\s*$/m)?.[1];
  if (!applicationId || !versionCode || versionName !== version)
    throw new Error('Inconsistent Android release identity');
  return {applicationId, versionCode, version};
}

export function validateBadging(badging, identity) {
  const actual = badging.match(/^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'/m);
  if (!actual || actual[1] !== identity.applicationId || actual[2] !== identity.versionCode || actual[3] !== identity.version)
    throw new Error('Unexpected APK package or version');
  if (!/^application-label:'YATA'\s*$/m.test(badging))
    throw new Error('Unexpected APK application label');
  if (/^application-debuggable\b/m.test(badging))
    throw new Error('Debuggable APK is not a release candidate');
}

export function validateSigner(output, expected) {
  const fingerprint = expected?.replaceAll(':', '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(fingerprint ?? ''))
    throw new Error('Owner-controlled release signing certificate SHA-256 is required');
  const signers = [...output.matchAll(/^Signer #(\d+) certificate SHA-256 digest: ([a-f0-9]{64})\s*$/gim)];
  if (signers.length !== 1 || signers[0][1] !== '1' || signers[0][2].toLowerCase() !== fingerprint)
    throw new Error('APK must have exactly the pinned release certificate');
  if (/^Signer #\d+ certificate DN:.*CN\s*=\s*Android Debug\b/im.test(output))
    throw new Error('Android debug certificate is prohibited');
  if (!/^Verified using v[23](?:\.1)? scheme.*: true\s*$/m.test(output))
    throw new Error('APK requires a verified v2 or newer signature');
}

export async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function main() {
  const [mode, apk] = process.argv.slice(2);
  if (!['candidate', 'signed'].includes(mode) || !apk || process.argv.length !== 4)
    throw new Error('Usage: node android-release-policy.mjs <candidate|signed> <apk>');
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) throw new Error('Set ANDROID_HOME to the Android SDK');
  const tools = path.join(sdk, 'build-tools', '36.0.0');
  const run = (tool, args) => execFileSync(path.join(tools, tool), args, {encoding:'utf8'});
  const identity = releaseIdentity();
  validateBadging(run('aapt',['dump','badging',apk]), identity);
  if (mode === 'signed') {
    validateSigner(run('apksigner',['verify','--verbose','--print-certs',apk]), process.env.YATA_RELEASE_CERT_SHA256);
  } else {
    // The Gradle release build has no signingConfig. Never accept a signed
    // artifact into this review-only lane, and never call this a signature check.
    if (!apk.endsWith('-android-unsigned.apk')) throw new Error('Expected unsigned candidate filename');
    try {
      run('apksigner',['verify',apk]);
      throw new Error('Candidate is unexpectedly signed');
    } catch (error) {
      // Only the explicit missing-signature diagnostic represents an unsigned APK.
      if (error.status !== 1 || !/Missing META-INF\/MANIFEST\.MF|No signatures/i.test(String(error.stderr)))
        throw error;
    }
  }
  const digest = await sha256(apk);
  await writeFile(apk + '.sha256', digest + '  ' + path.basename(apk) + '\n', {flag:'w'});
  console.log(JSON.stringify({mode, ...identity, sha256:digest, commit:process.env.GITHUB_SHA ?? null}));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
