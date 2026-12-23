import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// B-003: the Android WebView reports prefers-color-scheme from the activity theme (isLightTheme),
// so the "System" theme only follows the phone when the Android theme itself is day/night.
const read = (f: string) => readFileSync(f, 'utf8');

describe('Android theme follows the phone (B-003)', () => {
  it('lite APK has a light theme and a dark one under values-night', () => {
    expect(read('android-lite/res/values/styles.xml')).toMatch(/name="AppTheme" parent="@android:style\/Theme\.Material\.Light/);
    const night = 'android-lite/res/values-night/styles.xml';
    expect(existsSync(night)).toBe(true);
    const s = read(night);
    expect(s).toMatch(/name="AppTheme" parent="@android:style\/Theme\.Material\.NoActionBar"/);
    expect(s).toMatch(/windowLightStatusBar">false/);
  });

  it('Capacitor app runs on a DayNight theme after the splash', () => {
    expect(read('android/app/src/main/res/values/styles.xml')).toMatch(
      /name="AppTheme\.NoActionBar" parent="Theme\.AppCompat\.DayNight/,
    );
  });
});
