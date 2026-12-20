import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Android preview is isolated from installed app and web deep links',()=>{
  const gradle=read('mobile/android/app/build.gradle'),manifest=read('mobile/android/app/src/main/AndroidManifest.xml');
  assert.match(gradle,/System\.getenv\('YATA_ANDROID_PREVIEW'\) == '1'/);
  assert.match(gradle,/applicationId\(isolatedPreview \? "com\.doctorew\.yata\.preview" : "com\.doctorew\.yata"\)/);
  assert.match(gradle,/yataAppLabel: isolatedPreview \? "YATA Preview" : "YATA"/);
  assert.match(gradle,/yataScheme: isolatedPreview \? "yata-preview" : "yata"/);
  assert.ok(manifest.includes('android:scheme="${yataScheme}"'));
  assert.ok(manifest.includes('${applicationId}.fileprovider'));
});
