const { spawnSync } = require('node:child_process');

function sdkMajor(version) {
  const match = String(version || '').match(/^[~^= ]*(\d+)\./);
  return match ? Number(match[1]) : null;
}
function diagnose({ declared, installed, adb }) {
  const expected = sdkMajor(declared);
  const actual = sdkMajor(installed);
  const issues = [];
  if (!expected || expected !== actual)
    issues.push('O pacote Expo instalado diverge do package.json. Execute npm ci.');
  if (!adb)
    issues.push('ADB indisponível. Instale Android Platform Tools ou adicione adb ao PATH.');
  return { expected, actual, issues };
}
function main() {
  const declared = require('../package.json').dependencies.expo;
  let installed;
  try {
    installed = require('expo/package.json').version;
  } catch {
    installed = '';
  }
  const adb = spawnSync('adb', ['version'], { encoding: 'utf8' });
  const available = !adb.error && adb.status === 0;
  const result = diagnose({ declared, installed, adb: available });
  console.log('Expo declarado:', declared, '\nExpo instalado:', installed || 'ausente');
  console.log('SDK do projeto:', result.expected || 'indeterminado');
  if (available) {
    const devices = spawnSync('adb', ['devices'], { encoding: 'utf8' });
    console.log(devices.stdout || devices.stderr);
    const pkg = spawnSync('adb', ['shell', 'dumpsys', 'package', 'host.exp.exponent'], {
      encoding: 'utf8',
    });
    const version = pkg.stdout?.match(/versionName=([^\s]+)/)?.[1];
    console.log('Expo Go Android:', version || 'não detectado no dispositivo conectado');
  }
  for (const issue of result.issues) console.log('Atenção:', issue);
  console.log('Expo Go deve usar o mesmo SDK do projeto. Instale a versão em https://expo.dev/go.');
  console.log('Para abrir com Expo Go: npm run start:android:go');
  console.log('Para desenvolvimento nativo: npm run start:android:dev');
  console.log('Se persistir, capture o erro do Metro e adb logcat durante a abertura.');
  if (result.expected !== result.actual || !result.expected) process.exitCode = 1;
}
module.exports = { sdkMajor, diagnose };
if (require.main === module) main();
