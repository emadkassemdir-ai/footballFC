/* =========================================================
   CodeRunner — exports
   Standalone HTML, Web App ZIP (PWA), and iOS / Android app
   packages (Capacitor source + build instructions).

   Honest note baked into the UI: a signed .ipa can only be
   produced by Xcode + an Apple Developer account, and a signed
   .apk/.aab by the Android SDK — no website can mint them in
   the browser. These exports generate the complete, ready-to-
   build app project instead.
   ========================================================= */

'use strict';

/* ---------- minimal ZIP writer (STORE method) ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function makeZip(entries) {
  const enc = new TextEncoder();
  const chunks = [], central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

  const u16 = (v) => new Uint8Array([v & 255, (v >> 8) & 255]);
  const u32 = (v) => new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]);

  for (const e of entries) {
    const nameB = enc.encode(e.name);
    const data = typeof e.data === 'string' ? enc.encode(e.data) : e.data;
    const crc = crc32(data);
    const local = [
      u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
      u32(crc), u32(data.length), u32(data.length), u16(nameB.length), u16(0),
      nameB, data,
    ];
    const localSize = local.reduce((n, a) => n + a.length, 0);
    central.push({ nameB, crc, size: data.length, offset });
    chunks.push(...local);
    offset += localSize;
  }
  const cdStart = offset;
  for (const c of central) {
    const rec = [
      u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
      u32(c.crc), u32(c.size), u32(c.size), u16(c.nameB.length), u16(0), u16(0),
      u16(0), u16(0), u32(0), u32(c.offset), c.nameB,
    ];
    chunks.push(...rec);
    offset += rec.reduce((n, a) => n + a.length, 0);
  }
  chunks.push(
    u32(0x06054b50), u16(0), u16(0), u16(central.length), u16(central.length),
    u32(offset - cdStart), u32(cdStart), u16(0),
  );
  return new Blob(chunks, { type: 'application/zip' });
}

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

function slugName() {
  return (CR.project.name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
}

/* ---------- export flavors ---------- */
function exportStandaloneHTML() {
  saveEditorToFile();
  const html = buildRunnableHTML(CR.project.files, { noHook: true });
  downloadBlob(new Blob([html], { type: 'text/html' }), slugName() + '.html');
  showMsg('Standalone HTML exported', `
    <b>${slugName()}.html</b> is one self-contained file — your HTML, CSS and JS merged together.<br><br>
    • Double-click it to run anywhere, even offline.<br>
    • To turn it into a <b>public link</b>: upload it to any static host
    (GitHub Pages, Netlify Drop, Cloudflare Pages — all free) and you'll get a URL to share.
    You can also use <b>🔗 Publish</b> for an instant CodeRunner share-link.`);
}

function pwaManifest() {
  return JSON.stringify({
    name: CR.project.name, short_name: CR.project.name.slice(0, 12),
    start_url: './index.html', display: 'standalone',
    background_color: '#0d1117', theme_color: '#0d1117',
    icons: [],
  }, null, 2);
}

function exportWebZip() {
  saveEditorToFile();
  const entries = CR.project.files.map(f => ({ name: f.name, data: f.content }));
  if (!CR.project.files.some(f => f.name === 'index.html'))
    entries.push({ name: 'index.html', data: buildRunnableHTML(CR.project.files, { noHook: true }) });
  entries.push({ name: 'manifest.json', data: pwaManifest() });
  entries.push({ name: 'README.txt', data:
`${CR.project.name} — exported from CodeRunner ⚡

To put this online: upload the folder to GitHub Pages, Netlify, or any static host.
manifest.json makes it installable as an app on phones (PWA).` });
  downloadBlob(makeZip(entries), slugName() + '-web.zip');
}

function capacitorConfig(appId) {
  return JSON.stringify({ appId, appName: CR.project.name, webDir: 'www' }, null, 2);
}
function capacitorPackageJson() {
  return JSON.stringify({
    name: slugName(), version: '1.0.0', private: true,
    scripts: { 'ios': 'npx cap add ios && npx cap sync && npx cap open ios',
               'android': 'npx cap add android && npx cap sync && npx cap open android' },
    dependencies: { '@capacitor/core': '^6.0.0' },
    devDependencies: { '@capacitor/cli': '^6.0.0' },
  }, null, 2);
}

function mobileEntries() {
  saveEditorToFile();
  const appId = 'com.coderunner.' + slugName().replace(/-/g, '');
  const entries = [
    { name: 'capacitor.config.json', data: capacitorConfig(appId) },
    { name: 'package.json', data: capacitorPackageJson() },
  ];
  for (const f of CR.project.files) entries.push({ name: 'www/' + f.name, data: f.content });
  if (!CR.project.files.some(f => f.name === 'index.html'))
    entries.push({ name: 'www/index.html', data: buildRunnableHTML(CR.project.files, { noHook: true }) });
  return entries;
}

function exportIOS() {
  const entries = mobileEntries();
  entries.push({ name: 'BUILD_IPA_INSTRUCTIONS.md', data:
`# Building the .ipa for "${CR.project.name}"

This package is a complete Capacitor iOS app project around your web code.

A signed .ipa can ONLY be produced by Apple's toolchain — Xcode on a Mac plus an
Apple Developer account ($99/yr). That's an Apple rule, not a CodeRunner limit:
iOS apps must be cryptographically signed with YOUR Apple certificate, so no
website can hand you a finished .ipa.

## Steps (about 10 minutes on a Mac)

1. Install Node.js (nodejs.org) and Xcode (App Store)
2. Unzip this package, open a terminal inside it
3. npm install
4. npm run ios        # adds the iOS project and opens Xcode
5. In Xcode: select your Team (Apple Developer account) under Signing
6. Product ▸ Archive → Distribute App → export the .ipa
   (or press ▶ to run it straight on your iPhone)

Done — that .ipa installs on devices / uploads to the App Store.` });
  downloadBlob(makeZip(entries), slugName() + '-ios-app.zip');
  showMsg('iOS app package exported', `
    You got <b>${slugName()}-ios-app.zip</b> — a complete, ready-to-build iOS app project
    (Capacitor) around your code.<br><br>
    <b>Why not a finished .ipa?</b> Apple requires every iOS app to be signed with your
    personal Apple Developer certificate in Xcode — no website can legally or technically
    produce a signed .ipa for you. The included
    <b>BUILD_IPA_INSTRUCTIONS.md</b> walks you through the ~10-minute build.`);
}

function exportAndroid() {
  const entries = mobileEntries();
  entries.push({ name: 'BUILD_APK_AAB_INSTRUCTIONS.md', data:
`# Building the .apk / .aab for "${CR.project.name}"

This package is a complete Capacitor Android app project around your web code.

A signed .apk/.aab must be built with Android's toolchain and signed with YOUR
keystore — that's how Android app identity works, so no website can mint the
final file for you. The build is free and takes ~10 minutes.

## Steps

1. Install Node.js (nodejs.org) and Android Studio (developer.android.com)
2. Unzip this package, open a terminal inside it
3. npm install
4. npm run android    # adds the Android project and opens Android Studio
5. Build ▸ Generate Signed Bundle / APK
   - choose .aab for the Play Store, .apk for direct installs
   - create a keystore when prompted (keep it safe!)

Done — the .apk installs on any Android phone; the .aab uploads to Google Play.` });
  downloadBlob(makeZip(entries), slugName() + '-android-app.zip');
  showMsg('Android app package exported', `
    You got <b>${slugName()}-android-app.zip</b> — a complete, ready-to-build Android app
    project (Capacitor) around your code.<br><br>
    <b>Why not a finished .apk/.aab?</b> Android apps must be signed with your own keystore
    in Android Studio (free). The included <b>BUILD_APK_AAB_INSTRUCTIONS.md</b> is a
    ~10-minute walkthrough to the finished file.`);
}

/* wire the export menu */
for (const item of document.querySelectorAll('#exportMenu .dd-item')) {
  item.onclick = () => {
    closeDropdowns();
    const kind = item.dataset.export;
    if (kind === 'html') exportStandaloneHTML();
    if (kind === 'zip') exportWebZip();
    if (kind === 'ios') exportIOS();
    if (kind === 'android') exportAndroid();
  };
}
