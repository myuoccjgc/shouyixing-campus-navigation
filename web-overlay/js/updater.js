/* 首义行 · GitHub Release 更新检查与安卓应用内安装 */
(function () {
  'use strict';

  var OWNER = 'myuoccjgc';
  var REPO = 'shouyixing-campus-navigation';
  var ASSET_NAME = 'shouyixing-android.apk';
  var API_LATEST = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/releases/latest';
  var RELEASES_URL = 'https://github.com/' + OWNER + '/' + REPO + '/releases';
  var CHECK_DELAY_MS = 1100;

  var state = {
    native: false,
    plugin: null,
    currentVersion: '0.0.0',
    release: null,
    checking: false,
    downloading: false,
    manual: false,
    status: 'idle',
    progress: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    dismissedTag: null,
    message: '',
    rateLimited: false,
    retryAt: 0
  };

  function $(id) {
    return document.getElementById(id);
  }

  function readCurrentVersion() {
    var meta = document.querySelector('meta[name="app-version"]');
    return (meta && meta.content ? meta.content : '0.0.0').trim();
  }

  function parseVersion(value) {
    var match = String(value || '').trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
  }

  function isNewer(candidate, current) {
    var a = parseVersion(candidate);
    var b = parseVersion(current);
    if (!a || !b) return false;
    for (var i = 0; i < 3; i += 1) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return false;
  }

  function plainText(value) {
    return String(value || '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`#>]/g, '')
      .trim();
  }

  function releaseBullets(release) {
    var lines = String(release && release.body ? release.body : '')
      .split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return /^[-*]\s+\S/.test(line); })
      .map(function (line) { return plainText(line.replace(/^[-*]\s+/, '')); })
      .filter(Boolean);
    return lines.slice(0, 4);
  }

  function nativePlugin() {
    var cap = window.Capacitor;
    if (!cap) return null;
    try {
      if (cap.Plugins && cap.Plugins.AppUpdater) return cap.Plugins.AppUpdater;
      if (typeof cap.registerPlugin === 'function') return cap.registerPlugin('AppUpdater');
    } catch (error) {
      return null;
    }
    return null;
  }

  function buildUi() {
    if ($('appUpdateDialog')) return;

    var holder = document.createElement('div');
    holder.innerHTML = [
      '<dialog class="upd-dialog" id="appUpdateDialog" aria-labelledby="updTitle" aria-describedby="updLead">',
      '  <div class="upd-card">',
      '    <header class="upd-head">',
      '      <div><span class="section-kicker">APP UPDATE</span><h2 id="updTitle">发现新版本</h2></div>',
      '      <button class="icon-btn upd-close" id="updCloseBtn" type="button" aria-label="关闭更新提示">',
      '        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-close"></use></svg>',
      '      </button>',
      '    </header>',
      '    <div class="upd-versions"><span class="upd-current" id="updCurrent"></span><span class="upd-arrow" aria-hidden="true">→</span><span class="upd-new" id="updNew"></span><span class="upd-stamp">正式发布</span></div>',
      '    <p class="upd-lead" id="updLead"></p>',
      '    <ul class="upd-notes" id="updNotes"></ul>',
      '    <div class="upd-progress" id="updProgress" hidden>',
      '      <div class="upd-progress__track" role="progressbar" aria-label="更新下载进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="updProgressBar"><i></i></div>',
      '      <p id="updProgressText"></p>',
      '    </div>',
      '    <p class="upd-message" id="updMessage" role="status" aria-live="polite"></p>',
      '    <p class="upd-fine" id="updFine"></p>',
      '    <footer class="upd-actions">',
      '      <button class="upd-btn upd-btn--quiet" id="updLaterBtn" type="button">稍后</button>',
      '      <button class="upd-btn upd-btn--primary" id="updInstallBtn" type="button">立即更新</button>',
      '    </footer>',
      '  </div>',
      '</dialog>'
    ].join('');
    document.body.appendChild(holder.firstElementChild);

    var about = document.querySelector('#aboutDialog .about');
    if (about) {
      var panelHolder = document.createElement('div');
      panelHolder.innerHTML = [
        '<section class="upd-panel" aria-label="应用更新">',
        '  <div class="upd-panel__copy">',
        '    <span class="upd-panel__eyebrow">应用更新</span>',
        '    <strong class="upd-panel__version" id="updCurrentLabel"></strong>',
        '    <span class="upd-panel__note" id="updCheckNote" role="status" aria-live="polite"></span>',
        '  </div>',
        '  <button class="upd-panel__btn" id="updCheckBtn" type="button">检查更新</button>',
        '</section>'
      ].join('');
      about.appendChild(panelHolder.firstElementChild);
    }

    var dialog = $('appUpdateDialog');
    $('updCloseBtn').addEventListener('click', closeDialog);
    $('updLaterBtn').addEventListener('click', closeDialog);
    $('updInstallBtn').addEventListener('click', function () {
      if (state.native) startUpdate();
      else openDownloadPage();
    });
    var checkButton = $('updCheckBtn');
    if (checkButton) {
      checkButton.addEventListener('click', function () {
        if (state.rateLimited && state.status === 'error' && state.manual) {
          window.open(RELEASES_URL, '_blank', 'noopener');
          return;
        }
        checkForUpdate(true);
      });
    }
    dialog.addEventListener('cancel', function (event) {
      if (state.downloading) {
        event.preventDefault();
        return;
      }
      if (state.release) state.dismissedTag = state.release.tag;
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeDialog();
    });
  }

  function noteText() {
    if (state.checking) return '正在检查更新…';
    if (state.downloading) return '正在下载安装包…';
    if (state.status === 'permission') return '等待开启「安装未知应用」权限';
    if (state.status === 'installer') return '安装界面已打开，请按系统提示完成安装';
    if (state.status === 'available' && state.release) return '发现新版本 v' + state.release.version;
    if (state.status === 'upToDate') return '已是最新版本 v' + state.currentVersion;
    if (state.status === 'error') {
      return state.manual ? (state.message || '检查更新失败，请稍后重试') : (state.native ? '联网后启动应用会自动检查更新' : '');
    }
    if (state.native) return '启动应用时会自动检查更新';
    return '安卓版从 GitHub Releases 获取更新';
  }

  function renderAbout() {
    var label = $('updCurrentLabel');
    var note = $('updCheckNote');
    var button = $('updCheckBtn');
    if (!label || !note || !button) return;
    label.textContent = '当前版本 v' + state.currentVersion + (state.native ? ' · 安卓版' : ' · 网页版');
    note.textContent = noteText();
    note.classList.toggle('is-error', state.status === 'error' && state.manual);
    button.disabled = state.checking || state.downloading;
    if (state.checking) button.textContent = '检查中…';
    else if (state.status === 'available') button.textContent = '查看更新';
    else if (state.rateLimited && state.status === 'error' && state.manual) button.textContent = '前往发布页';
    else button.textContent = '检查更新';
  }

  function renderDialog() {
    var dialog = $('appUpdateDialog');
    var release = state.release;
    if (!dialog || !release) return;
    $('updCurrent').textContent = '当前 v' + state.currentVersion;
    $('updNew').textContent = 'v' + release.version;
    $('updLead').textContent = '首义行 v' + release.version + ' 已发布，可以更新。';

    var notes = $('updNotes');
    notes.textContent = '';
    var bullets = releaseBullets(release);
    if (!bullets.length) bullets = ['体验与稳定性改进。'];
    bullets.forEach(function (text) {
      var item = document.createElement('li');
      item.textContent = text;
      notes.appendChild(item);
    });

    var downloading = state.downloading;
    var progressWrap = $('updProgress');
    var progressBar = $('updProgressBar');
    var progressText = $('updProgressText');
    progressWrap.hidden = !downloading;
    if (downloading) {
      var pct = Number(state.progress);
      var known = isFinite(pct) && pct >= 0;
      var shown = known ? Math.max(0, Math.min(100, Math.round(pct))) : 0;
      progressBar.setAttribute('aria-valuenow', String(shown));
      progressBar.firstElementChild.style.width = shown + '%';
      progressBar.classList.toggle('is-indeterminate', !known);
      progressText.textContent = known ? '正在下载安装包 ' + shown + '%' : '正在连接更新服务器，请稍候…';
    }

    var message = $('updMessage');
    message.textContent = state.message || '';
    message.classList.toggle('is-error', state.status === 'error');

    var fine = $('updFine');
    fine.textContent = state.native
      ? '安装包将从 GitHub Release 下载并校验 SHA-256，随后由安卓系统询问是否安装。'
      : '将打开新版 APK 下载链接；网页版需要下载后自行安装。';

    var install = $('updInstallBtn');
    var later = $('updLaterBtn');
    install.disabled = downloading;
    later.disabled = downloading;
    later.hidden = downloading;
    if (state.status === 'permission') install.textContent = '继续更新';
    else if (state.status === 'installer') install.textContent = '重新打开安装';
    else if (state.status === 'error') install.textContent = '重试更新';
    else install.textContent = state.native ? '立即更新' : '下载新版 APK';
    dialog.setAttribute('aria-busy', downloading ? 'true' : 'false');
    $('updCloseBtn').disabled = downloading;
  }

  function render() {
    renderAbout();
    renderDialog();
  }

  function openDialog() {
    var dialog = $('appUpdateDialog');
    if (!dialog) return;
    if (state.status === 'error') state.message = '';
    render();
    if (!dialog.open) dialog.showModal();
    if (!state.downloading && state.status === 'available' && $('updInstallBtn')) {
      try { $('updInstallBtn').focus({ preventScroll: true }); } catch (error) { /* older WebView */ }
    }
  }

  function closeDialog() {
    var dialog = $('appUpdateDialog');
    if (!dialog || state.downloading) return;
    if (state.release) state.dismissedTag = state.release.tag;
    if (dialog.open) dialog.close();
  }

  function parseRelease(release) {
    if (!release || release.draft || release.prerelease) return null;
    var match = String(release.tag_name || '').match(/^android-v(\d+\.\d+\.\d+)$/);
    if (!match) return null;
    var assets = Array.isArray(release.assets) ? release.assets : [];
    var asset = assets.find(function (item) { return item && item.name === ASSET_NAME; });
    if (!asset || !asset.browser_download_url) return null;
    return {
      version: match[1],
      tag: release.tag_name,
      title: release.name || ('首义行 v' + match[1]),
      body: release.body || '',
      releaseUrl: release.html_url || RELEASES_URL,
      apkUrl: asset.browser_download_url,
      apkSize: Number(asset.size) || 0,
      checksumAsset: assets.find(function (item) { return item && item.name === ASSET_NAME + '.sha256'; }) || null,
      digest: String(asset.digest || '')
    };
  }

  async function resolveChecksum(release, parsed) {
    var digest = parsed.digest.match(/^sha256:([a-f0-9]{64})$/i);
    if (digest) return digest[1].toLowerCase();
    if (parsed.checksumAsset && parsed.checksumAsset.browser_download_url) {
      var response = await fetch(parsed.checksumAsset.browser_download_url, { cache: 'no-store' });
      if (!response.ok) throw new Error('发布页缺少可用的安装包校验值');
      var match = (await response.text()).match(/\b[a-fA-F0-9]{64}\b/);
      if (match) return match[0].toLowerCase();
    }
    throw new Error('发布页缺少可用的安装包校验值');
  }

  async function fetchLatestRelease() {
    var response = await fetch(API_LATEST, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        var limited = new Error('GitHub 请求过于频繁，请稍后再试');
        limited.rateLimited = true;
        var retryAfter = Number(response.headers.get('retry-after'));
        var resetAt = Number(response.headers.get('x-ratelimit-reset')) * 1000;
        if (isFinite(retryAfter) && retryAfter > 0) limited.retryAt = Date.now() + retryAfter * 1000;
        else if (isFinite(resetAt) && resetAt > Date.now()) limited.retryAt = resetAt;
        else limited.retryAt = Date.now() + 10 * 60 * 1000;
        throw limited;
      }
      throw new Error('无法获取最新版本信息（' + response.status + '）');
    }
    var release = await response.json();
    var parsed = parseRelease(release);
    if (!parsed) throw new Error('最新 Release 中没有可用的安卓安装包');
    parsed.sha256 = await resolveChecksum(release, parsed);
    return parsed;
  }

  async function checkForUpdate(manual) {
    manual = manual === true;
    if (state.checking || state.downloading) return null;
    state.checking = true;
    state.manual = manual;
    if (manual) {
      state.message = '';
      state.status = 'checking';
      renderAbout();
    }
    try {
      var latest = await fetchLatestRelease();
      state.checking = false;
      state.rateLimited = false;
      state.retryAt = 0;
      if (isNewer(latest.version, state.currentVersion)) {
        state.release = latest;
        state.status = 'available';
        state.message = '';
        state.progress = 0;
        if (manual || state.dismissedTag !== latest.tag) openDialog();
        else render();
        return latest;
      }
      state.status = 'upToDate';
      state.message = '已是最新版本 v' + state.currentVersion;
      render();
      return null;
    } catch (error) {
      state.checking = false;
      state.status = 'error';
      state.rateLimited = !!(error && error.rateLimited);
      state.retryAt = state.rateLimited ? (error.retryAt || Date.now() + 10 * 60 * 1000) : 0;
      if (state.rateLimited) {
        var minutes = Math.max(1, Math.ceil((state.retryAt - Date.now()) / 60000));
        state.message = 'GitHub 公共接口暂时限流，约 ' + minutes + ' 分钟后可重试；也可以前往发布页下载最新版 APK';
      } else {
        state.message = (error && error.message) || '检查更新失败，请稍后重试';
      }
      if (manual) render();
      else renderAbout();
      return null;
    }
  }

  function openDownloadPage() {
    if (!state.release) return;
    var opened = window.open(state.release.apkUrl, '_blank', 'noopener');
    state.message = opened ? '已打开新版 APK 下载链接。' : '浏览器阻止了新窗口，请再点一次或前往 Releases 页面。';
    renderDialog();
  }

  async function startUpdate() {
    if (!state.native || !state.plugin || !state.release || state.downloading) return;
    state.downloading = true;
    state.progress = 0;
    state.status = 'downloading';
    state.message = '正在准备更新…';
    render();
    try {
      var result = await state.plugin.downloadAndInstall({
        url: state.release.apkUrl,
        sha256: state.release.sha256,
        size: state.release.apkSize
      });
      state.downloading = false;
      if (result && result.status === 'permission_required') {
        state.status = 'permission';
        state.message = '请允许「首义行」安装未知应用，然后返回此处点击“继续更新”。';
      } else if (result && result.status === 'installer_opened') {
        state.status = 'installer';
        state.progress = 100;
        state.message = '安装包下载完成并通过校验，已打开系统安装界面，请点击“安装”。';
      } else {
        throw new Error('更新服务返回了未知状态');
      }
      render();
    } catch (error) {
      state.downloading = false;
      state.status = 'error';
      state.message = '更新失败：' + ((error && error.message) || '请稍后重试');
      render();
      renderAbout();
    }
  }

  async function initialize() {
    buildUi();
    state.currentVersion = readCurrentVersion();
    var plugin = nativePlugin();
    if (plugin) {
      try {
        var info = await plugin.getVersion();
        if (info && info.versionName) {
          state.plugin = plugin;
          state.native = true;
          state.currentVersion = String(info.versionName);
        }
      } catch (error) {
        state.native = false;
        state.plugin = null;
      }
    }
    if (state.native && state.plugin.addListener) {
      try {
        await state.plugin.addListener('downloadProgress', function (data) {
          if (!state.downloading) return;
          var percent = Number(data && data.percent);
          state.progress = isFinite(percent) ? percent : -1;
          state.downloadedBytes = Number(data && data.received) || 0;
          state.totalBytes = Number(data && data.total) || 0;
          renderDialog();
        });
      } catch (error) {
        /* Progress is a nicety; downloading still works without its event stream. */
      }
    }
    render();
    if (state.native) {
      window.setTimeout(function () { checkForUpdate(false); }, CHECK_DELAY_MS);
    }
  }

  window.ShouyiUpdater = {
    checkForUpdate: checkForUpdate,
    startUpdate: startUpdate,
    getState: function () { return state; },
    compareVersions: isNewer,
    releasesUrl: RELEASES_URL
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
