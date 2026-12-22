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
