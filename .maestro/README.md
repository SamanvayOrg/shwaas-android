# End-to-end tests (Maestro)

Flows drive a release build of the app (`com.pneumoniaapp`) on an Android emulator or device.

```bash
# Build and install a release APK
npx expo prebuild --platform android
(cd android && ./gradlew assembleRelease)
adb install -r android/app/build/outputs/apk/release/app-release.apk

# Run all flows (screenshots and logs go to the output dir)
maestro test --test-output-dir=/tmp/shwaas-e2e .maestro
```

`upgrade/` holds two flows for checking that saved settings survive installing a new build over an old one:

```bash
adb install old.apk
maestro test .maestro/upgrade/settings-set-hindi.yaml
adb install -r new.apk
maestro test --test-output-dir=/tmp/shwaas-e2e .maestro/upgrade/settings-persist-hindi.yaml
```

Flows find elements by their English (or Hindi) text, so changing those strings in `i18n/locales/` means updating the flows. Inputs without visible text use `testID`s (`age-years`, `age-months`, `numeric-input`, `menu`, `menu-language`).
