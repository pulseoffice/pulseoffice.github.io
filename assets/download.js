(function () {
  var cards = document.querySelectorAll('[data-asset]');
  if (!cards.length) return;
  var patterns = {
    'macos-arm64': /-macos-arm64\.dmg$/,
    'macos-x64': /-macos-x64\.dmg$/,
    'windows-x64': /-windows-x64-setup\.exe$/,
    'linux-x86_64': /-x86_64\.AppImage$/,
    'linux-aarch64': /-aarch64\.AppImage$/
  };
  function guess() {
    var ua = navigator.userAgent || '';
    var hints = navigator.userAgentData;
    var platform = (hints && hints.platform) || ua;
    var os = /Mac/i.test(platform) && !/iPhone|iPad/i.test(ua) ? 'macos' : /Win/i.test(platform) ? 'windows' : /Linux|X11|CrOS/i.test(platform) && !/Android/i.test(ua) ? 'linux' : null;
    if (!os) return Promise.resolve(null);
    if (os === 'windows') return Promise.resolve('windows-x64');
    var fromUa = /aarch64|arm64|armv8/i.test(ua) ? 'arm' : /x86_64|x64|amd64|Intel/i.test(ua) ? 'x86' : null;
    var high = hints && hints.getHighEntropyValues ? hints.getHighEntropyValues(['architecture', 'bitness']).catch(function () { return {}; }) : Promise.resolve({});
    return high.then(function (v) {
      var arm = v.architecture ? v.architecture === 'arm' : fromUa ? fromUa === 'arm' : null;
      if (os === 'macos') {
        if (arm === null || (!v.architecture && /Intel/i.test(ua))) arm = appleGpu();
        return arm === false ? 'macos-x64' : 'macos-arm64';
      }
      return arm ? 'linux-aarch64' : 'linux-x86_64';
    });
  }
  function appleGpu() {
    try {
      var gl = document.createElement('canvas').getContext('webgl');
      var info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      var name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
      if (/Apple (M\d|GPU)/i.test(name)) return true;
      if (/Intel|AMD|Radeon|NVIDIA/i.test(name)) return false;
    } catch (e) {}
    return null;
  }
  var list = cards[0].parentNode;
  guess().then(function (id) {
    if (!id) return;
    var card = list.querySelector('[data-asset="' + id + '"]');
    if (!card) return;
    card.classList.add('recommended');
    var badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = list.getAttribute('data-recommended-label') || '';
    card.insertBefore(badge, card.firstChild);
    list.insertBefore(card, list.firstChild);
    var primary = document.querySelector('[data-download-primary]');
    if (primary) primary.setAttribute('data-asset-target', id);
    follow();
  });
  function follow() {
    var primary = document.querySelector('[data-download-primary]');
    var id = primary && primary.getAttribute('data-asset-target');
    var card = id && list.querySelector('[data-asset="' + id + '"]');
    if (!card || !card.href || card.href.indexOf('/download/') < 0) return;
    primary.href = card.href;
    primary.setAttribute('download', '');
    var system = card.querySelector('strong');
    var kind = card.querySelector('span:not(.badge):not(.version)');
    if (system) primary.title = system.textContent + (kind ? ' · ' + kind.textContent : '');
  }
  function apply(release) {
    var version = (release.tag_name || '').replace(/^v/, '');
    cards.forEach(function (card) {
      var pattern = patterns[card.getAttribute('data-asset')];
      var asset = (release.assets || []).filter(function (a) { return pattern && pattern.test(a.name); })[0];
      if (!asset) return;
      card.href = asset.browser_download_url;
      card.setAttribute('download', '');
      var label = card.querySelector('.version');
      if (label && version) label.textContent = label.getAttribute('data-label') + ' ' + version;
    });
    follow();
  }
  try {
    var cached = JSON.parse(sessionStorage.getItem('pulse-latest') || 'null');
    if (cached && Date.now() - cached.at < 3600000) { apply(cached.release); return; }
  } catch (e) {}
  fetch('https://api.github.com/repos/pulseoffice/pulseoffice/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (release) {
      var slim = { tag_name: release.tag_name, assets: release.assets.map(function (a) { return { name: a.name, browser_download_url: a.browser_download_url }; }) };
      try { sessionStorage.setItem('pulse-latest', JSON.stringify({ at: Date.now(), release: slim })); } catch (e) {}
      apply(slim);
    })
    .catch(function () {});
})();
