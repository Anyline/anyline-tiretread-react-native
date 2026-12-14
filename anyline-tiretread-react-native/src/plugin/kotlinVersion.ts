const KOTLIN_CHECK_MARKER =
  '// @anyline/tire-tread-react-native-module: Kotlin version';

// The Expo and React Native templates declare the Kotlin Gradle plugin without a version,
// so the compiler comes from React Native's Gradle plugin and android.kotlinVersion alone
// does not change it.
const UNVERSIONED_KOTLIN_GRADLE_PLUGIN =
  /classpath\((['"])org\.jetbrains\.kotlin:kotlin-gradle-plugin\1\)/;

// Expo SDK 53 has no Kotlin 2.2 in its KSP lookup; values from the Expo SDK 54 and 55 tables.
const KSP_FOR_KOTLIN_2_2: Record<string, string> = {
  '2.2.0': '2.2.0-2.0.2',
  '2.2.10': '2.2.10-2.0.2',
  '2.2.20': '2.2.20-2.0.3',
  '2.2.21': '2.2.21-2.0.5',
};

/**
 * Root `build.gradle` changes for the TTR SDK 17, which needs Kotlin 2.2 or later on Android:
 * - When `android.kotlinVersion` is set, the Kotlin Gradle plugin follows it. Without it,
 *   the template's unversioned plugin stays as it is.
 * - The build fails with a clear message when the Kotlin Gradle plugin that is actually
 *   loaded is older than 2.2, whichever way the app sets it.
 * - On Expo SDK 53 it sets `kspVersion` for Kotlin 2.2, unless the app sets it.
 * Leaves a file without the unversioned classpath, or one it already changed, as it is.
 */
export function withKotlinVersionFromProperty(
  contents: string,
  expoSdkMajor?: number
): string {
  if (
    contents.includes(KOTLIN_CHECK_MARKER) ||
    !UNVERSIONED_KOTLIN_GRADLE_PLUGIN.test(contents) ||
    !/buildscript\s*\{/.test(contents)
  ) {
    return contents;
  }

  const kspLines =
    expoSdkMajor === 53
      ? [
          `  def anylineKspVersions = [${Object.entries(KSP_FOR_KOTLIN_2_2)
            .map(([kotlin, ksp]) => `'${kotlin}': '${ksp}'`)
            .join(', ')}]`,
          "  if (anylineKotlinVersion && !project.hasProperty('kspVersion') && anylineKspVersions[anylineKotlinVersion]) {",
          '    ext.kspVersion = anylineKspVersions[anylineKotlinVersion]',
          '  }',
        ]
      : [];

  const declaration = [
    `  ${KOTLIN_CHECK_MARKER}`,
    "  def anylineKotlinVersion = findProperty('android.kotlinVersion')",
    ...kspLines,
  ].join('\n');

  const check = [
    '',
    `${KOTLIN_CHECK_MARKER} check`,
    'def anylineLoadedKotlinVersion = null',
    'try {',
    '  anylineLoadedKotlinVersion = org.jetbrains.kotlin.gradle.plugin.KotlinPluginWrapperKt.getKotlinPluginVersion(logger)',
    '} catch (Throwable ignored) {',
    '  // Unknown Kotlin Gradle plugin API: leave the check to the Kotlin compiler',
    '}',
    String.raw`def anylineKotlinMatch = (anylineLoadedKotlinVersion ?: '') =~ /^(\d+)\.(\d+)/`,
    'if (anylineKotlinMatch.find()) {',
    '  def anylineKotlinMajor = anylineKotlinMatch.group(1) as int',
    '  def anylineKotlinMinor = anylineKotlinMatch.group(2) as int',
    '  if (anylineKotlinMajor < 2 || (anylineKotlinMajor == 2 && anylineKotlinMinor < 2)) {',
    '    throw new GradleException("@anyline/tire-tread-react-native-module needs Kotlin 2.2 or later on Android; " +',
    '      "this build uses Kotlin ${anylineLoadedKotlinVersion}. Set android.kotlinVersion with expo-build-properties, for example \\"2.2.20\\".")',
    '  }',
    '}',
    '',
  ].join('\n');

  return (
    contents
      .replace(/buildscript\s*\{/, (match) => `${match}\n${declaration}\n`)
      .replace(
        UNVERSIONED_KOTLIN_GRADLE_PLUGIN,
        'classpath(anylineKotlinVersion ? "org.jetbrains.kotlin:kotlin-gradle-plugin:${anylineKotlinVersion}" : "org.jetbrains.kotlin:kotlin-gradle-plugin")'
      )
      .trimEnd() +
    '\n' +
    check
  );
}

export function expoSdkMajorVersion(
  sdkVersion: string | undefined,
  projectRoot: string
): number | undefined {
  let version = sdkVersion;
  if (!version) {
    try {
      version = require(
        require.resolve('expo/package.json', { paths: [projectRoot] })
      ).version;
    } catch {
      return undefined;
    }
  }
  const major = Number.parseInt(String(version).split('.')[0] ?? '', 10);
  return Number.isNaN(major) ? undefined : major;
}
