import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RELEASES} from '../src/release-notes.mjs';
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Android release matches shared version and retains normal app identity',()=>{
  const {version}=JSON.parse(read('mobile/package.json'));
  const lock=JSON.parse(read('mobile/package-lock.json'));
  const gradle=read('mobile/android/app/build.gradle');
  const manifest=read('mobile/android/app/src/main/AndroidManifest.xml');
  assert.equal(version,RELEASES[0].version);
  assert.equal(lock.version,version);
  assert.equal(lock.packages[''].version,version);
  assert.ok(gradle.includes('applicationId "com.doctorew.yata"'));
  assert.ok(gradle.includes('versionName "'+version+'"'));
  assert.ok(gradle.includes('versionCode 36'));
  assert.ok(manifest.includes('android:scheme="yata"'));
  assert.ok(manifest.includes('${applicationId}.fileprovider'));
});

import { validateBadging, validateSigner, releaseIdentity } from '../mobile/android-release-policy.mjs';

const identity = releaseIdentity();
const badging = `package: name='${identity.applicationId}' versionCode='${identity.versionCode}' versionName='${identity.version}' compileSdkVersion='36'
application-label:'YATA'`;
const pin = 'c'.repeat(64);
const signer = `Verified using v2 scheme (APK Signature Scheme v2): true
Signer #1 certificate DN: CN=YATA Release
Signer #1 certificate SHA-256 digest: ${pin}`;

test('release gate accepts expected production identity and non-debug manifest', () => {
  assert.doesNotThrow(() => validateBadging(badging, identity));
  assert.throws(() => validateBadging(badging+'\napplication-debuggable', identity), /Debuggable/);
  assert.throws(() => validateBadging(badging.replace(identity.applicationId, 'com.example.preview'), identity), /package or version/);
  assert.throws(() => validateBadging(badging.replace("versionCode='"+identity.versionCode+"'", "versionCode='1'"), identity), /package or version/);
  assert.throws(() => validateBadging(badging.replace("application-label:'YATA'","application-label:'Preview'"), identity), /label/);
});

test('signed release gate fails closed on missing or changed pin, debug certificate and multiple signers', () => {
  assert.doesNotThrow(() => validateSigner(signer, pin));
  assert.throws(() => validateSigner(signer, undefined), /required/);
  assert.throws(() => validateSigner(signer, 'a'.repeat(64)), /pinned/);
  assert.throws(() => validateSigner(signer.replace('YATA Release','Android Debug'), pin), /debug certificate/);
  assert.throws(() => validateSigner(signer+'\nSigner #2 certificate SHA-256 digest: '+pin,pin), /exactly/);
  assert.throws(() => validateSigner(signer.replace(': true', ': false'),pin), /v2 or newer/);
});

test('candidate CI has no automatic publication authority', () => {
  const workflow = read('.github/workflows/android-release.yml');
  assert.match(workflow, /contents: read/);
  assert.doesNotMatch(workflow, /^\s*contents: write/m);
  assert.doesNotMatch(workflow, /gh release create/);
  assert.match(workflow, /android:candidate/);
  assert.match(workflow, /android-release-policy\.mjs candidate/);
});
