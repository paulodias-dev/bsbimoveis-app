const { withProjectBuildGradle } = require('@expo/config-plugins');

const DIMEZIS_MAVEN_CENTRAL_BLOCK = `mavenCentral {
      content {
        excludeGroup 'com.github.Dimezis'
      }
    }`;

module.exports = function withJitpackRepository(config) {
  return withProjectBuildGradle(config, ({ modResults, ...rest }) => {
    if (modResults.language !== 'groovy') {
      return { modResults, ...rest };
    }

    if (!modResults.contents.includes("excludeGroup 'com.github.Dimezis'")) {
      modResults.contents = modResults.contents.replace(
        /mavenCentral\(\)/g,
        DIMEZIS_MAVEN_CENTRAL_BLOCK,
      );
    }

    return { modResults, ...rest };
  });
};
