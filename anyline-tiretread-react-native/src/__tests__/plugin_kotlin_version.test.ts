import {
  expoSdkMajorVersion,
  withKotlinVersionFromProperty,
} from '../plugin/kotlinVersion';

// Root android/build.gradle as `expo prebuild` writes it for Expo SDK 54 and 55.
const EXPO_54_BUILD_GRADLE = `// Top-level build file where you can add configuration options common to all sub-projects/modules.

buildscript {
  repositories {
    google()
    mavenCentral()
  }
  dependencies {
    classpath('com.android.tools.build:gradle')
    classpath('com.facebook.react:react-native-gradle-plugin')
    classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')
  }
}

allprojects {
  repositories {
    google()
    mavenCentral()
    maven { url 'https://www.jitpack.io' }
  }
}

apply plugin: "expo-root-project"
apply plugin: "com.facebook.react.rootproject"
`;

const VERSIONED_CLASSPATH =
  'classpath(anylineKotlinVersion ? "org.jetbrains.kotlin:kotlin-gradle-plugin:${anylineKotlinVersion}" : "org.jetbrains.kotlin:kotlin-gradle-plugin")';

describe('withKotlinVersionFromProperty', () => {
  it('makes the Kotlin Gradle plugin follow android.kotlinVersion when it is set, and stay unversioned otherwise', () => {
    const result = withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 54);

    expect(result).toContain(VERSIONED_CLASSPATH);
    expect(result).not.toContain(
      "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')"
    );
    expect(result).toContain(
      "def anylineKotlinVersion = findProperty('android.kotlinVersion')"
    );
  });

  it('declares the version before the dependencies block that uses it', () => {
    const result = withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 54);

    const declaration = result.indexOf('def anylineKotlinVersion');
    expect(declaration).toBeGreaterThan(result.indexOf('buildscript {'));
    expect(declaration).toBeLessThan(result.indexOf(VERSIONED_CLASSPATH));
  });

  it('checks the Kotlin Gradle plugin that is loaded, not the property, after the buildscript block', () => {
    const result = withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 54);

    const check = result.indexOf(
      'KotlinPluginWrapperKt.getKotlinPluginVersion(logger)'
    );
    expect(check).toBeGreaterThan(
      result.indexOf('apply plugin: "expo-root-project"')
    );
    expect(result).toContain('} catch (Throwable ignored) {');
    expect(result.slice(check)).not.toContain("android.kotlinVersion')");
  });

  it('fails the build below Kotlin 2.2 with a message that names the setting', () => {
    const result = withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 54);

    expect(result).toContain('throw new GradleException(');
    expect(result).toContain('needs Kotlin 2.2 or later on Android');
    expect(result).toContain(
      'this build uses Kotlin ${anylineLoadedKotlinVersion}'
    );
    expect(result).toContain('expo-build-properties');
  });

  it('sets kspVersion only on Expo SDK 53, whose KSP lookup has no Kotlin 2.2', () => {
    expect(withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 53)).toContain(
      "'2.2.21': '2.2.21-2.0.5'"
    );
    expect(withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 53)).toContain(
      'ext.kspVersion = anylineKspVersions[anylineKotlinVersion]'
    );
    expect(
      withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 54)
    ).not.toContain('kspVersion');
    expect(
      withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, undefined)
    ).not.toContain('kspVersion');
  });

  it('changes nothing when run twice', () => {
    const once = withKotlinVersionFromProperty(EXPO_54_BUILD_GRADLE, 53);

    expect(withKotlinVersionFromProperty(once, 53)).toBe(once);
  });

  it('leaves a Kotlin Gradle plugin that already has a version as it is', () => {
    const versioned = EXPO_54_BUILD_GRADLE.replace(
      "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')",
      'classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.21")'
    );

    expect(withKotlinVersionFromProperty(versioned, 54)).toBe(versioned);
  });

  it('also handles the double-quoted classpath of the React Native template', () => {
    const doubleQuoted = EXPO_54_BUILD_GRADLE.replace(
      "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')",
      'classpath("org.jetbrains.kotlin:kotlin-gradle-plugin")'
    );

    expect(withKotlinVersionFromProperty(doubleQuoted, 54)).toContain(
      VERSIONED_CLASSPATH
    );
  });
});

describe('expoSdkMajorVersion', () => {
  it('reads the major version from the config sdkVersion', () => {
    expect(expoSdkMajorVersion('53.0.0', '/nowhere')).toBe(53);
  });

  it('returns undefined without sdkVersion and without an expo package', () => {
    expect(expoSdkMajorVersion(undefined, '/nowhere')).toBeUndefined();
  });
});
