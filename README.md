# vault-pipe

Borderlands 2 save editor made mobile friendly. Use with https://garlicsaves.com/ for a fully mobile modding experience. This is a combination of ProtoGibbed and BagPipe. I asked XCier (protobuffer) about doing this long ago and he said go for it, that the code was already set up for it to be implemented in the future.

Opens profile.bin and character saves from Borderlands 2, the Pre-Sequel and Tiny Tina. Nothing is uploaded.

## Android
Get the APK from [Releases](../../releases).

## Build from source
```
npm ci
npm run dev        # run in a browser
npx vite build     # production build
```
To sign your own Android release, put `vaultpipe.keystore` in `android/app/` and set `VAULTPIPE_STORE_PASSWORD` and `VAULTPIPE_KEY_PASSWORD`.

## Credits
Based on the work of Gibbed (Gibbed.Borderlands2), the BagPipe profile editor and XCier.
