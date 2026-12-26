/* 首义行 · 常规 App 界面层
 * 三个一级页面共享同一份校区数据与路线引擎：首页（原规划/导航）、探索（地点目录）、我的（偏好与入口）。
 * 这里只处理页面切换和列表展示，不复制路线、定位、提醒或更新逻辑。
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'shouyi.app.tab.v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const TABS = ['home', 'explore', 'me'];
  const GLYPHS = {
    teaching: ['building', '教'], library: ['book', '图'], dining: ['bowl', '食'], dorm: ['bed', '舍'],
    service: ['service', '服'], venue: ['star', '馆'], gate: ['door', '门']
  };

  document.addEventListener('DOMContentLoaded', function initAppUi() {
    const app = $('#app');
    const planView = $('#planView');
    const cta = $('#sidebarCta');
    const foot = $('.sidebar-foot');
    const exploreView = $('#exploreView');
    const meView = $('#meView');
    const dock = $('#appDock');
    const list = $('#exploreList');
    const chips = $('#exploreChips');
    const search = $('#exploreSearch');
    const toast = $('#appToast');
    if (!app || !exploreView || !meView || !dock) return;

    const api = window.ShouyiApp;
    const data = document.body.dataset.campus === 'jiayu' ? window.CampusDataJiayu : window.CampusData;
    let activeTab = 'home';
    let activeCategory = 'all';
    let query = '';
    let toastTimer = 0;

    function esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function icon(name, className) {
      return '<svg class="icon' + (className ? ' ' + className : '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
    }

    function showToast(message) {
      if (!toast) return;
      window.clearTimeout(toastTimer);
      toast.textContent = message;
      toast.classList.add('is-on');
      toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), 2600);
    }

    function saveTab(tab) {
      try { window.sessionStorage.setItem(STORAGE_KEY, tab); } catch (caught) { /* 存储不可用时仅本次切换 */ }
    }

    function setTab(tab, options) {
      if (!TABS.includes(tab)) tab = 'home';
      if (options && options.initial) activeTab = tab;
      if (app.classList.contains('is-navigating') && !options) return;
      activeTab = tab;
      app.dataset.appTab = tab;
      document.body.dataset.appTab = tab;
      $$('[data-app-tab]', dock).forEach(button => {
        const selected = button.dataset.appTab === tab;
        button.classList.toggle('is-active', selected);
        if (selected) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      });
      const home = tab === 'home';
      if (!app.classList.contains('is-navigating')) {
        planView.hidden = !home;
        if (cta) cta.hidden = !home;
        if (foot) foot.hidden = !home;
      }
      exploreView.hidden = tab !== 'explore';
      meView.hidden = tab !== 'me';
      if (!options || options.initial !== true) {
        saveTab(tab);
        app.scrollTop = 0;
        window.scrollTo(0, 0);
      }
      if (tab === 'explore') renderExplore();
      if (tab === 'me') syncMePage();
      if (home) {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
        });
      }
      if (options && typeof options.focus === 'function') options.focus();
    }

    function categoryInfo(id) {
      return (data.categories || []).find(item => item.id === id) || { id, label: id };
    }

    function placeMatches(place) {
      if (activeCategory !== 'all' && place.category !== activeCategory) return false;
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      const haystack = [place.title, place.fullName, place.description, place.fact, place.buildingId,
        categoryInfo(place.category).label, place.group].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(needle);
    }

    function buildChips() {
      const categories = (data.categories || []).slice();
      if (!categories.some(cat => cat.id === 'all')) categories.unshift({ id: 'all', label: '全部' });
      chips.innerHTML = categories.map(cat => {
        const glyph = GLYPHS[cat.id];
        return '<button class="explore-chip' + (cat.id === activeCategory ? ' is-active' : '') + '" type="button" role="button" aria-pressed="' + (cat.id === activeCategory) + '" data-explore-category="' + esc(cat.id) + '">'
          + (glyph ? icon(glyph[0]) : '')
          + '<span>' + esc(cat.label) + '</span></button>';
      }).join('');
    }

    function renderExplore() {
      if (!data) return;
      buildChips();
      const total = data.places.length;
      const matches = data.places.filter(placeMatches);
      if (activeCategory === 'all' && !query.trim()) {
        list.innerHTML = matches.map(cardMarkup).join('');
        $('#exploreCount').textContent = total + ' 个地点 · 四季都在这里';
      } else {
        const bits = [];
        if (activeCategory !== 'all') bits.push(categoryInfo(activeCategory).label);
        if (query.trim()) bits.push('“' + query.trim() + '”');
        list.innerHTML = matches.map(cardMarkup).join('');
        $('#exploreCount').textContent = '找到 ' + matches.length + ' 个地点' + (bits.length ? ' · ' + bits.join(' / ') : '');
      }
      $('#exploreEmpty').hidden = matches.length > 0;
      list.hidden = matches.length === 0;
      if (search) {
        if (search.value !== query) search.value = query;
        $('#exploreClear').hidden = !query;
      }
    }

    function cardMarkup(place) {
      const glyph = GLYPHS[place.category] || ['pin', '点'];
      const label = categoryInfo(place.category).label || '地点';
      const detail = place.description || place.fact || place.fullName || '';
      const extra = place.fullName && place.fullName !== place.title && place.fullName !== detail ? place.fullName : '';
      return '<button class="explore-card explore-card--' + esc(place.category) + '" type="button" data-explore-place="' + esc(place.id) + '" aria-label="设为终点：' + esc(place.title) + '">'
        + '<span class="explore-card__glyph">' + icon(glyph[0]) + '</span>'
        + '<span class="explore-card__body">'
        + '<span class="explore-card__eyebrow">' + esc(label) + (extra ? '<i></i>' + esc(extra) : '') + '</span>'
        + '<strong>' + esc(place.title) + '</strong>'
        + (detail ? '<small>' + esc(detail) + '</small>' : '')
        + '</span>'
        + '<span class="explore-card__go">' + icon('right') + '</span>'
        + '</button>';
    }

    function syncMePage() {
      const version = $('#meVersion');
      const meta = document.querySelector('meta[name="app-version"]');
      if (version && meta) version.textContent = 'v' + meta.getAttribute('content');
      $$('[data-me-campus]').forEach(link => {
        if (link.dataset.meCampus === document.body.dataset.campus) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      syncVoice();
    }

    function syncVoice() {
      if (!api || typeof api.getReminderState !== 'function') return;
      const desc = api.getReminderState();
      const btn = $('#meVoiceBtn');
      const use = $('#meVoiceIcon');
      if (!btn) return;
      btn.disabled = Boolean(desc.disabled);
      const on = !desc.muted && !desc.disabled;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
      $('#meVoiceTitle').textContent = desc.label;
      $('#meVoiceNote').textContent = desc.note;
      if (use) use.setAttribute('href', '#i-' + (desc.icon || 'voice'));
    }

    $$('[data-app-tab]', dock).forEach(button => {
      button.addEventListener('click', () => setTab(button.dataset.appTab));
    });

    chips.addEventListener('click', event => {
      const button = event.target.closest('[data-explore-category]');
      if (!button) return;
      activeCategory = button.dataset.exploreCategory;
      renderExplore();
    });
    search.addEventListener('input', () => { query = search.value; renderExplore(); });
    $('#exploreClear').addEventListener('click', () => { query = ''; search.focus(); renderExplore(); });
    $('#exploreReset').addEventListener('click', () => {
      activeCategory = 'all'; query = ''; renderExplore(); search.focus();
    });
    list.addEventListener('click', event => {
      const card = event.target.closest('[data-explore-place]');
      if (!card) return;
      const place = (data.places || []).find(item => item.id === card.dataset.explorePlace);
      if (!place || !api || typeof api.setDestination !== 'function') return;
      setTab('home');
      window.requestAnimationFrame(() => {
        const result = api.setDestination(place.id);
        if (!result || !result.ok) { showToast('暂时无法规划到这个地方'); return; }
        showToast('已把「' + place.title + '」设为终点');
        if (activeTab !== 'home') return;
      });
    });

    const brand = $('.brand');
    if (brand) brand.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (activeTab === 'home') return;
      event.preventDefault();
      setTab('home');
    });

    $('#meLocateBtn').addEventListener('click', () => {
      setTab('home');
      window.setTimeout(() => {
        const locate = $('#locateBtn');
        if (locate) locate.click();
      }, 30);
    });
    $('#meIndoorBtn').addEventListener('click', () => {
      if (window.IndoorNav && typeof window.IndoorNav.open === 'function') window.IndoorNav.open(document.body.dataset.campus);
      else showToast('室内导览暂时不可用');
    });
    $('#meFollowBtn').addEventListener('click', () => {
      setTab('home');
      window.setTimeout(() => {
        const start = $('#startNavBtn');
        if (!start) return;
        start.scrollIntoView({ behavior: 'smooth', block: 'center' });
        try { start.focus({ preventScroll: true }); } catch (caught) { start.focus(); }
        showToast('选好路线后，点「开始步行导航」即可实时跟随');
      }, 80);
    });
    $('#meVoiceBtn').addEventListener('click', () => {
      if (!api || typeof api.toggleReminders !== 'function') return;
      const desc = api.toggleReminders();
      syncVoice();
      showToast(desc.muted ? '提醒已静音，仍可查看屏幕指引' : '已开启' + desc.label + '提醒');
    });
    $('#meAboutBtn').addEventListener('click', () => {
      const about = $('#aboutBtn');
      if (about) about.click();
    });

    // 进入或退出导航时 app.js 只切换 .is-navigating；这里同步底栏和 body 的留白。
    const navigationObserver = new MutationObserver(() => {
      const navigating = app.classList.contains('is-navigating');
      document.body.classList.toggle('is-app-navigating', navigating);
      dock.setAttribute('aria-hidden', String(navigating));
      if (navigating) {
        exploreView.hidden = true;
        meView.hidden = true;
      } else if (activeTab !== 'home') {
        setTab(activeTab, { initial: true });
      }
    });
    navigationObserver.observe(app, { attributes: true, attributeFilter: ['class'] });

    let initial = 'home';
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (TABS.includes(saved)) initial = saved;
    } catch (caught) { /* 默认首页 */ }
    setTab(initial, { initial: true });
  });
})();
