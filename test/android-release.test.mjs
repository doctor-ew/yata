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
  assert.ok(gradle.includes('versionCode 34'));
  assert.ok(manifest.includes('android:scheme="yata"'));
  assert.ok(manifest.includes('${applicationId}.fileprovider'));
});
