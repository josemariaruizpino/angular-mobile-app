#!/bin/sh
# Compila la APK (Android 4.4+) sin Gradle: aapt2 + javac + d8 + apksigner.
# Uso: ./build.sh   ->   build/panel-casa.apk
set -e
cd "$(dirname "$0")"

export JAVA_HOME="${JAVA_HOME:-$HOME/.local/jdk17/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
BT="$ANDROID_HOME/build-tools/34.0.0"
JAR="$ANDROID_HOME/platforms/android-34/android.jar"
PATH="$JAVA_HOME/bin:$PATH"

rm -rf build && mkdir -p build/res build/classes build/dex build/assets

# La web se copia desde ../tablet-panel o, en el repo `tablet`, desde la raíz (..).
WEB="../tablet-panel"; [ -d "$WEB" ] || WEB=".."
for f in index.html style.css app.js config.js; do cp "$WEB/$f" build/assets/; done
cp -R "$WEB/photos" build/assets/photos
rm -f build/assets/photos/.DS_Store

# Icono
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144; do
  d="res-src/mipmap-${pair%%:*}"; mkdir -p "$d"
  [ -f "$d/ic_launcher.png" ] || swift icon.swift "$d/ic_launcher.png" "${pair##*:}"
done
"$BT/aapt2" compile --dir res-src -o build/res.zip

"$BT/aapt2" link -o build/unsigned.apk -I "$JAR" --manifest AndroidManifest.xml \
  --min-sdk-version 19 --target-sdk-version 19 -A build/assets build/res.zip

javac --release 8 -Xlint:-options -cp "$JAR" -d build/classes src/com/josemaria/tablet/*.java
"$BT/d8" --min-api 19 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q -u ../unsigned.apk classes.dex)

# Clave de depuración (solo uso personal)
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
  -alias panel -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Panel de casa" >/dev/null 2>&1

"$BT/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out build/panel-casa.apk build/aligned.apk
"$BT/apksigner" verify --min-sdk-version 19 build/panel-casa.apk && echo "OK"
ls -lh build/panel-casa.apk
