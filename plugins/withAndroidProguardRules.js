const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod } = require('@expo/config-plugins');

const WORK_MANAGER_RULES = `
# WorkManager/Room instantiate these classes through reflection in R8 full mode.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
`;

module.exports = function withAndroidProguardRules(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const proguardPath = path.join(
        config.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro',
      );
      const contents = await fs.readFile(proguardPath, 'utf8');

      if (!contents.includes('extends androidx.room.RoomDatabase { <init>(); }')) {
        await fs.writeFile(proguardPath, `${contents.trimEnd()}\n${WORK_MANAGER_RULES}`, 'utf8');
      }

      return config;
    },
  ]);
};
