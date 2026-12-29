const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
function releaseIssues(env, platform = 'all') {
  const issues = [];
  const targets = ['android', 'ios'].filter((t) => platform === 'all' || t === platform);
  if (!targets.length) issues.push('Plataforma desconhecida');
  const get = (k) => (env['EXPO_PUBLIC_' + k] || '').trim();
  const invalid = (k) => issues.push('Confira EXPO_PUBLIC_' + k);
  for (const k of ['API_BASE_URL', 'FRONTEND_URL', 'PRIVACY_URL', 'ACCOUNT_DELETION_URL']) {
    try {
      const url = new URL(get(k));
      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        url.hash ||
        url.search ||
        !url.hostname.includes('.') ||
        /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.(test|example|invalid|local)$/i.test(
          url.hostname,
        )
      )
        invalid(k);
    } catch {
      invalid(k);
    }
  }
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(get('EAS_PROJECT_ID')))
    invalid('EAS_PROJECT_ID');
  const mode = (get('GOOGLE_AUTH_MODE') || 'native').toLowerCase();
  if (!['disabled', 'native', 'authsession'].includes(mode)) invalid('GOOGLE_AUTH_MODE');
  if (
    targets.includes('android') &&
    !/^AIza[\w-]{35}$/.test(get('GOOGLE_MAPS_ANDROID_API_KEY'))
  )
    invalid('GOOGLE_MAPS_ANDROID_API_KEY');
  if (mode !== 'disabled') {
    const clients =
      mode === 'native'
        ? ['WEB', ...(targets.includes('ios') ? ['IOS'] : [])]
        : targets.map((t) => t.toUpperCase());
    for (const client of clients) {
      const key = 'GOOGLE_' + client + '_CLIENT_ID';
      if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(get(key))) invalid(key);
    }
    if (
      mode === 'native' &&
      targets.includes('ios') &&
      get('GOOGLE_IOS_URL_SCHEME') !==
        'com.googleusercontent.apps.' + get('GOOGLE_IOS_CLIENT_ID').split('.')[0]
    )
      invalid('GOOGLE_IOS_URL_SCHEME');
  }
  return issues;
}
function assetIssues() {
  const issues = [];
  for (const file of ['icon', 'adaptive', 'splash']) {
    const name = path.join(__dirname, '..', 'assets', file + '.png');
    const data = existsSync(name) && readFileSync(name);
    if (
      !data ||
      data.length < 26 ||
      data.readUInt32BE(0) !== 0x89504e47 ||
      data.readUInt32BE(16) !== 1024 ||
      data.readUInt32BE(20) !== 1024 ||
      (file === 'icon' && data[25] !== 2)
    )
      issues.push('Revise assets/' + file + '.png');
  }
  return issues;
}
module.exports = { releaseIssues, assetIssues };
if (require.main === module) {
  const issues = [...releaseIssues(process.env, process.argv[2] || 'all'), ...assetIssues()];
  if (issues.length) {
    console.error(issues.join('\n'));
    process.exitCode = 1;
  } else
    console.log(
      'Configuração local e ícones validados. Credenciais externas ainda exigem homologação.',
    );
}
