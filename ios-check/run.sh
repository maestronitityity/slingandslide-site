#!/bin/bash
# bash ios-check/run.sh <name> <test> <device>: starts the simulated device, serves this folder to it and runs one test
NAME=$1 TEST=$2 DEV=$3; OUT="$PWD/out"; mkdir -p "$OUT"
sudo xcode-select -s "$(ls -d /Applications/Xcode_27.2.app /Applications/Xcode_27.1.app /Applications/Xcode.app 2>/dev/null | head -1)"; xcodebuild -version
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 HOMEBREW_NO_ANALYTICS=1; brew install xcodegen > "$OUT/brew.log" 2>&1 &
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys; r=[x for x in json.load(sys.stdin)['runtimes'] if x['platform']=='iOS' and x['isAvailable']]; r.sort(key=lambda x:[int(v) for v in x['version'].split('.')]); print('\n'.join(x['identifier'] for x in r[::-1]))"); echo "$RT"
xcrun simctl list devicetypes | grep -i "iphone 16 pro\|ipad air" ; UDID=
for r in $RT; do UDID=$(xcrun simctl create check "com.apple.CoreSimulator.SimDeviceType.$DEV" "$r" 2>/dev/null) && { echo "device $UDID on $r"; break; }; done
[ -n "$UDID" ] || { echo "no such device"; xcrun simctl list devices; exit 1; }
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b > "$OUT/boot.log" 2>&1; xcrun simctl spawn "$UDID" defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
python3 ios-check/server.py 8000 > "$OUT/server.log" 2>&1 & 
(sleep 3; xcrun simctl launch "$UDID" com.apple.Preferences; sleep 8; xcrun simctl openurl "$UDID" "http://localhost:8000/ios-check/proto.html?warm") & # Safari takes its time at the first start
wait %1; tail -1 "$OUT/brew.log"; (cd ios-check && xcodegen --quiet)
TEST_RUNNER_OUT="$OUT" xcodebuild test -project ios-check/Check.xcodeproj -scheme Check -destination "id=$UDID" -only-testing:"UITests/Check/$TEST" -derivedDataPath /tmp/dd -parallel-testing-enabled NO > "$OUT/xcodebuild.log" 2>&1; echo "exit $?"
xcrun simctl spawn "$UDID" defaults read com.apple.mobilesafari > "$OUT/safari-defaults.txt" 2>&1
grep -a "^STEP" "$OUT/xcodebuild.log" | sed 's/^STEP //' > "$OUT/steps.txt"; grep -a -v "^STEP" "$OUT/server.log" | cat - "$OUT/steps.txt" | sort -n > "$OUT/story.txt"; grep -a "error:\|failed\|Executed" "$OUT/xcodebuild.log" | head -40; tail -c 1500 "$OUT/xcodebuild.log" > "$OUT/tail.txt"; head -c 200000 "$OUT/story.txt" | cut -c1-600 | head -150
