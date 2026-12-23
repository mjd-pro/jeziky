#!/usr/bin/env bash
# Builds the lightweight Android APK (android-lite/) without Gradle or Google's Maven:
# only needs a JDK and the Debian/Ubuntu packages
#   sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
# Output: release/Jeziky-<version>.apk
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./package.json').version")
SDK_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
[ -f "$SDK_JAR" ] || SDK_JAR=$(ls /usr/lib/android-sdk/platforms/*/android.jar | tail -1)
DX=$(command -v dalvik-exchange || command -v dx)
# Jeziky signs with its own key (never changes after the first release; never committed).
KS=android-lite/jeziky.keystore
KS_PASS=${JEZIKY_KS_PASS:?set JEZIKY_KS_PASS to the Jeziky keystore password}
OUT=build/apk

npx vite build >/dev/null
rm -rf "$OUT" && mkdir -p "$OUT"/{gen,classes,assets,res} release
cp -r dist "$OUT/assets/public"
cp -r android-lite/res/. "$OUT/res/"
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$OUT/res/mipmap-$d"
  cp android/app/src/main/res/mipmap-$d/ic_launcher.png android/app/src/main/res/mipmap-$d/ic_launcher_round.png "$OUT/res/mipmap-$d/"
done

aapt package -f -m -J "$OUT/gen" -M android-lite/AndroidManifest.xml -S "$OUT/res" -I "$SDK_JAR"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$SDK_JAR" -d "$OUT/classes" \
  $(find android-lite/src "$OUT/gen" -name '*.java')
"$DX" --dex --min-sdk-version=24 --output="$OUT/classes.dex" "$OUT/classes"
aapt package -f -M android-lite/AndroidManifest.xml -S "$OUT/res" -A "$OUT/assets" -I "$SDK_JAR" -F "$OUT/unsigned.apk"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias jeziky \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Jeziky, O=Lutrik, C=SI" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass "pass:$KS_PASS" --ks-key-alias jeziky --out "release/Jeziky-$VERSION.apk" "$OUT/aligned.apk"
apksigner verify "release/Jeziky-$VERSION.apk"
echo "APK: release/Jeziky-$VERSION.apk ($(du -h "release/Jeziky-$VERSION.apk" | cut -f1))"
