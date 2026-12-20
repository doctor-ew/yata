import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, copyFile} from 'node:fs/promises';
import path from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {releaseIdentity} from './android-release-policy.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--release-candidate'))
  throw new Error('Usage: node android-build.mjs [--release-candidate]');
const release = args[0] === '--release-candidate';
const variant = release ? 'release' : 'debug';
const suffix = release ? 'unsigned' : 'debug';
let javaHome = process.env.JAVA_HOME;
try {
  javaHome = execFileSync('mise',['where','java@temurin-21.0.13+9.0.LTS'],{encoding:'utf8'}).trim();
} catch {
  if (!javaHome) throw Error('Install JDK 21 and set JAVA_HOME.');
}
const sdk = [process.env.ANDROID_HOME,process.env.ANDROID_SDK_ROOT,path.join(homedir(),'Library/Android/sdk')]
  .find(dir => dir && existsSync(path.join(dir,'platforms/android-36')));
if (!sdk) throw Error('Install Android SDK platform 36 and set ANDROID_HOME.');
const env = {...process.env,JAVA_HOME:javaHome,ANDROID_HOME:sdk,ANDROID_SDK_ROOT:sdk};
const run = (cmd,args) => execFileSync(cmd,args,{cwd:root,env,stdio:'inherit'});
const {version} = releaseIdentity();
const artifact = path.join('artifacts',`YATA-${version}-android-${suffix}.apk`);
run(process.execPath,['build.mjs']);
run(path.join(root,'node_modules/.bin/cap'),['sync','android']);
run(path.join(root,'android/gradlew'),['-p',path.join(root,'android'),release?'assembleRelease':'assembleDebug']);
await mkdir(path.join(root,'artifacts'),{recursive:true});
await copyFile(path.join(root,'android/app/build/outputs/apk',variant,release?'app-release-unsigned.apk':'app-debug.apk'),path.join(root,artifact));
console.log('APK: '+artifact);
