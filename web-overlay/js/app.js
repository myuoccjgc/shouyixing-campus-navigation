/*
 * 首义行 · 武昌 / 嘉鱼校区步行导航
 * 交互层：手绘风矢量校园地图、路线规划结果、地点选择与第一人称分段导航。
 * 地图与路线均为前端本地计算，不发送任何位置或网络请求。
 */
(function () {
  'use strict';

  const CAMPUS = new URLSearchParams(window.location.search).get('campus') === 'jiayu' ? 'jiayu' : 'wuchang';
  const D = CAMPUS === 'jiayu' ? window.CampusDataJiayu : window.CampusData;
  const Nav = CAMPUS === 'jiayu' ? window.CampusNavJiayu : window.CampusNav;
  const Geo = window.CampusGeo;
  const Follow = window.CampusFollow;
  const Voice = window.CampusVoice;
  const Compass = window.CampusCompass;
  if (!D || !Nav || !Geo || !Follow || !Voice || !Compass) {
    document.body.insertAdjacentHTML('afterbegin', '<div class="noscript">地图数据未能加载，请刷新页面后重试。</div>');
    return;
  }
  document.body.dataset.campus = CAMPUS;
  const guideReminders = Voice.createReminderController({
    onChange: () => {
      if (state && state.navActive && state.live.tracker) renderNavPanel();
    }
  });
  let guideDirector = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const ICONS = 'http://www.w3.org/2000/svg';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NARROW_QUERY = window.matchMedia('(max-width: 980px)');
  const PLACE = new Map(D.places.map((place) => [place.id, place]));
  const CATEGORY = new Map(D.categories.map((category) => [category.id, category]));
  const BUILDING = new Map(D.map.buildings.map((building) => [building.id, building]));
  const CAMPUS_LABELS = { wuchang: '武昌校区', jiayu: '嘉鱼校区' };
  const CAMPUS_DATA = { wuchang: window.CampusData, jiayu: window.CampusDataJiayu };
  const CURRENT_LOCATION_ID = '__current_location__';
  const AUTO_LOCATE_STORAGE = 'shouyixing.autoLocateAfterCampusSwitch';
  const LOCATION_OUTSIDE_MARGIN = 160;
  const PLACE_BY_BUILDING = new Map();
  const MODE_ICON = { recommended: 'route', shade: 'leaf', shortest: 'clock' };
  const CAT_GLYPH = { teaching: '教', library: '图', dining: '食', dorm: '舍', service: '服', venue: '馆', gate: '门' };
  const STEP_ICON = { depart: 'flag', walk: 'up', arrive: 'pin', finish: 'flag' };

  D.places.forEach((place) => {
    if (place.buildingId) PLACE_BY_BUILDING.set(place.buildingId, place);
  });

  const els = {
    app: $('#app'),
    sidebar: $('#sidebar'),
    brandbar: $('.brandbar'),
    planView: $('#planView'),
    sidebarCta: $('#sidebarCta'),
    fromField: $('#fromField'),
    toField: $('#toField'),
    fromValue: $('#fromValue'),
    toValue: $('#toValue'),
    swapBtn: $('#swapBtn'),
    modeTabs: $('#modeTabs'),
    modeHint: $('#modeHint'),
    resultMount: $('#resultMount'),
    startNavBtn: $('#startNavBtn'),
    startNavSub: $('#startNavSub'),
    navPanel: $('#navPanel'),
    mapWrap: $('#mapWrap'),
    svg: $('#campusMap'),
    zoomInBtn: $('#zoomInBtn'),
    zoomOutBtn: $('#zoomOutBtn'),
    fitBtn: $('#fitBtn'),
    zoomStatus: $('#mapZoomStatus'),
    poiToggle: $('#poiToggle'),
    locateBtn: $('#locateBtn'),
    scaleBar: $('#scaleBar'),
    scaleLabel: $('#scaleLabel'),
    popover: $('#poiPopover'),
    tooltip: $('#mapTooltip'),
    liveRegion: $('#liveRegion'),
    mapCompass: $('.map-compass'),
    headingBtn: $('#headingFollowBtn'),
    headingBtnLabel: $('#headingFollowBtnLabel'),
    pickerDialog: $('#pickerDialog'),
    pickerTitle: $('#pickerTitle'),
    pickerCloseBtn: $('#pickerCloseBtn'),
    pickerSearch: $('#pickerSearch'),
    pickerClearBtn: $('#pickerClearBtn'),
    pickerChips: $('#pickerChips'),
    pickerCount: $('#pickerCount'),
    pickerList: $('#pickerList'),
    aboutDialog: $('#aboutDialog'),
    aboutBtn: $('#aboutBtn'),
    aboutCloseBtn: $('#aboutCloseBtn'),
    locationPanel: $('#locationPanel'),
    followMapUi: $('#followMapUi'),
    followRecenterBtn: $('#followRecenterBtn')
  };

  const state = {
    fromId: PLACE.has('gate') ? 'gate' : D.places[0].id,
    toId: PLACE.has('library') ? 'library' : D.places[Math.min(1, D.places.length - 1)].id,
    modeId: Nav.MODES.recommended ? 'recommended' : Object.keys(Nav.MODES)[0],
    route: null,
    compare: [],
    error: null,
    expanded: false,
    view: D.meta.viewBox ? { ...D.meta.viewBox } : { x: -430, y: -560, w: 940, h: 1128 },
    pane: { w: 1, h: 1 },
    viewMode: 'all',
    navActive: false,
    navIndex: 0,
    popoverId: null,
    popoverAnchor: null,
    popoverOpener: null,
    showPois: true,
    fromMode: 'place',
    locationCollapsed: false,
    locationRequestId: 0,
    location: {
      status: 'idle',
      point: null,
      raw: null,
      accuracy: null,
      timestamp: 0,
      message: '',
      code: '',
      auto: false
    },
    pickerTarget: 'from',
    pickerCategory: 'all',
    pickerQuery: '',
    pickerOpener: null,
    drag: null,
    live: blankLive(),
    rotation: 0,
    orientation: blankOrientation()
  };

  let liveTimer = null;
  let resizeRaf = null;
  let flowRaf = null;
  let flowLast = 0;
  let flowOffset = 0;
  let navRefitTimer = null;
  let tooltipPlaceId = null;
  const mapPointers = new Map();
  let pinchState = null;
  let suppressMapClickUntil = 0;
  let zoomStatusTimer = null;
  let orientationSession = 0;
  let orientationTracker = null;
  let orientationCleanup = null;
  let orientationHealthTimer = null;
  let rotationRaf = null;
  let rotationLastTs = 0;
  const LIVE_VIEW_STATUSES = ['following', 'weak', 'rerouting', 'paused', 'arrived'];
  const LIVE_ACTIVE_STATUSES = ['following', 'weak', 'rerouting'];
  const ORIENTATION_WAIT_MS = 2200;
  const ORIENTATION_HEALTH_MS = 450;
  const ROTATION_SMOOTH_MS = 110;

  /* ------------------------------------------------------------------ */
  /* 小工具                                                              */
  /* ------------------------------------------------------------------ */

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function fmt(value, digits = 2) {
    const factor = 10 ** digits;
    const number = Math.round(Number(value) * factor) / factor;
    return Object.is(number, -0) ? '0' : String(number);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function icon(name, extra = '') {
    return `<svg class="icon" aria-hidden="true"${extra}><use href="#i-${name}"></use></svg>`;
  }

  function setLive(message) {
    window.clearTimeout(liveTimer);
    els.liveRegion.textContent = '';
    liveTimer = window.setTimeout(() => { els.liveRegion.textContent = message; }, 40);
  }

  /* 语音与震动提醒：提醒内容由 CampusVoice 规划，这里只负责时机与界面状态。 */
  function firstGuideStep(route, index = 0) {
    if (!route || !Array.isArray(route.steps)) return null;
    for (let cursor = Math.max(0, index); cursor < route.steps.length; cursor += 1) {
      const step = route.steps[cursor];
      if (!step || ['depart', 'finish'].includes(step.type) || !step.title) continue;
      return step;
    }
    return null;
  }

  function guideToggleMarkup() {
    const view = guideReminders.describe();
    const label = view.muted ? '恢复提醒' : '静音提醒';
    return `<button type="button" class="live-guide${view.muted ? ' is-muted' : ''}${view.available ? '' : ' is-unavailable'}" id="liveGuideToggle" data-live-action="toggle-guide" aria-pressed="${view.disabled ? 'false' : (view.muted ? 'false' : 'true')}" aria-label="${label}" title="${esc(view.note)}"${view.disabled ? ' disabled' : ''}>${icon(view.icon)}<span class="live-guide__text"><strong>${esc(view.label)}</strong><small>${esc(view.note)}</small></span></button>`;
  }

  function announceGuideCues(cues) {
    if (!cues || !cues.length) return;
    // 同一次定位可能同时触发“接近目的地”和“下一路口”；只播最后、最具体的一条，避免互相打断。
    guideReminders.announce(cues[cues.length - 1]);
  }

  function toggleGuideReminders() {
    const available = guideReminders.capabilities();
    if (!available.voice && !available.vibration) return;
    const nowMuted = guideReminders.toggleMuted();
    renderNavPanel();
    if (nowMuted) {
      setLive('语音与震动提醒已静音，本次设置会保存在此设备。');
    } else {
      guideReminders.announce({ kind: 'info', text: '提醒已开启。', pattern: [40] });
      setLive('提醒已开启。');
    }
    const toggle = $('#liveGuideToggle', els.navPanel);
    if (toggle && !toggle.disabled) toggle.focus({ preventScroll: true });
  }

  function formatDistance(meters) {
    if (!Number.isFinite(meters)) return '';
    if (meters >= 1000) return `${fmt(meters / 1000, 2)} km`;
    if (meters < 1) return '不到 1 m';
    return `${Math.max(1, Math.round(meters))} m`;
  }

  function splitMeasure(text) {
    const raw = String(text == null ? '' : text).trim();
    const match = raw.match(/^([\d.]+)\s*(.*)$/);
    return match ? { value: match[1], unit: match[2] } : { value: raw, unit: '' };
  }

  function compactDistance(meters) {
    return meters >= 1000 ? `${fmt(meters / 1000, 2)} km` : `${Math.max(1, Math.round(meters))} m`;
  }

  function blankLive() {
    return {
      status: 'off', point: null, accuracy: null, heading: null, raw: null, tracker: null,
      cameraFollow: true, cameraPausedByUser: false, watchSession: 0, watchId: null, watchKind: '',
      watching: false, errorText: '', code: '', result: null, lastFixAt: 0, reroutes: 0,
      nearNotified: false, startedAt: 0
    };
  }

  function blankOrientation() {
    return {
      enabled: false, status: 'off', gesturePaused: false, heading: null, accuracyDeg: null,
      source: '', error: '', startedAt: 0
    };
  }

  /* ------------------------------------------------------------------ */
  /* 几何与视口                                                          */
  /* ------------------------------------------------------------------ */

  function allBoundsPoints() {
    const points = [];
    D.map.bounds.forEach((poly) => poly.forEach((point) => points.push(point)));
    return points;
  }

  function bboxFromXY(points) {
    const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    points.forEach((point) => {
      const x = Array.isArray(point) ? point[0] : point.x;
      const y = Array.isArray(point) ? point[1] : point.y;
      box.minX = Math.min(box.minX, x);
      box.minY = Math.min(box.minY, y);
      box.maxX = Math.max(box.maxX, x);
      box.maxY = Math.max(box.maxY, y);
    });
    return box;
  }

  const FULL_BOUNDS = bboxFromXY(allBoundsPoints());
  const CAMPUS_BOUNDS = Object.fromEntries(Object.keys(CAMPUS_DATA).map((id) => [
    id,
    bboxFromXY(CAMPUS_DATA[id].map.bounds.flat())
  ]));

  function isUsingMyLocation() {
    return state.fromMode === 'location'
      && (state.location.status === 'located' || state.location.status === 'locating')
      && Boolean(state.location.point);
  }

  function myLocationPlace() {
    if (!isUsingMyLocation()) return null;
    return {
      id: CURRENT_LOCATION_ID,
      title: '我的位置',
      fullName: '当前位置 · 本次定位仅在本机处理',
      pin: [state.location.point.x, state.location.point.y]
    };
  }

  function originPlace() {
    return myLocationPlace() || PLACE.get(state.fromId) || null;
  }

  function originTitle() {
    const from = originPlace();
    return from ? from.title : '起点';
  }

  function refreshPane() {
    const rect = els.mapWrap.getBoundingClientRect();
    state.pane.w = Math.max(1, Math.round(rect.width));
    state.pane.h = Math.max(1, Math.round(rect.height));
  }

  function scale() {
    const result = state.pane.w / Math.max(1e-6, state.view.w);
    return Number.isFinite(result) && result > 0 ? result : 1;
  }

  function currentRotation() {
    return Number.isFinite(state.rotation) ? state.rotation : 0;
  }

  function rotateVector(dx, dy, degrees) {
    const radians = degrees * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
  }

  function cameraCenter() {
    return { x: state.view.x + state.view.w / 2, y: state.view.y + state.view.h / 2 };
  }

  // 将自适应边框按当前地图旋转角投影到屏幕坐标，给 fit 系列函数使用。
  function projectedBoxSize(width, height) {
    const radians = currentRotation() * Math.PI / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    return { width: width * cos + height * sin, height: width * sin + height * cos };
  }

  // 已知地图中心对应的屏幕位置，求相机中心。旋转后“上方”也跟着旋转，不能直接减屏幕坐标。
  function anchoredCamera(worldX, worldY, screenX, screenY, targetScale, rotation = currentRotation()) {
    const offset = rotateVector(screenX - state.pane.w / 2, screenY - state.pane.h / 2, -rotation);
    return { x: worldX - offset.x / targetScale, y: worldY - offset.y / targetScale };
  }

  // x/y 是地点在“正北朝上”世界里的坐标；整个地图转 θ 时，标记要反向转 −θ 才能保持文字朝上。
  function uprightMarkerTransform(x, y, k = 1 / scale()) {
    const rotation = currentRotation();
    const turn = Math.abs(rotation) > 0.001 ? `rotate(${fmt(-rotation, 2)}) ` : '';
    return `translate(${fmt(x)} ${fmt(y)}) ${turn}scale(${fmt(k, 4)})`;
  }

  function allPadding() {
    return NARROW_QUERY.matches
      ? { top: 88, right: 22, bottom: 58, left: 22 }
      : { top: 62, right: 48, bottom: 62, left: 48 };
  }

  function routePadding() {
    return NARROW_QUERY.matches
      ? { top: 88, right: 48, bottom: state.navActive ? 42 : 58, left: 48 }
      : { top: 72, right: 88, bottom: 66, left: 88 };
  }

  function baseScale() {
    const pad = allPadding();
    const availableW = Math.max(40, state.pane.w - pad.left - pad.right);
    const availableH = Math.max(40, state.pane.h - pad.top - pad.bottom);
    return Math.min(
      availableW / Math.max(1, FULL_BOUNDS.maxX - FULL_BOUNDS.minX),
      availableH / Math.max(1, FULL_BOUNDS.maxY - FULL_BOUNDS.minY)
    );
  }

  function minScale() { return baseScale() * 0.8; }
  function maxScale() { return Math.max(baseScale() * 4.2, 2.15); }

  function fitBox(box, padding) {
    const availableW = Math.max(60, state.pane.w - padding.left - padding.right);
    const availableH = Math.max(60, state.pane.h - padding.top - padding.bottom);
    const boxW = Math.max(10, box.maxX - box.minX);
    const boxH = Math.max(10, box.maxY - box.minY);
    const projected = projectedBoxSize(boxW, boxH);
    const targetScale = clamp(Math.min(availableW / projected.width, availableH / projected.height), minScale(), maxScale());
    const viewW = state.pane.w / targetScale;
    const viewH = state.pane.h / targetScale;
    const centerX = (box.minX + box.maxX) / 2;
    const centerY = (box.minY + box.maxY) / 2;
    const camera = anchoredCamera(centerX, centerY, padding.left + availableW / 2, padding.top + availableH / 2, targetScale);
    state.view = {
      x: camera.x - viewW / 2,
      y: camera.y - viewH / 2,
      w: viewW,
      h: viewH
    };
    applyView();
  }

  function fitAllView() {
    state.viewMode = 'all';
    fitBox(FULL_BOUNDS, allPadding());
  }

  function routeGeometryPoints() {
    const points = [];
    const from = originPlace();
    const to = PLACE.get(state.toId);
    if (from) points.push({ x: from.pin[0], y: from.pin[1] });
    if (state.route) {
      state.route.steps.forEach((step) => {
        (step.points || []).forEach((point) => points.push({ x: point.x, y: point.y }));
      });
    }
    if (to) points.push({ x: to.pin[0], y: to.pin[1] });
    return points;
  }

  function fitRouteView() {
    if (!state.route || state.route.samePlace || state.error) {
      fitAllView();
      return;
    }
    const points = routeGeometryPoints();
    if (!points.length) { fitAllView(); return; }
    state.viewMode = 'route';
    fitBox(bboxFromXY(points), routePadding());
  }

  function fitStepView() {
    if (!state.navActive || !state.route) return;
    if (liveCameraCanFollow()) { recenterLiveView(); return; }
    const step = state.route.steps[state.navIndex];
    if (!step) return;
    const points = stepPoints(step);
    if (!points.length) return;
    const box = bboxFromXY(points);
    const isNarrow = NARROW_QUERY.matches;
    let availableBottom = state.pane.h;
    if (isNarrow) {
      const sheetRect = els.sidebar.getBoundingClientRect();
      const mapRect = els.mapWrap.getBoundingClientRect();
      const sheetTop = sheetRect.top - mapRect.top;
      if (sheetTop > 120 && sheetTop <= state.pane.h) availableBottom = Math.max(190, sheetTop - 10);
    }
    const topPad = 62;
    const bottomPad = 34;
    const sidePad = 44;
    const areaH = Math.max(80, availableBottom - topPad - bottomPad);
    const areaW = Math.max(80, state.pane.w - sidePad * 2);
    const boxW = box.maxX - box.minX;
    const boxH = box.maxY - box.minY;
    let targetScale;
    if (points.length === 1 || (boxW < 0.4 && boxH < 0.4)) {
      targetScale = clamp(Math.max(baseScale() * 1.65, 1.15), minScale(), maxScale());
    } else {
      const projected = projectedBoxSize(Math.max(18, boxW), Math.max(18, boxH));
      targetScale = clamp(Math.min(areaW / projected.width, areaH / projected.height), minScale(), maxScale());
    }
    const viewW = state.pane.w / targetScale;
    const viewH = state.pane.h / targetScale;
    const areaCenterX = sidePad + areaW / 2;
    const areaCenterY = topPad + areaH / 2;
    const worldCenterX = (box.minX + box.maxX) / 2;
    const worldCenterY = (box.minY + box.maxY) / 2;
    const camera = anchoredCamera(worldCenterX, worldCenterY, areaCenterX, areaCenterY, targetScale);
    state.view = {
      x: camera.x - viewW / 2,
      y: camera.y - viewH / 2,
      w: viewW,
      h: viewH
    };
    state.viewMode = 'step';
    applyView();
  }

  function zoomAroundCenter(factor) {
    const currentScale = scale();
    const nextScale = clamp(currentScale * factor, minScale(), maxScale());
    if (Math.abs(nextScale - currentScale) < 0.0001) return;
    const centerX = state.view.x + state.view.w / 2;
    const centerY = state.view.y + state.view.h / 2;
    const nextW = state.pane.w / nextScale;
    const nextH = state.pane.h / nextScale;
    state.view = { x: centerX - nextW / 2, y: centerY - nextH / 2, w: nextW, h: nextH };
    state.viewMode = 'free';
    applyView();
    suspendLiveCamera();
    hideTooltip();
  }

  function zoomLevelPercent() {
    const fitScale = baseScale();
    return Math.max(1, Math.round((scale() / Math.max(0.0001, fitScale)) * 100));
  }

  // 缩放后用短暂的百分比读数确认当前倍率；它只是视觉反馈，不进入读屏焦点。
  function showZoomStatus(duration = 950) {
    if (!els.zoomStatus) return;
    els.zoomStatus.textContent = `缩放 ${zoomLevelPercent()}%`;
    els.zoomStatus.classList.add('is-visible');
    window.clearTimeout(zoomStatusTimer);
    zoomStatusTimer = window.setTimeout(() => els.zoomStatus.classList.remove('is-visible'), duration);
  }

  function handleResize() {
    if (!state.pane.w) return;
    const oldScale = scale();
    const centerX = state.view.x + state.view.w / 2;
    const centerY = state.view.y + state.view.h / 2;
    refreshPane();
    if (state.navActive) {
      if (liveCameraCanFollow()) recenterLiveView();
      else fitStepView();
    } else if (state.viewMode === 'all') {
      fitAllView();
    } else if (state.viewMode === 'route') {
      fitRouteView();
    } else {
      const targetScale = clamp(oldScale, minScale(), maxScale());
      const viewW = state.pane.w / targetScale;
      const viewH = state.pane.h / targetScale;
      state.view = { x: centerX - viewW / 2, y: centerY - viewH / 2, w: viewW, h: viewH };
      applyView();
    }
    updateFollowMapUi();
    updatePopoverPosition();
  }

  /* ------------------------------------------------------------------ */
  /* SVG 路径与尺寸常量                                                  */
  /* ------------------------------------------------------------------ */

  function polyD(points) {
    return points.map((point, index) => `${index ? 'L' : 'M'}${fmt(point[0])} ${fmt(point[1])}`).join(' ') + ' Z';
  }

  function polylineD(points) {
    return points.map((point, index) => `${index ? 'L' : 'M'}${fmt(point[0])} ${fmt(point[1])}`).join(' ');
  }

  function routePathD(points) {
    if (!points || !points.length) return '';
    if (points.length === 1) return `M${fmt(points[0].x)} ${fmt(points[0].y)}`;
    if (points.length === 2) return `M${fmt(points[0].x)} ${fmt(points[0].y)} L${fmt(points[1].x)} ${fmt(points[1].y)}`;
    let d = `M${fmt(points[0].x)} ${fmt(points[0].y)}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const control = points[i];
      const next = points[i + 1];
      const midX = (control.x + next.x) / 2;
      const midY = (control.y + next.y) / 2;
      d += ` Q${fmt(control.x)} ${fmt(control.y)} ${fmt(midX)} ${fmt(midY)}`;
    }
    const last = points[points.length - 1];
    d += ` L${fmt(last.x)} ${fmt(last.y)}`;
    return d;
  }

  function dedupePoints(points) {
    const result = [];
    points.forEach((point) => {
      const x = Array.isArray(point) ? point[0] : point.x;
      const y = Array.isArray(point) ? point[1] : point.y;
      const previous = result[result.length - 1];
      if (!previous || Math.hypot(x - previous.x, y - previous.y) > 0.02) result.push({ x, y });
    });
    return result;
  }

  function fullRoutePoints() {
    const from = originPlace();
    const to = PLACE.get(state.toId);
    if (!from || !to || !state.route) return [];
    const points = [{ x: from.pin[0], y: from.pin[1] }];
    (state.route.path || []).forEach((point) => points.push({ x: point.x, y: point.y }));
    points.push({ x: to.pin[0], y: to.pin[1] });
    return dedupePoints(points);
  }

  function stepPoints(step) {
    if (!step) return [];
    const from = originPlace();
    const to = PLACE.get(state.toId);
    let points = [];
    if (step.type === 'finish') {
      points = to ? [{ x: to.pin[0], y: to.pin[1] }] : [];
    } else {
      points = (step.points || []).map((point) => ({ x: point.x, y: point.y }));
      if (step.type === 'depart' && from) points.unshift({ x: from.pin[0], y: from.pin[1] });
      if (step.type === 'arrive' && to) points.push({ x: to.pin[0], y: to.pin[1] });
    }
    return dedupePoints(points);
  }

  /* ------------------------------------------------------------------ */
  /* 静态手绘风地图                                                      */
  /* ------------------------------------------------------------------ */

  function buildMapBase() {
    const defs = [];
    const pad = 900;
    const bgX = FULL_BOUNDS.minX - pad;
    const bgY = FULL_BOUNDS.minY - pad;
    const bgW = (FULL_BOUNDS.maxX - FULL_BOUNDS.minX) + pad * 2;
    const bgH = (FULL_BOUNDS.maxY - FULL_BOUNDS.minY) + pad * 2;

    defs.push(`<pattern id="mapDots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1.15" fill="#b9cbb9"/><circle cx="16" cy="15" r="0.9" fill="#c4d3c1"/></pattern>`);
    defs.push(`<pattern id="grassPattern" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(7)"><rect width="16" height="16" fill="#dfead3"/><path d="M0 4H16 M0 12H16" stroke="#d2e0c4" stroke-width="1.2"/></pattern>`);
    defs.push(`<linearGradient id="lakeGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3dd"/><stop offset="0.55" stop-color="#9fd2d1"/><stop offset="1" stop-color="#86c1c5"/></linearGradient>`);

    const roadLabels = D.map.roadLabels || [];
    roadLabels.forEach((label, index) => {
      const points = label.points || [];
      if (points.length > 1) {
        defs.push(`<path id="roadLabelPath-${index}" d="${polylineD(points)}" fill="none"/>`);
      }
    });

    const waters = D.map.areas.filter((area) => area.kind === 'water');
    function areaD(area) {
      let d = polyD(area.poly);
      (area.holes || []).forEach((hole) => { d += ' ' + polyD(hole); });
      return d;
    }
    if (waters.length) {
      defs.push(`<clipPath id="lakeClip">${waters.map((area) => `<path d="${areaD(area)}" fill-rule="evenodd" clip-rule="evenodd"/>`).join('')}</clipPath>`);
    }

    let markup = `<defs>${defs.join('')}</defs>`;
    // 除 defs 外的地图与标记都放在可整体旋转的组内；朝向跟随只改变这个组的旋转和相机。
    markup += `<g id="mapViewport">`;
    markup += `<g class="map-base" aria-hidden="true">`;
    markup += `<rect class="map-bg" x="${fmt(bgX)}" y="${fmt(bgY)}" width="${fmt(bgW)}" height="${fmt(bgH)}"/>`;
    markup += `<rect class="map-dots" x="${fmt(bgX)}" y="${fmt(bgY)}" width="${fmt(bgW)}" height="${fmt(bgH)}" fill="url(#mapDots)"/>`;
    D.map.bounds.forEach((poly) => {
      markup += `<path class="map-bound map-bound--halo" d="${polyD(poly)}"/>`;
      markup += `<path class="map-bound" d="${polyD(poly)}"/>`;
    });

    let labelsMarkup = '';
    D.map.areas.forEach((area) => {
      let areaClass;
      if (area.kind === 'pitch') {
        if (area.sport === 'soccer') areaClass = 'area--soccer';
        else if (area.sport === 'basketball') areaClass = 'area--basketball';
        else if (area.sport === 'tennis') areaClass = 'area--tennis';
        else areaClass = 'area--court';
      } else {
        areaClass = {
          sports_centre: 'area--sport',
          grass: 'area--grass',
          track: 'area--track',
          track_inner: 'area--track-inner',
          forest: 'area--forest',
          grove: 'area--grove',
          asphalt: 'area--asphalt',
          parking: 'area--parking',
          court_base: 'area--court-base',
          court_blue: 'area--court-blue',
          court_small: 'area--court-small',
          pathway: 'area--pathway',
          garden_path: 'area--garden-path',
          plaza: 'area--plaza',
          plaza_soft: 'area--plaza-soft',
          terrace: 'area--terrace'
        }[area.kind] || 'area--sport';
      }
      if (area.kind === 'water') {
        markup += `<path class="lake-water" d="${areaD(area)}" fill="url(#lakeGrad)" fill-rule="evenodd"/>`;
        const lakeBox = bboxFromXY(area.poly);
        const cx = (lakeBox.minX + lakeBox.maxX) / 2;
        const cy = (lakeBox.minY + lakeBox.maxY) / 2;
        const w = lakeBox.maxX - lakeBox.minX;
        const h = lakeBox.maxY - lakeBox.minY;
        if (w > 24 && h > 12) {
          markup += `<g clip-path="url(#lakeClip)"><ellipse class="lake-ripple" cx="${fmt(cx - w * 0.06)}" cy="${fmt(cy - h * 0.1)}" rx="${fmt(w * 0.18)}" ry="${fmt(Math.max(1.8, h * 0.09))}"/><ellipse class="lake-ripple" cx="${fmt(cx + w * 0.1)}" cy="${fmt(cy + h * 0.13)}" rx="${fmt(w * 0.13)}" ry="${fmt(Math.max(1.4, h * 0.065))}"/></g>`;
        }
        return;
      }
      markup += `<path class="area ${areaClass}" d="${areaD(area)}" fill-rule="evenodd"/>`;
      if (area.kind === 'pitch' && area.sport === 'soccer') {
        const box = bboxFromXY(area.poly);
        const cx = (box.minX + box.maxX) / 2;
        const cy = (box.minY + box.maxY) / 2;
        const w = Math.max(18, (box.maxX - box.minX) * 0.72);
        const h = Math.max(12, (box.maxY - box.minY) * 0.72);
        markup += `<g class="soccer-line"><rect x="${fmt(cx - w / 2)}" y="${fmt(cy - h / 2)}" width="${fmt(w)}" height="${fmt(h)}"/><path d="M${fmt(cx)} ${fmt(cy - h / 2)}V${fmt(cy + h / 2)}"/><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(Math.min(w, h) * 0.19)}"/></g>`;
      }
    });

    (D.map.roads || []).forEach((road) => {
      const d = polylineD(road.points || []);
      if (!d) return;
      const classes = ['road', road.synthetic ? 'road--synthetic' : `road--${road.kind}`];
      if (road.kind === 'cycleway') classes.push('road--riverbank');
      const width = Number(road.width) || 3;
      markup += `<g class="${classes.join(' ')}" style="--rw:${fmt(width)}px">`;
      if (!road.synthetic) markup += `<path class="road-casing" d="${d}"/>`;
      markup += `<path class="road-fill" d="${d}"/>`;
      markup += `</g>`;
    });

    roadLabels.forEach((label, index) => {
      if ((label.points || []).length < 2) return;
      markup += `<text class="road-label" dy="3"><textPath href="#roadLabelPath-${index}" startOffset="${esc(label.startOffset || '50%')}">${esc(label.text)}</textPath></text>`;
    });

    (D.map.trees || []).forEach((tree) => {
      const palette = ['#a9c69d', '#94b68f', '#b6d0a2', '#88ad88', '#aec998'];
      const fill = palette[(tree.tone || 0) % palette.length];
      markup += `<circle class="tree" cx="${fmt(tree.x)}" cy="${fmt(tree.y)}" r="${fmt(tree.r || 2.6)}" fill="${fill}"/>`;
    });

    const labelTargets = { major: 16, minor: 11.5, district: 10, water: 11.5, gate: 10.5 };
    const labelScale = 1 / Math.max(1, state.view.w);
    (D.map.labels || []).forEach((label) => {
      const family = ['district', 'water', 'gate'].includes(label.kind) ? label.kind : (label.kind === 'area' ? 'major' : label.size);
      const size = label.labelSize ? Math.max(9.5, Number(label.labelSize)) : (labelTargets[family] || 12);
      const anchor = label.anchor === 'start' ? 'start' : 'middle';
      labelsMarkup += `<g class="map-label map-label--${family}" data-label-kind="${esc(label.kind)}" data-label-text="${esc(label.text)}" data-label-x="${fmt(label.x)}" data-label-y="${fmt(label.y)}" data-label-size="${fmt(size, 1)}" transform="translate(${fmt(label.x)} ${fmt(label.y)}) scale(${fmt(labelScale, 4)})"><text x="0" y="0" text-anchor="${anchor}" style="font-size:${fmt(size, 1)}px">${esc(label.text)}</text></g>`;
    });
    markup += `</g>`;

    markup += `<g class="map-buildings">`;
    (D.map.buildings || []).forEach((building) => {
      const place = PLACE_BY_BUILDING.get(building.id);
      const classes = ['building'];
      if (place) classes.push(`building--${place.category}`, 'is-place');
      let d = polyD(building.poly);
      (building.holes || []).forEach((hole) => { d += ' ' + polyD(hole); });
      markup += `<path class="${classes.join(' ')}" d="${d}" fill-rule="evenodd" data-building-id="${esc(building.id)}"${place ? ` data-place-id="${esc(place.id)}"` : ''}></path>`;
    });
    markup += `</g>`;
    markup += `<g class="map-labels" aria-hidden="true">${labelsMarkup}</g>`;
    markup += `<g id="routeLayer"></g><g id="markerLayer"></g><g id="pinLayer"></g><g id="locationLayer"></g>`;
    markup += `</g>`;
    els.svg.innerHTML = markup;
  }

  function renderMarkers() {
    const markerLayer = $('#markerLayer');
    if (!markerLayer) return;
    const k = 1 / scale();
    markerLayer.innerHTML = D.places.map((place) => {
      const category = CATEGORY.get(place.category);
      const label = `${place.title}，${category ? category.label : '校园地点'}，点击查看地点操作`;
      return `<g class="poi-marker poi-cat-${esc(place.category)}" data-place-id="${esc(place.id)}" tabindex="0" role="button" aria-label="${esc(label)}" transform="${uprightMarkerTransform(place.pin[0], place.pin[1], k)}"><circle class="poi-halo" r="12.5"/><circle class="poi-dot" r="4.4"/><circle class="poi-hit" r="17"/></g>`;
    }).join('');
  }

  function updateEndpointHighlights() {
    const originId = isUsingMyLocation() ? null : state.fromId;
    $$('.building', els.svg).forEach((building) => {
      const placeId = building.getAttribute('data-place-id');
      building.classList.toggle('is-origin', Boolean(placeId) && placeId === originId);
      building.classList.toggle('is-dest', Boolean(placeId) && placeId === state.toId);
    });
    $$('.poi-marker', els.svg).forEach((marker) => {
      const placeId = marker.getAttribute('data-place-id');
      marker.classList.toggle('is-endpoint', placeId === originId || placeId === state.toId);
    });
  }

  /* ------------------------------------------------------------------ */
  /* 图钉、路线与动态样式                                                */
  /* ------------------------------------------------------------------ */

  function pinLabelWidth(text) {
    let width = 0;
    for (const char of String(text)) {
      if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(char)) width += 10.2;
      else if (char === ' ') width += 3.1;
      else if (/[ilI.,:;'|]/.test(char)) width += 3.3;
      else width += 6;
    }
    return width;
  }

  function fitPinLabel(text, maxWidth = 198) {
    let value = String(text || '');
    let width = pinLabelWidth(value);
    while (width > maxWidth && value.length > 4) {
      value = `${value.slice(0, -2)}…`;
      width = pinLabelWidth(value);
    }
    return { text: value, width };
  }

  function pinMarkup(place, kind, single = false) {
    const label = fitPinLabel(place.title, 198);
    const tagWidth = Math.min(236, Math.max(60, Math.round(label.width + 33)));
    const isStart = kind === 'start';
    const classes = single ? 'pin-group start-pin end-pin' : (isStart ? 'pin-group start-pin' : 'pin-group end-pin');
    const letter = isStart ? '起' : '终';
    const aria = single
      ? `起点兼终点：${place.title}，点击查看地点操作`
      : `${isStart ? '起点' : '终点'}：${place.title}，点击查看地点操作`;
    const k = 1 / scale();
    return `<g class="${classes}" data-place-id="${esc(place.id)}" role="button" tabindex="0" aria-label="${esc(aria)}" transform="${uprightMarkerTransform(place.pin[0], place.pin[1], k)}"><circle class="pin-pulse" r="15"/><circle class="pin-marker-bg" r="12.5"/><text class="pin-letter" text-anchor="middle" y="4.2">${letter}</text><g class="pin-tag" transform="translate(0 -56)"><rect class="pin-tag-shadow" x="${-tagWidth / 2}" y="2.5" width="${tagWidth}" height="25" rx="9"/><rect class="pin-tag-bg" x="${-tagWidth / 2}" y="0" width="${tagWidth}" height="25" rx="9"/><circle class="pin-tag-dot" cx="${-tagWidth / 2 + 11.5}" cy="12.5" r="2.5"/><text class="pin-tag-text" x="${-tagWidth / 2 + 19}" y="16.2">${esc(label.text)}</text></g></g>`;
  }

  function renderPins() {
    const pinLayer = $('#pinLayer');
    if (!pinLayer) return;
    const from = originPlace();
    const to = PLACE.get(state.toId);
    if (!from || !to) { pinLayer.innerHTML = ''; return; }
    if (from.id === to.id) {
      pinLayer.innerHTML = pinMarkup(from, 'start', true);
    } else if (from.id === CURRENT_LOCATION_ID) {
      // 当前位置由独立的蓝色定位点表示，不再叠一个橙色「起」字图钉。
      pinLayer.innerHTML = pinMarkup(to, 'end');
    } else {
      pinLayer.innerHTML = pinMarkup(from, 'start') + pinMarkup(to, 'end');
    }
    updatePinTags();
  }

  function updatePinTags() {
    if (!state.route || state.route.samePlace) return;
    const from = originPlace();
    const to = PLACE.get(state.toId);
    const tag = $('.end-pin .pin-tag', els.svg);
    if (!from || !to || !tag) return;
    const screenDistance = Math.hypot(to.pin[0] - from.pin[0], to.pin[1] - from.pin[1]) * scale();
    const lift = screenDistance < 132 ? -31 : 0;
    tag.setAttribute('transform', `translate(0 ${-56 + lift})`);
  }

  function displayLocationPoint() {
    if (state.live.point && state.live.status !== 'off') return state.live.point;
    return state.location.point;
  }

  function displayLocationHeading() {
    const orientation = state.orientation;
    if (orientation.enabled && Number.isFinite(orientation.heading)) return orientation.heading;
    if (state.live.status !== 'off' && Number.isFinite(state.live.heading)) return state.live.heading;
    return null;
  }

  function renderLocationLayer() {
    if (!els.locationLayer) return;
    if (!state.location.point || (state.location.status !== 'located' && state.location.status !== 'locating')) {
      els.locationLayer.innerHTML = '';
      return;
    }
    const point = displayLocationPoint();
    if (!point) { els.locationLayer.innerHTML = ''; return; }
    const k = 1 / scale();
    const usingAsOrigin = isUsingMyLocation();
    const live = state.live;
    const isLive = live.status !== 'off';
    const label = usingAsOrigin ? '起点 · 我的位置' : '我的位置';
    const tagWidth = Math.min(164, Math.max(84, Math.round(pinLabelWidth(label) + 32)));
    const rawAccuracy = Number(isLive && live.accuracy != null ? live.accuracy : state.location.accuracy);
    const accuracyMetres = Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? rawAccuracy : 12;
    const accuracyRadius = clamp(accuracyMetres, 4, 260);
    const heading = displayLocationHeading();
    const headingMarkup = Number.isFinite(heading) && isLive
      ? `<g class="my-location-heading" data-location-heading="${fmt(heading, 2)}" transform="rotate(${fmt(Compass.normalizeHeading(heading + currentRotation()) || 0, 1)})"><path d="M0 -25 L8 -8 L0 -12 L-8 -8 Z"/></g>`
      : '';
    const pos = `translate(${fmt(point.x)} ${fmt(point.y)})`;
    els.locationLayer.innerHTML = `<g class="my-location-accuracy" transform="${pos}" aria-hidden="true"><circle class="my-location-accuracy__fill" r="${fmt(accuracyRadius)}"/><circle class="my-location-accuracy__ring" r="${fmt(accuracyRadius)}"/></g>`
      + `<g class="my-location-marker${usingAsOrigin ? ' is-origin' : ''}${state.location.status === 'locating' ? ' is-locating' : ''}${isLive ? ' is-live is-live--' + esc(live.status) : ''}" data-location-marker aria-hidden="true" transform="${uprightMarkerTransform(point.x, point.y, k)}">`
      + `${headingMarkup}<circle class="my-location-pulse" r="13"/><circle class="my-location-halo" r="12.5"/><circle class="my-location-dot" r="7.2"/><circle class="my-location-core" r="2.7"/>`
      + `<g class="my-location-tag" transform="translate(0 -38)"><rect x="${-tagWidth / 2}" y="0" width="${tagWidth}" height="24" rx="9"/><circle cx="${-tagWidth / 2 + 12}" cy="12" r="2.6"/><text x="${-tagWidth / 2 + 19}" y="16">${esc(label)}</text></g></g>`;
  }

  function updateLocationView() {
    if (!els.locationLayer || !state.location.point) return;
    const currentScale = scale();
    if (!Number.isFinite(currentScale) || currentScale <= 0) return;
    const point = displayLocationPoint();
    if (!point) return;
    const k = 1 / currentScale;
    $$('.my-location-marker', els.locationLayer).forEach((marker) => {
      marker.setAttribute('transform', uprightMarkerTransform(point.x, point.y, k));
    });
    const displayedHeading = displayLocationHeading();
    $$('.my-location-heading[data-location-heading]', els.locationLayer).forEach((arrow) => {
      const heading = displayedHeading;
      if (Number.isFinite(heading)) {
        arrow.setAttribute('data-location-heading', fmt(heading, 2));
        arrow.setAttribute('transform', `rotate(${fmt(Compass.normalizeHeading(heading + currentRotation()) || 0, 1)})`);
      }
    });
  }

  function stopFlowAnimation() {
    if (flowRaf) window.cancelAnimationFrame(flowRaf);
    flowRaf = null;
    flowLast = 0;
  }

  function tickFlow(timestamp) {
    flowRaf = null;
    const flow = $('.route-flow', els.routeLayer);
    if (!flow || !state.navActive || REDUCED.matches) { flowLast = 0; return; }
    if (!flowLast) {
      flowLast = timestamp;
      flowRaf = window.requestAnimationFrame(tickFlow);
      return;
    }
    const delta = Math.min(52, timestamp - flowLast);
    flowLast = timestamp;
    const currentScale = scale();
    const period = 13.2 / currentScale;
    flowOffset -= delta * 0.026;
    if (flowOffset < -period) flowOffset += period;
    flow.style.strokeDashoffset = fmt(flowOffset, 3);
    flowRaf = window.requestAnimationFrame(tickFlow);
  }

  function ensureFlowAnimation() {
    if (REDUCED.matches) { stopFlowAnimation(); return; }
    if (flowRaf) return;
    if (!$('.route-flow', els.routeLayer)) return;
    flowLast = 0;
    flowRaf = window.requestAnimationFrame(tickFlow);
  }

  function styleRoutePaths() {
    const currentScale = scale();
    if (!Number.isFinite(currentScale) || currentScale <= 0) return;
    const widths = { current: 16, casing: 11, line: 6.6, flow: 2.4 };
    $$('[data-route-part]', els.routeLayer).forEach((path) => {
      const part = path.getAttribute('data-route-part');
      const width = widths[part];
      if (!width) return;
      path.setAttribute('stroke-width', fmt(width / currentScale, 4));
      if (part === 'flow') {
        path.setAttribute('stroke-dasharray', `${fmt(2.4 / currentScale, 4)} ${fmt(10.8 / currentScale, 4)}`);
        path.style.strokeDashoffset = fmt(flowOffset, 3);
      }
    });
  }

  function renderRouteLayer() {
    if (!els.routeLayer) return;
    stopFlowAnimation();
    if (!state.route || state.route.samePlace || state.error) {
      els.routeLayer.innerHTML = '';
      return;
    }
    const fullPoints = fullRoutePoints();
    const fullD = routePathD(fullPoints);
    if (!fullD) { els.routeLayer.innerHTML = ''; return; }
    let markup = '';
    if (state.navActive) {
      const step = state.route.steps[state.navIndex];
      const currentPoints = stepPoints(step);
      const currentD = currentPoints.length > 1 ? routePathD(currentPoints) : '';
      if (currentD) markup += `<path class="route-current" data-route-part="current" d="${currentD}"/>`;
      markup += `<path class="route-casing" data-route-part="casing" d="${fullD}"/><path class="route-line" data-route-part="line" d="${fullD}"/>`;
      if (currentD) markup += `<path class="route-flow" data-route-part="flow" d="${currentD}"/>`;
    } else {
      markup += `<path class="route-casing" data-route-part="casing" d="${fullD}"/><path class="route-line" data-route-part="line" d="${fullD}"/>`;
    }
    els.routeLayer.innerHTML = markup;
    styleRoutePaths();
    ensureFlowAnimation();
  }

  function styleRoadLabels() {
    const currentScale = scale();
    $$('.road-label', els.svg).forEach((label) => {
      label.style.fontSize = `${fmt(9.5 / currentScale, 3)}px`;
      label.style.strokeWidth = `${fmt(3 / currentScale, 4)}px`;
    });
  }

  function updateScaleBar() {
    if (!els.scaleBar || !els.scaleLabel) return;
    const currentScale = scale();
    const targetWorld = 84 / currentScale;
    const power = 10 ** Math.floor(Math.log10(Math.max(targetWorld, 0.0001)));
    const candidates = [1, 2, 5, 10].map((multiple) => multiple * power).filter((value) => value <= targetWorld + 1e-9);
    const meters = candidates.length ? candidates[candidates.length - 1] : power;
    els.scaleBar.style.width = `${fmt(meters * currentScale, 2)}px`;
    if (meters >= 1000) {
      const km = meters / 1000;
      els.scaleLabel.textContent = `${fmt(km, km < 10 ? 1 : 0)} km`;
    } else {
      els.scaleLabel.textContent = `${fmt(meters, meters < 10 ? 1 : 0)} m`;
    }
  }

  function applyView() {
    els.svg.setAttribute('viewBox', `${fmt(state.view.x, 2)} ${fmt(state.view.y, 2)} ${fmt(state.view.w, 2)} ${fmt(state.view.h, 2)}`);
    const currentScale = scale();
    if (!Number.isFinite(currentScale) || currentScale <= 0) return;
    const rotation = currentRotation();
    const center = cameraCenter();
    if (els.viewport) {
      els.viewport.setAttribute('transform', Math.abs(rotation) > 0.001
        ? `rotate(${fmt(rotation, 3)} ${fmt(center.x, 2)} ${fmt(center.y, 2)})`
        : '');
    }
    els.svg.classList.toggle('is-rotated', Math.abs(rotation) > 0.25);
    if (els.mapCompass) {
      els.mapCompass.style.transform = Math.abs(rotation) > 0.01 ? `rotate(${fmt(rotation, 1)}deg)` : '';
      els.mapCompass.title = Math.abs(rotation) > 0.25 ? '红针始终指向地理北方，地图正在跟随手机朝向' : '地图上方为北';
    }
    els.svg.dataset.labelTier = currentScale < 0.38 ? 'far' : (currentScale < 0.65 ? 'mid' : 'full');
    const k = 1 / currentScale;
    $$('.poi-marker', els.svg).forEach((marker) => {
      const place = PLACE.get(marker.getAttribute('data-place-id'));
      if (place) marker.setAttribute('transform', uprightMarkerTransform(place.pin[0], place.pin[1], k));
    });
    $$('.pin-group', els.svg).forEach((pin) => {
      const place = PLACE.get(pin.getAttribute('data-place-id'));
      if (place) pin.setAttribute('transform', uprightMarkerTransform(place.pin[0], place.pin[1], k));
    });
    $$('.map-label', els.svg).forEach((label) => {
      const x = Number(label.getAttribute('data-label-x'));
      const y = Number(label.getAttribute('data-label-y'));
      label.setAttribute('transform', uprightMarkerTransform(x, y, k));
    });
    styleRoutePaths();
    styleRoadLabels();
    updatePinTags();
    updateScaleBar();
    updatePopoverPosition();
    updateLocationView();
  }

  /* ------------------------------------------------------------------ */
  /* 手机定位：当前位置、附近地点与出发接驳                              */
  /* ------------------------------------------------------------------ */

  function blankLocation() {
    return { status: 'idle', point: null, raw: null, accuracy: null, timestamp: 0, message: '', code: '', auto: false };
  }

  function locationAccuracyText(accuracy) {
    const value = Number(accuracy);
    if (!Number.isFinite(value) || value <= 0) return '定位精度未知';
    return `定位精度约 ±${Math.max(1, Math.round(value))} m`;
  }

  function nearbyPlaces(limit = 4) {
    if (!state.location.point || state.location.status !== 'located') return [];
    const point = state.location.point;
    return D.places
      .map((place) => ({ place, distance: Math.hypot(place.pin[0] - point.x, place.pin[1] - point.y) }))
      .sort((left, right) => left.distance - right.distance)
      .slice(0, limit);
  }

  function syncLocateButton() {
    if (!els.locateBtn) return;
    const status = state.location.status;
    const label = els.locateBtn.querySelector('span');
    const active = status === 'located' || status === 'locating';
    els.locateBtn.disabled = status === 'locating';
    els.locateBtn.classList.toggle('is-loading', status === 'locating');
    els.locateBtn.classList.toggle('is-located', status === 'located');
    els.locateBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    els.locateBtn.setAttribute('aria-busy', status === 'locating' ? 'true' : 'false');
    if (label) label.textContent = status === 'locating' ? '定位中…' : (status === 'located' ? '我的位置' : '定位我');
    els.locateBtn.setAttribute('aria-label', status === 'locating' ? '正在定位你的位置' : '定位我的位置，查看附近地点');
    els.locateBtn.title = status === 'located' ? '已定位，点击重新获取位置' : '用手机定位查看我在哪、附近有哪些地点';
  }

  function locationErrorCopy(code) {
    switch (code) {
      case 'PERMISSION_DENIED':
        return { title: '还没有获得定位权限', text: '请在浏览器或手机的系统设置中允许“首义行”使用位置，然后再试一次。不想开定位也没关系，手动选择起点同样可以规划路线。' };
      case 'TIMEOUT':
        return { title: '这次定位等得有点久', text: '可能是室内信号较弱或暂时没有 GPS。可以到窗边或开阔处再试一次，手动选择起点依然可用。' };
      case 'INSECURE':
        return { title: '当前页面不能使用定位', text: '浏览器只允许 HTTPS 安全页面获取位置。请通过线上版或手机 App 使用定位；现在仍可手动选择起点规划路线。' };
      case 'UNSUPPORTED':
        return { title: '这个浏览器或设备不支持定位', text: '可以换用系统浏览器、手机 App，或直接手动选择起点继续导航。' };
      case 'POSITION_UNAVAILABLE':
      default:
        return { title: '暂时无法获取你的位置', text: '请确认手机已打开定位服务（GPS），或稍后再试。也可以先手动选择起点，校内路线规划不受影响。' };
    }
  }

  function normalizeLocationError(caught) {
    const code = caught && caught.code != null ? String(caught.code).toUpperCase() : '';
    const message = String((caught && caught.message) || caught || '').toLowerCase();
    if (code === 'PERMISSION_DENIED' || code === '1' || /permission|denied|not authori[sz]ed|not allowed|location.*disabled|disabled.*location/.test(message)) return 'PERMISSION_DENIED';
    if (code === 'TIMEOUT' || code === '3' || /timeout|timed out/.test(message)) return 'TIMEOUT';
    if (code === 'UNSUPPORTED') return 'UNSUPPORTED';
    if (code === 'INSECURE') return 'INSECURE';
    return 'POSITION_UNAVAILABLE';
  }

  function renderLocationPanel(options = {}) {
    if (!els.locationPanel) return;
    const location = state.location;
    if (location.status === 'idle') {
      els.locationPanel.hidden = true;
      els.locationPanel.innerHTML = '';
      return;
    }
    // 选择“附近地点/从当前位置出发”后先收起卡片，把地图和路线信息让出来。
    // 定位点与路线仍保留，点右上角“我的位置”可随时重新展开。
    if (state.locationCollapsed) {
      els.locationPanel.hidden = true;
      return;
    }
    els.locationPanel.hidden = false;
    const closeButton = `<button class="location-card__close" id="locationClearBtn" type="button" aria-label="收起并清除定位" title="收起定位">${icon('close')}</button>`;
    const head = (title, subtitle = '') => `<header class="location-card__head"><div><p class="location-card__kicker">${icon('locate')}<span>我的位置</span></p><h3>${esc(title)}</h3>${subtitle ? `<p class="location-card__sub">${esc(subtitle)}</p>` : ''}</div>${closeButton}</header>`;
    let markup = '';
    if (location.status === 'locating') {
      markup = `<div class="location-state location-state--loading">${head(location.auto ? '正在定位你所在的校区…' : '正在寻找你的位置…')}<div class="location-loading"><span class="location-spinner" aria-hidden="true"></span><p>正在向手机获取位置，请留意系统的授权提示。首次定位可能需要几秒。</p></div></div>`;
    } else if (location.status === 'located' && location.point) {
      const accuracy = Number(location.accuracy);
      const weak = Number.isFinite(accuracy) && accuracy > 100;
      const usingLocation = isUsingMyLocation();
      const nearby = nearbyPlaces(4);
      markup = `<div class="location-state location-state--ready">${head('找到你了', `已定位 · 位于${CAMPUS_LABELS[CAMPUS]}`)}`;
      markup += `<div class="location-summary"><span class="location-chip">${icon('check')}<span>地图上的蓝点就是你</span></span><span class="location-accuracy${weak ? ' is-weak' : ''}">${esc(locationAccuracyText(accuracy))}</span></div>`;
      markup += `<p class="location-hint">${weak ? '当前信号较弱，蓝点和距离可能有较大偏差，请以现场位置为准。' : '浅蓝色范围表示定位精度；附近距离为直线距离，步行路线由校园示意路网估算。'}</p>`;
      markup += `<div class="location-actions"><button class="location-primary${usingLocation ? ' is-active' : ''}" id="useMyLocationBtn" type="button" aria-pressed="${usingLocation ? 'true' : 'false'}">${icon('route')}<span>${usingLocation ? '已从当前位置出发' : '从当前位置出发'}</span>${icon('right')}</button><button class="location-link" id="locationRetryBtn" type="button">${icon('locate')}<span>重新定位</span></button></div>`;
      markup += `<div class="nearby-block"><div class="nearby-head"><h4>附近地点</h4><span>距你 · 直线距离</span></div><div class="nearby-list">`;
      markup += nearby.map(({ place, distance }) => {
        const category = CATEGORY.get(place.category);
        return `<button class="nearby-place${usingLocation && place.id === state.toId ? ' is-destination' : ''}" type="button" data-nearby-id="${esc(place.id)}" title="${usingLocation ? '从当前位置步行前往' : '从当前起点步行前往'}${esc(place.title)}"><span class="nearby-place__icon cat-${esc(place.category)}" aria-hidden="true">${CAT_GLYPH[place.category] || '校'}</span><span class="nearby-place__text"><strong>${esc(place.title)}</strong><small>${esc(category ? category.label : '校园地点')}</small></span><span class="nearby-place__distance">约 ${esc(compactDistance(distance))}</span></button>`;
      }).join('');
      markup += `</div></div>`;
      markup += `<p class="location-privacy">${icon('info')}<span>只在你的设备上把经纬度换到校园地图，不会上传位置。</span></p></div>`;
    } else if (location.status === 'outside') {
      const nearestId = location.nearestCampus;
      const nearestName = nearestId ? CAMPUS_LABELS[nearestId] : '已收录的校区';
      const nearestDistance = Number(location.nearestDistance);
      const distanceText = Number.isFinite(nearestDistance) ? `，直线距离最近约 ${compactDistance(nearestDistance)}` : '';
      markup = `<div class="location-state location-state--notice">${head('还没有进入已收录的校园')}<div class="location-message">${icon('locate')}<p>当前定位不在武昌或嘉鱼校区的示意地图范围内${nearestName ? `（最近的${nearestName}${distanceText}）` : ''}。为了不把蓝点画错地方，这次只显示说明，不在校园地图上标点。</p></div><div class="location-actions"><button class="location-link location-retry" id="locationRetryBtn" type="button">${icon('locate')}<span>重新定位</span></button><button class="location-manual" id="locationManualBtn" type="button">${icon('search')}<span>手动选起点</span></button></div></div>`;
    } else if (location.status === 'error') {
      const copy = locationErrorCopy(location.code);
      markup = `<div class="location-state location-state--error">${head(copy.title)}<div class="location-message">${icon('locate')}<p>${esc(copy.text)}</p></div><div class="location-actions"><button class="location-primary location-retry" id="locationRetryBtn" type="button">${icon('locate')}<span>再试一次</span></button><button class="location-manual" id="locationManualBtn" type="button">${icon('search')}<span>手动选起点</span></button></div></div>`;
    }
    els.locationPanel.innerHTML = markup;
    if (options.reveal) {
      window.requestAnimationFrame(() => {
        try { els.locationPanel.scrollIntoView({ block: 'nearest', behavior: REDUCED.matches ? 'auto' : 'smooth' }); } catch (caught) { /* 老浏览器忽略平滑滚动 */ }
      });
    }
  }

  function updateLocationUi(options = {}) {
    syncLocateButton();
    renderLocationLayer();
    renderLocationPanel(options);
  }

  async function requestCurrentPosition(options = {}) {
    // 手动定位/重新定位要求拿到新读数；不要复用上一次缓存的精度和坐标。
    const maximumAge = options.fresh ? 0 : 10000;
    const capacitor = window.Capacitor;
    const plugin = capacitor && capacitor.Plugins ? capacitor.Plugins.Geolocation : null;
    if (plugin && typeof plugin.getCurrentPosition === 'function') {
      let permission = await plugin.checkPermissions();
      if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
        permission = await plugin.requestPermissions();
      }
      if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
        const denied = new Error('位置权限未授予');
        denied.code = 'PERMISSION_DENIED';
        throw denied;
      }
      return plugin.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge });
    }
    if (!navigator.geolocation) {
      const unsupported = new Error('浏览器不支持定位');
      unsupported.code = 'UNSUPPORTED';
      throw unsupported;
    }
    if (window.isSecureContext === false) {
      const insecure = new Error('当前页面不是安全上下文');
      insecure.code = 'INSECURE';
      throw insecure;
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge });
    });
  }

  function detectCampusAt(latitude, longitude) {
    const nearest = Geo.nearestCampus(latitude, longitude);
    const order = [nearest.campus, ...Object.keys(CAMPUS_BOUNDS).filter((id) => id !== nearest.campus)];
    for (const campusId of order) {
      if (!CAMPUS_DATA[campusId]) continue;
      const point = Geo.fromLatLng(campusId, latitude, longitude);
      const box = CAMPUS_BOUNDS[campusId];
      if (point.x >= box.minX - LOCATION_OUTSIDE_MARGIN && point.x <= box.maxX + LOCATION_OUTSIDE_MARGIN
        && point.y >= box.minY - LOCATION_OUTSIDE_MARGIN && point.y <= box.maxY + LOCATION_OUTSIDE_MARGIN) {
        return { campus: campusId, point, nearest };
      }
    }
    return { campus: null, point: null, nearest };
  }

  function focusLocationView(point) {
    if (!point) return;
    refreshPane();
    let availableBottom = state.pane.h;
    if (NARROW_QUERY.matches) {
      const sheetRect = els.sidebar.getBoundingClientRect();
      const mapRect = els.mapWrap.getBoundingClientRect();
      const sheetTop = sheetRect.top - mapRect.top;
      if (sheetTop > 120 && sheetTop <= state.pane.h) availableBottom = Math.max(190, sheetTop - 12);
    }
    const topPad = 42;
    const bottomPad = 36;
    const sidePad = 30;
    const areaH = Math.max(90, availableBottom - topPad - bottomPad);
    const areaW = Math.max(90, state.pane.w - sidePad * 2);
    const targetScale = clamp(Math.max(scale(), baseScale() * 2, 1), minScale(), maxScale());
    const areaCenterX = sidePad + areaW / 2;
    const areaCenterY = topPad + areaH / 2;
    state.view = {
      x: point.x - areaCenterX / targetScale,
      y: point.y - areaCenterY / targetScale,
      w: state.pane.w / targetScale,
      h: state.pane.h / targetScale
    };
    state.viewMode = 'free';
    applyView();
  }

  function failLocation(caught) {
    const code = normalizeLocationError(caught);
    const hadLocationAsOrigin = state.fromMode === 'location';
    state.locationCollapsed = false;
    state.location = { ...blankLocation(), status: 'error', code, message: String((caught && caught.message) || '') };
    if (hadLocationAsOrigin) state.fromMode = 'place';
    if (hadLocationAsOrigin) {
      computeRoute({ fit: null });
    }
    updateLocationUi({ reveal: true });
    const copy = locationErrorCopy(code);
    setLive(`${copy.title}。${hadLocationAsOrigin ? '已恢复到之前选择的起点，' : ''}可手动选择起点规划路线。`);
  }

  function switchCampusForLocation(detected, latitude, longitude, accuracy) {
    try { window.sessionStorage.setItem(AUTO_LOCATE_STORAGE, '1'); } catch (caught) { /* 禁用存储时用 URL 标记兜底 */ }
    state.locationCollapsed = false;
    state.location = { ...blankLocation(), status: 'locating', auto: true, raw: { latitude, longitude, accuracy } };
    updateLocationUi();
    const target = detected.campus === 'jiayu' ? './index.html?campus=jiayu&locate=1' : './index.html?locate=1';
    setLive(`定位显示你在${CAMPUS_LABELS[detected.campus]}，正在切换校区并重新定位。`);
    window.setTimeout(() => { window.location.replace(target); }, 260);
  }

  function applyLocationPosition(position) {
    const coords = position && position.coords;
    const latitude = coords ? Number(coords.latitude) : NaN;
    const longitude = coords ? Number(coords.longitude) : NaN;
    const accuracy = coords ? Number(coords.accuracy) : NaN;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      failLocation({ code: 'POSITION_UNAVAILABLE', message: 'invalid coordinates' });
      return;
    }
    const detected = detectCampusAt(latitude, longitude);
    state.locationCollapsed = false;
    if (!detected.campus) {
      const previousFromMode = state.fromMode;
      state.location = {
        ...blankLocation(),
        status: 'outside',
        raw: { latitude, longitude, accuracy },
        accuracy: Number.isFinite(accuracy) ? accuracy : null,
        timestamp: Date.now(),
        nearestCampus: detected.nearest ? detected.nearest.campus : '',
        nearestDistance: detected.nearest ? detected.nearest.distance : NaN
      };
      if (previousFromMode === 'location') {
        state.fromMode = 'place';
        computeRoute({ fit: null });
      }
      updateLocationUi({ reveal: true });
      const nearestName = detected.nearest ? CAMPUS_LABELS[detected.nearest.campus] : '校园';
      const distance = detected.nearest ? formatDistance(detected.nearest.distance) : '';
      setLive(`当前位置不在已收录的校园地图范围内，最近的${nearestName}直线距离约${distance}。已保留手动选起点的功能。`);
      return;
    }
    if (detected.campus !== CAMPUS) {
      switchCampusForLocation(detected, latitude, longitude, accuracy);
      return;
    }
    const wasUsingLocation = state.fromMode === 'location';
    state.location = {
      ...blankLocation(),
      status: 'located',
      point: detected.point,
      raw: { latitude, longitude, accuracy },
      accuracy: Number.isFinite(accuracy) ? accuracy : null,
      timestamp: Date.now()
    };
    if (wasUsingLocation) {
      computeRoute({ fit: 'route' });
      updateLocationUi({ reveal: true });
    } else {
      updateLocationUi({ reveal: true });
      focusLocationView(detected.point);
    }
    setLive(`已定位：位于${CAMPUS_LABELS[CAMPUS]}，${locationAccuracyText(accuracy)}。可在定位卡片里查看附近地点，或从当前位置出发。`);
  }

  async function locateMe() {
    if (state.navActive) exitNavigation({ restoreFocus: false });
    const requestId = ++state.locationRequestId;
    const previous = state.location;
    state.locationCollapsed = false;
    state.location = { ...previous, status: 'locating', message: '', code: '', auto: false };
    updateLocationUi({ reveal: true });
    setLive('正在获取你的位置，请留意授权提示。');
    try {
      const position = await requestCurrentPosition({ fresh: true });
      if (requestId !== state.locationRequestId) return;
      applyLocationPosition(position);
    } catch (caught) {
      if (requestId !== state.locationRequestId) return;
      failLocation(caught);
    }
  }

  function clearLocation() {
    state.locationRequestId += 1;
    state.locationCollapsed = false;
    const wasUsingLocation = state.fromMode === 'location';
    state.location = blankLocation();
    if (wasUsingLocation) {
      state.fromMode = 'place';
      computeRoute({ fit: 'route' });
    }
    updateLocationUi();
    setLive('已清除定位点和定位范围。');
  }

  function useMyLocationAsOrigin() {
    if (state.location.status !== 'located' || !state.location.point) return;
    state.locationCollapsed = true;
    if (state.fromMode === 'location') {
      updateLocationUi();
      setLive('起点已经是“我的位置”。');
      return;
    }
    if (state.navActive) endNavigationState();
    state.fromMode = 'location';
    computeRoute({ fit: 'route' });
    announceRoute();
  }

  function chooseNearbyPlace(placeId) {
    const place = PLACE.get(placeId);
    if (!place || state.location.status !== 'located' || !state.location.point) return;
    if (state.navActive) endNavigationState();
    state.locationCollapsed = true;
    state.fromMode = 'location';
    state.toId = place.id;
    computeRoute({ fit: 'route' });
    announceRoute();
  }

  /* ------------------------------------------------------------------ */
  /* 地点选择器                                                          */
  /* ------------------------------------------------------------------ */

  function normalize(value) {
    return String(value == null ? '' : value).toLowerCase().replace(/\s+/g, '');
  }

  function renderChips() {
    els.pickerChips.innerHTML = D.categories.map((category) => `<button type="button" class="picker-chip" data-category="${esc(category.id)}" aria-pressed="${category.id === state.pickerCategory ? 'true' : 'false'}">${esc(category.label)}</button>`).join('');
  }

  function placeMatchesQuery(place, tokens) {
    if (!tokens.length) return true;
    const category = CATEGORY.get(place.category);
    const haystack = normalize([
      place.title, place.fullName, place.category, category ? category.label : '',
      place.description, place.fact, ...(place.aliases || [])
    ].join('|'));
    return tokens.every((token) => haystack.includes(token));
  }

  function renderPickerList() {
    const tokens = state.pickerQuery.toLowerCase().split(/\s+/).map(normalize).filter(Boolean);
    const filtered = D.places.filter((place) => {
      if (state.pickerCategory !== 'all' && place.category !== state.pickerCategory) return false;
      return placeMatchesQuery(place, tokens);
    });
    const locationIsOrigin = isUsingMyLocation();
    const locationReady = state.location.status === 'located' && Boolean(state.location.point);
    const locationOption = state.pickerTarget === 'from' && locationReady
      ? `<li><button type="button" class="picker-option picker-option--location${locationIsOrigin ? ' is-current' : ''}" data-pick-my-location><span class="picker-option__icon picker-option__icon--location" aria-hidden="true">${icon('locate')}</span><span class="picker-option__text"><span class="picker-option__name">我的位置</span><span class="picker-option__sub">当前定位 · ${esc(locationAccuracyText(state.location.accuracy))}</span></span><span class="picker-option__badge">${state.fromMode === 'location' ? '当前起点' : '使用定位'}</span></button></li>`
      : '';
    els.pickerCount.textContent = state.pickerQuery.trim() || state.pickerCategory !== 'all'
      ? `找到 ${filtered.length} 个地点`
      : `共 ${filtered.length} 个地点`;
    if (!filtered.length) {
      els.pickerList.innerHTML = locationOption + `<li class="picker-empty"><span class="picker-empty-mark" aria-hidden="true">${icon('search')}</span><strong>没有找到这个地点</strong><p>试试更短的关键词，或切换到“全部”分类。</p></li>`;
      return;
    }
    els.pickerList.innerHTML = locationOption + filtered.map((place) => {
      const category = CATEGORY.get(place.category);
      const currentAsFrom = !locationIsOrigin && place.id === state.fromId;
      const currentAsTo = place.id === state.toId;
      let badge = '';
      if (state.pickerTarget === 'from') {
        if (currentAsFrom) badge = '当前起点';
        else if (currentAsTo) badge = '当前终点';
      } else {
        if (currentAsTo) badge = '当前终点';
        else if (currentAsFrom) badge = '当前起点';
      }
      const subtitle = `${category ? category.label : '校园地点'} · ${place.fact || place.description || place.fullName || ''}`;
      return `<li><button type="button" class="picker-option${badge ? ' is-current' : ''}" data-pick-id="${esc(place.id)}"><span class="picker-option__icon cat-${esc(place.category)}" aria-hidden="true">${CAT_GLYPH[place.category] || '校'}</span><span class="picker-option__text"><span class="picker-option__name">${esc(place.title)}</span><span class="picker-option__sub">${esc(subtitle)}</span></span>${badge ? `<span class="picker-option__badge">${esc(badge)}</span>` : ''}</button></li>`;
    }).join('');
  }

  function openPicker(which) {
    state.pickerTarget = which === 'to' ? 'to' : 'from';
    state.pickerCategory = 'all';
    state.pickerQuery = '';
    state.pickerOpener = document.activeElement;
    els.pickerTitle.textContent = state.pickerTarget === 'from' ? '起点在哪里？' : '终点去哪里？';
    els.pickerSearch.value = '';
    els.pickerClearBtn.hidden = true;
    renderChips();
    renderPickerList();
    if (typeof els.pickerDialog.showModal === 'function') {
      if (!els.pickerDialog.open) els.pickerDialog.showModal();
    } else {
      els.pickerDialog.setAttribute('open', '');
    }
    window.requestAnimationFrame(() => els.pickerSearch.focus());
  }

  function pickDestination(placeId) {
    const place = PLACE.get(placeId);
    if (!place) return;
    const which = state.pickerTarget;
    if (els.pickerDialog.open) els.pickerDialog.close();
    const changed = applyEndpointChoice(which, place.id);
    if (changed) {
      announceRoute();
    } else {
      setLive(`${place.title}已经是${which === 'from' ? '起点' : '终点'}。`);
    }
    const field = which === 'from' ? els.fromField : els.toField;
    window.requestAnimationFrame(() => field.focus({ preventScroll: true }));
  }

  function applyEndpointChoice(which, placeId) {
    const key = which === 'from' ? 'fromId' : 'toId';
    const otherKey = which === 'from' ? 'toId' : 'fromId';
    const fromWasLocation = which === 'from' && state.fromMode === 'location';
    if (!fromWasLocation && state[key] === placeId) return false;
    if (state.navActive) endNavigationState();
    const skipSwap = which === 'to' && state.fromMode === 'location';
    if (which === 'from') state.fromMode = 'place';
    if (!skipSwap && state[otherKey] === placeId) state[otherKey] = state[key];
    state[key] = placeId;
    computeRoute({ fit: 'route' });
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* 计划结果与模式                                                      */
  /* ------------------------------------------------------------------ */

  function buildModeTabs() {
    els.modeTabs.innerHTML = Object.values(Nav.MODES).map((mode) => `<button type="button" class="mode-tab" data-mode-id="${esc(mode.id)}" aria-pressed="false">${icon(MODE_ICON[mode.id] || 'route')}<span>${esc(mode.label)}</span></button>`).join('');
  }

  function syncModeTabs() {
    $$('.mode-tab', els.modeTabs).forEach((tab) => {
      const active = tab.getAttribute('data-mode-id') === state.modeId;
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const mode = Nav.MODES[state.modeId];
    if (mode) els.modeHint.textContent = mode.hint;
  }

  function syncEndpointLabels() {
    const from = originPlace();
    const to = PLACE.get(state.toId);
    if (from) {
      const isLocation = from.id === CURRENT_LOCATION_ID;
      els.fromValue.textContent = from.title;
      els.fromField.classList.toggle('is-my-location', isLocation);
      els.fromField.setAttribute('aria-label', isLocation ? '起点：我的位置（当前定位）。点击可改选其他起点' : `起点：${from.title}。点击更换起点`);
      els.fromField.title = isLocation ? '当前定位起点，点击可改选地点' : (from.fullName || from.title);
    }
    if (to) {
      els.toValue.textContent = to.title;
      els.toField.setAttribute('aria-label', `终点：${to.title}。点击更换终点`);
      els.toField.title = to.fullName || to.title;
    }
    const usingLocation = Boolean(from && from.id === CURRENT_LOCATION_ID);
    els.swapBtn.disabled = usingLocation;
    els.swapBtn.title = usingLocation ? '从当前位置出发时不能直接交换起终点' : '交换起终点';
    els.swapBtn.setAttribute('aria-label', usingLocation ? '从当前位置出发时不能直接交换起终点，可点选起点手动更换' : '交换起点和终点');
  }

  function alternativeForRoute() {
    const route = state.route;
    if (!route) return null;
    const candidates = state.compare.filter((item) => item.modeId !== state.modeId);
    if (state.modeId !== 'shade') {
      const shade = candidates.find((item) => item.modeId === 'shade');
      if (shade && shade.shadePct >= route.shadePct + 2 && shade.minutes - route.minutes <= 6) {
        return { kind: 'shade', info: shade };
      }
    }
    if (state.modeId !== 'shortest') {
      const shortest = candidates.find((item) => item.modeId === 'shortest');
      if (shortest && shortest.distance < route.distance - 1) {
        return { kind: 'shortest', info: shortest };
      }
    }
    return null;
  }

  function alternativeMarkup() {
    const alert = alternativeForRoute();
    if (!alert) {
      const modes = state.compare;
      const same = modes.length > 1 && Math.max(...modes.map((mode) => mode.distance)) - Math.min(...modes.map((mode) => mode.distance)) < 1.5;
      const text = same
        ? '<b>三种走法里程相近</b> 沿当前路线出发就好，沿途也有树荫可歇脚。'
        : '<b>当前已是省心的走法</b> 已兼顾距离与沿途树荫，安心出发吧。';
      return `<div class="alt-row alt-row--same">${icon('check')}<div class="alt-row__text">${text}</div></div>`;
    }
    const info = alert.info;
    let text;
    let label;
    if (alert.kind === 'shade') {
      const extraDistance = Math.max(1, Math.round(info.distance - state.route.distance));
      const extraShade = Math.max(1, Math.round(info.shadePct - state.route.shadePct));
      text = `<b>还有更荫的走法</b> 多走约 ${extraDistance} m，树荫覆盖多 ${extraShade}%。`;
      label = '走林荫这条';
    } else {
      const saved = Math.max(1, Math.round(state.route.distance - info.distance));
      text = `<b>想少走一点？</b> 最短路线少走约 ${saved} m，约 ${info.minutesText}。`;
      label = '走最短这条';
    }
    return `<div class="alt-row">${icon(alert.kind === 'shade' ? 'leaf' : 'clock')}<div class="alt-row__text">${text}</div><button type="button" class="alt-row__btn" data-alt-mode="${esc(info.modeId)}">${label}${icon('right')}</button></div>`;
  }

  function stepDetail(step) {
    if (step.detail) return step.detail;
    if (step.type === 'depart') return '调整好心情，沿着指引出发。';
    if (step.type === 'arrive') return '目的地就在眼前，留意脚下台阶。';
    if (step.type === 'finish') return '一路辛苦，愿你在这里度过愉快的时光。';
    return '沿步道继续前行，留意来往行人。';
  }

  function stepIconSvg(step) {
    const name = STEP_ICON[step.type] || 'up';
    const rotate = step.type === 'walk' && Number.isFinite(step.bearing)
      ? ` style="transform:rotate(${fmt(step.bearing, 1)}deg)"`
      : '';
    return icon(name, rotate);
  }

  function stepMarkup(step, index) {
    const classes = ['step', `step--${step.type}`];
    if (step.type === 'walk' && step.shade >= 0.62) classes.push('step--shady');
    const distance = step.distance > 0.05 ? `<span class="step__distance">${esc(formatDistance(step.distance))}</span>` : '';
    return `<li class="${classes.join(' ')}" data-step-index="${index}" role="button" tabindex="0" aria-label="第 ${index + 1} 步：${esc(step.title)}。点击从这里开始导航"><span class="step__icon" aria-hidden="true">${stepIconSvg(step)}</span><div class="step__body"><div class="step__title">${esc(step.title)}</div><div class="step__detail">${esc(stepDetail(step))}</div></div>${distance}</li>`;
  }

  function renderEmptyResult() {
    const samePlace = state.fromMode !== 'location' && state.fromId === state.toId;
    const title = state.error ? '暂时没有找到合适的步行路线' : (samePlace ? '起点和终点是同一个地方' : '这两个地点之间暂时没有步行路线');
    const text = state.error
      ? '请换一个起点或终点再试试看。如果问题一直出现，可以刷新页面重新加载地图。'
      : '换一个目的地，或者先回到地图上逛逛校园吧。';
    return `<div class="result-empty"><span class="result-empty__dots" aria-hidden="true"><i></i><i></i><i></i></span><strong>${esc(title)}</strong><p>${esc(text)}</p><button type="button" data-empty-action="to">换个目的地</button></div>`;
  }

  function renderResult() {
    const route = state.route;
    if (!route || state.error || route.samePlace) {
      els.resultMount.innerHTML = renderEmptyResult();
      return;
    }
    const minutes = splitMeasure(route.minutesText);
    const distance = splitMeasure(route.distanceText);
    const steps = route.steps || [];
    const shown = state.expanded ? steps : steps.slice(0, 3);
    const shadeNote = route.shadePct >= 70 ? '树荫相伴' : (route.shadePct >= 40 ? '部分路段有树荫' : '树荫较少，注意防晒');
    const metaBits = [];
    if (Number.isFinite(route.calories)) metaBits.push(`约 ${fmt(route.calories, 0)} 千卡`);
    if (route.pathLength != null) metaBits.push('路线为步行估算');
    let markup = `<div class="result">`;
    if (route.fromCurrentLocation) {
      markup += `<div class="route-origin-note">${icon('locate')}<span>从你的当前位置出发 · 首段按定位点接驳到附近步道，为示意距离，请以现场通行道路为准。</span></div>`;
    }
    markup += `<div class="metrics">`;
    markup += `<div class="metric metric--distance"><span class="metric__label">全程</span><span class="metric__value">${esc(distance.value)}<small>${esc(distance.unit)}</small></span></div>`;
    markup += `<div class="metric"><span class="metric__label">慢走约</span><span class="metric__value">${esc(minutes.value)}<small>${esc(minutes.unit)}</small></span></div>`;
    markup += `<div class="metric metric--shade"><span class="metric__label">树荫覆盖</span><span class="metric__value">${esc(route.shadePct)}<small>%</small></span><span class="metric__sub">${esc(shadeNote)}</span></div>`;
    markup += `</div>`;
    markup += `<div class="route-meta"><span>${esc(metaBits.join(' · '))}</span><span>${steps.length} 个步骤</span></div>`;
    markup += alternativeMarkup();
    markup += `<div class="steps-head"><h3>步行指引</h3><span>点按任意一步，从那里开始导航</span></div>`;
    markup += `<ol class="steps-list" id="stepsList">${shown.map((step, index) => stepMarkup(step, index)).join('')}</ol>`;
    if (steps.length > 3) {
      markup += `<button type="button" class="steps-more" data-more-steps aria-expanded="${state.expanded ? 'true' : 'false'}">${state.expanded ? '收起步骤' : `展开全部 ${steps.length} 步`}${icon('chevron')}</button>`;
    }
    markup += `</div>`;
    els.resultMount.innerHTML = markup;
  }

  function updateStartButton() {
    const canGo = Boolean(state.route && !state.error && !state.route.samePlace && state.route.steps && state.route.steps.length);
    els.startNavBtn.disabled = !canGo;
    if (canGo) {
      els.startNavSub.textContent = `共 ${state.route.steps.length} 步 · 预计 ${state.route.minutesText}`;
    } else {
      els.startNavSub.textContent = state.fromMode !== 'location' && state.fromId === state.toId ? '起点与终点相同，换一个目的地吧' : '选好起终点，规划一条步行路线';
    }
  }

  function announceRoute() {
    const from = originPlace();
    const to = PLACE.get(state.toId);
    if (!from || !to) return;
    if (state.error || !state.route) {
      setLive(`从${from.title}到${to.title}暂时没有找到步行路线。`);
    } else if (state.route.samePlace) {
      setLive('起点和终点是同一个地方，请更换其中一个。');
    } else {
      setLive(`已规划从${from.title}到${to.title}的路线：全程${state.route.distanceText}，约${state.route.minutesText}，树荫覆盖${state.route.shadePct}%，共${state.route.steps.length}步。`);
    }
  }

  function computeRoute(options = {}) {
    const fit = options.fit || null;
    let route = null;
    let error = null;
    let compare = [];
    try {
      if (isUsingMyLocation()) {
        route = Nav.planRouteFromPoint(state.location.point, state.toId, state.modeId);
        compare = typeof Nav.compareModesFromPoint === 'function'
          ? (Nav.compareModesFromPoint(state.location.point, state.toId) || [])
          : [];
      } else {
        route = Nav.planRoute(state.fromId, state.toId, state.modeId);
        compare = Nav.compareModes(state.fromId, state.toId) || [];
      }
    } catch (caught) {
      error = caught;
      console.error('路线规划失败：', caught);
    }
    state.route = route;
    state.error = error;
    state.compare = compare;
    state.expanded = false;
    syncModeTabs();
    syncEndpointLabels();
    updateEndpointHighlights();
    renderPins();
    renderRouteLayer();
    renderResult();
    updateStartButton();
    updateLocationUi();
    if (fit === 'all') {
      fitAllView();
    } else if (fit === 'route') {
      if (route && !route.samePlace && !error) fitRouteView();
      else fitAllView();
    } else {
      applyView();
    }
  }

  function setMode(modeId, refocus = false) {
    if (!Nav.MODES[modeId] || state.modeId === modeId) return;
    if (state.navActive) endNavigationState();
    state.modeId = modeId;
    computeRoute({ fit: null });
    announceRoute();
    if (refocus) {
      const tab = $(`.mode-tab[data-mode-id="${modeId}"]`, els.modeTabs);
      if (tab) tab.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------ */
  /* 地点弹层与提示                                                      */
  /* ------------------------------------------------------------------ */

  function showTooltip(place, clientX, clientY) {
    if (!place || state.popoverId) { hideTooltip(); return; }
    const wrapRect = els.mapWrap.getBoundingClientRect();
    if (tooltipPlaceId !== place.id) {
      tooltipPlaceId = place.id;
      const category = CATEGORY.get(place.category);
      els.tooltip.innerHTML = `<span>${esc(place.title)}</span><small>${esc(category ? category.label : '校园地点')} · 点击可设为起终点</small>`;
    }
    els.tooltip.hidden = false;
    els.tooltip.style.left = `${clientX - wrapRect.left}px`;
    els.tooltip.style.top = `${clientY - wrapRect.top}px`;
  }

  function hideTooltip() {
    if (els.tooltip) els.tooltip.hidden = true;
    tooltipPlaceId = null;
  }

  function showPopover(placeId, anchor, moveFocus = true) {
    const place = PLACE.get(placeId);
    if (!place) return;
    hideTooltip();
    state.popoverId = placeId;
    state.popoverAnchor = anchor || null;
    state.popoverOpener = anchor || document.activeElement;
    const category = CATEGORY.get(place.category);
    const isOrigin = state.fromId === placeId;
    const isDestination = state.toId === placeId;
    let flag = '';
    if (isOrigin && isDestination) flag = '起点 · 终点';
    else if (isOrigin) flag = '当前起点';
    else if (isDestination) flag = '当前终点';
    let markup = `<div class="popover__top"><span class="popover__badge">${esc(category ? category.label : '校园地点')}</span>${flag ? `<span class="popover__flag">${esc(flag)}</span>` : ''}<button type="button" class="popover__close" data-pop-action="close" aria-label="关闭地点详情">${icon('close')}</button></div>`;
    markup += `<h3 class="popover__title">${esc(place.title)}</h3>`;
    if (place.fullName && place.fullName !== place.title) markup += `<p class="popover__full">${esc(place.fullName)}</p>`;
    if (place.description) markup += `<p class="popover__desc">${esc(place.description)}</p>`;
    if (place.fact) markup += `<p class="popover__fact">${icon('info')}<span>${esc(place.fact)}</span></p>`;
    markup += `<div class="popover__actions"><button type="button" class="popover__btn popover__btn--origin${isOrigin ? ' is-current' : ''}" data-pop-action="origin" aria-pressed="${isOrigin ? 'true' : 'false'}">${icon('flag')}<span>${isOrigin ? '当前起点' : '设为起点'}</span></button><button type="button" class="popover__btn popover__btn--dest${isDestination ? ' is-current' : ''}" data-pop-action="dest" aria-pressed="${isDestination ? 'true' : 'false'}">${icon('pin')}<span>${isDestination ? '当前终点' : '设为终点'}</span></button></div>`;
    els.popover.className = `poi-popover cat-${place.category}`;
    els.popover.innerHTML = markup;
    els.popover.hidden = false;
    updatePopoverPosition();
    if (moveFocus) {
      const firstAction = $('.popover__btn--origin', els.popover);
      if (firstAction) firstAction.focus({ preventScroll: true });
    }
  }

  function updatePopoverPosition() {
    if (!els.popover || els.popover.hidden || !state.popoverAnchor) return;
    if (!state.popoverAnchor.isConnected) { closePopover(false); return; }
    const wrapRect = els.mapWrap.getBoundingClientRect();
    const anchorRect = state.popoverAnchor.getBoundingClientRect();
    if (anchorRect.width === 0 && anchorRect.height === 0) return;
    const width = els.popover.offsetWidth || 254;
    const height = els.popover.offsetHeight || 220;
    const centerX = anchorRect.left - wrapRect.left + anchorRect.width / 2;
    const centerY = anchorRect.top - wrapRect.top + anchorRect.height / 2;
    let left = clamp(centerX - width / 2, 10, Math.max(10, wrapRect.width - width - 10));
    let top = centerY - height - 36;
    if (top < 10) top = centerY + 36;
    top = clamp(top, 10, Math.max(10, wrapRect.height - height - 10));
    els.popover.style.left = `${Math.round(left)}px`;
    els.popover.style.top = `${Math.round(top)}px`;
  }

  function closePopover(restoreFocus = true) {
    if (!state.popoverId && els.popover.hidden) return;
    const opener = state.popoverOpener;
    state.popoverId = null;
    state.popoverAnchor = null;
    state.popoverOpener = null;
    els.popover.hidden = true;
    if (restoreFocus && opener && opener.isConnected) {
      const style = window.getComputedStyle(opener);
      if (style.display !== 'none' && style.visibility !== 'hidden') {
        try { opener.focus({ preventScroll: true }); } catch (caught) { /* 忽略已失效的 SVG 锚点 */ }
      }
    }
  }

  function handlePopoverAction(action) {
    if (!action) return;
    if (action === 'close') { closePopover(true); return; }
    const place = PLACE.get(state.popoverId);
    if (!place) { closePopover(false); return; }
    const which = action === 'origin' ? 'from' : 'to';
    const key = which === 'from' ? 'fromId' : 'toId';
    const already = state[key] === place.id;
    if (already) {
      closePopover(true);
      setLive(`${place.title}已经是${which === 'from' ? '起点' : '终点'}。`);
      return;
    }
    closePopover(false);
    applyEndpointChoice(which, place.id);
    announceRoute();
    window.requestAnimationFrame(() => {
      if (!els.startNavBtn.disabled) els.startNavBtn.focus({ preventScroll: true });
      else els[which === 'from' ? 'fromField' : 'toField'].focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /* v1.3 实时跟随导航：持续定位、进度推进、偏航重算与相机跟随          */
  /* ------------------------------------------------------------------ */

  function liveErrorMessage(code) {
    const messages = {
      PERMISSION_DENIED: '定位权限未开启，实时跟随已停止。你仍可按步骤手动导航，或到系统设置允许定位后重试。',
      TIMEOUT: '这次定位超时了，实时跟随已暂停。到开阔处后可重试，或切回手动分步导航。',
      UNSUPPORTED: '这台设备暂不支持持续定位，请按步骤手动导航。',
      INSECURE: '当前页面不能使用持续定位，请使用手机 App 或 HTTPS 页面。',
      POSITION_UNAVAILABLE: '暂时收不到 GPS 信号，实时跟随已暂停。可重试，或切回手动分步导航。'
    };
    return messages[code] || messages.POSITION_UNAVAILABLE;
  }

  function parseLivePosition(position) {
    const coords = position && position.coords;
    if (!coords) return null;
    const latitude = Number(coords.latitude);
    const longitude = Number(coords.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
    const rawAccuracy = Number(coords.accuracy);
    const rawHeading = Number(coords.heading);
    const rawSpeed = Number(coords.speed);
    const rawTime = Number(position.timestamp);
    return {
      latitude,
      longitude,
      accuracy: Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? rawAccuracy : null,
      heading: Number.isFinite(rawHeading) && rawHeading >= 0 && rawHeading <= 360 ? rawHeading : null,
      speed: Number.isFinite(rawSpeed) ? rawSpeed : null,
      timestamp: Number.isFinite(rawTime) && rawTime > 0 ? rawTime : Date.now()
    };
  }

  function liveCameraCanFollow() {
    return Boolean(state.navActive && state.live.point && state.live.cameraFollow && LIVE_VIEW_STATUSES.includes(state.live.status));
  }

  function liveVisibleArea() {
    const isNarrow = NARROW_QUERY.matches;
    let availableBottom = state.pane.h;
    if (isNarrow) {
      const sheetRect = els.sidebar.getBoundingClientRect();
      const mapRect = els.mapWrap.getBoundingClientRect();
      const sheetTop = sheetRect.top - mapRect.top;
      if (sheetTop > 120 && sheetTop <= state.pane.h) availableBottom = Math.max(190, sheetTop - 10);
    }
    const topPad = isNarrow ? 64 : 74;
    const bottomPad = isNarrow ? 28 : 34;
    const sidePad = isNarrow ? 26 : 36;
    const areaH = Math.max(90, availableBottom - topPad - bottomPad);
    const areaW = Math.max(90, state.pane.w - sidePad * 2);
    return { areaH, areaW, centerX: sidePad + areaW / 2, centerY: topPad + areaH / 2 };
  }

  function recenterLiveView(options = {}) {
    const point = state.live.point;
    if (!point) return;
    refreshPane();
    const current = scale();
    const desired = options.resetZoom
      ? Math.max(baseScale() * 2.8, 1.95)
      : (Number.isFinite(options.scale) ? options.scale : current);
    const targetScale = clamp(desired, minScale(), maxScale());
    const area = liveVisibleArea();
    const camera = anchoredCamera(point.x, point.y, area.centerX, area.centerY, targetScale);
    state.view = {
      x: camera.x - state.pane.w / targetScale / 2,
      y: camera.y - state.pane.h / targetScale / 2,
      w: state.pane.w / targetScale,
      h: state.pane.h / targetScale
    };
    state.viewMode = 'live';
    applyView();
  }

  function refitNavigationView() {
    if (liveCameraCanFollow()) recenterLiveView();
    else fitStepView();
  }

  function updateFollowMapUi() {
    if (!els.followMapUi) return;
    const live = state.live;
    const show = Boolean(state.navActive && live.point && LIVE_VIEW_STATUSES.includes(live.status));
    els.followMapUi.hidden = !show;
    if (els.followRecenterBtn) {
      els.followRecenterBtn.hidden = !(show && !live.cameraFollow && live.status !== 'rerouting');
    }
    if (!show || !NARROW_QUERY.matches) {
      els.mapWrap.style.removeProperty('--follow-bottom');
      return;
    }
    const sheetRect = els.sidebar.getBoundingClientRect();
    const mapRect = els.mapWrap.getBoundingClientRect();
    if (sheetRect.top > 0 && sheetRect.top < mapRect.bottom) {
      els.mapWrap.style.setProperty('--follow-bottom', `${Math.max(14, Math.round(mapRect.bottom - sheetRect.top + 12))}px`);
    }
  }

  function suspendLiveCamera() {
    suspendOrientationFollow();
    const live = state.live;
    if (!liveCameraCanFollow()) return;
    live.cameraFollow = false;
    live.cameraPausedByUser = true;
    updateFollowMapUi();
    setLive('已暂停地图自动跟随，蓝点和进度仍会更新。点击“回到我的位置”可重新居中。');
  }

  /* ------------------------------------------------------------------ */
  /* 手机朝向跟随：指南针 / 方向传感器 → 地图旋转                    */
  /* ------------------------------------------------------------------ */

  function orientationFailureMessage(code) {
    if (code === 'denied') return '没有获得方向传感器权限。地图已保持北朝上，仍可继续导航。';
    if (code === 'unsupported') return '这台设备或浏览器无法读取手机朝向。地图已保持北朝上，仍可继续导航。';
    return '方向传感器暂时不可用。地图已保持北朝上，仍可继续导航。';
  }

  function classifyOrientationError(error) {
    const code = String((error && (error.code || error.message)) || '').toLowerCase();
    if (/denied|permission|not_authorized/.test(code)) return 'denied';
    if (/unavailable|unsupported|not_implemented|sensor/.test(code)) return 'unsupported';
    return 'error';
  }

  function syncHeadingButton() {
    const button = els.headingBtn;
    if (!button) return;
    const o = state.orientation;
    const enabled = Boolean(state.navActive && o.enabled);
    const paused = enabled && o.gesturePaused;
    let label = '朝向跟随';
    let note = '开启朝向跟随：地图随手机方向旋转，手机前方保持在屏幕上方';
    if (enabled) {
      if (paused) {
        label = '继续朝向跟随';
        note = '朝向跟随已暂停。点此继续让地图随手机朝向转动';
      } else if (o.status === 'requesting' || o.status === 'waiting') {
        label = '读取方向…';
        note = '正在读取手机方向传感器。点此可取消并保持北朝上';
      } else if (o.status === 'active') {
        label = '跟随朝向';
        note = '朝向跟随已开启：手机前方朝上。再点一次切回北朝上';
      } else if (o.status === 'weak') {
        label = '方向信号弱';
        note = '方向精度不足，地图暂时冻结。可远离强磁场后继续，或再点一次切回北朝上';
      } else if (o.status === 'stale') {
        label = '方向已暂停';
        note = '一段时间没有收到方向变化，地图暂时停止旋转。再点一次可切回北朝上';
      }
    } else if (o.status === 'denied') {
      label = '未授权方向';
      note = `${o.error || orientationFailureMessage('denied')} 点此重试`;
    } else if (o.status === 'unsupported') {
      label = '无方向传感器';
      note = `${o.error || orientationFailureMessage('unsupported')} 点此重试`;
    } else if (o.status === 'error') {
      label = '方向暂不可用';
      note = `${o.error || orientationFailureMessage('error')} 点此重试`;
    }
    button.disabled = false;
    button.classList.toggle('is-active', enabled && !paused && ['active', 'weak', 'stale'].includes(o.status));
    button.classList.toggle('is-weak', enabled && !paused && ['weak', 'stale'].includes(o.status));
    button.classList.toggle('is-paused', paused);
    button.classList.toggle('is-error', !enabled && ['denied', 'unsupported', 'error'].includes(o.status));
    button.classList.toggle('is-loading', enabled && ['requesting', 'waiting'].includes(o.status));
    button.setAttribute('aria-pressed', enabled && !paused ? 'true' : 'false');
    button.setAttribute('aria-busy', enabled && ['requesting', 'waiting'].includes(o.status) ? 'true' : 'false');
    button.dataset.orientationStatus = enabled ? o.status : (o.status === 'off' ? 'off' : o.status);
    if (els.headingBtnLabel) els.headingBtnLabel.textContent = label;
    button.title = note;
    button.setAttribute('aria-label', note);
  }

  function stopOrientationResources() {
    orientationSession += 1;
    if (orientationHealthTimer) {
      window.clearInterval(orientationHealthTimer);
      orientationHealthTimer = null;
    }
    if (orientationCleanup) {
      const cleanup = orientationCleanup;
      orientationCleanup = null;
      try { cleanup(); } catch (caught) { /* 插件或浏览器已释放 */ }
    }
    orientationTracker = null;
  }

  function failOrientation(code) {
    stopOrientationResources();
    const o = state.orientation;
    o.enabled = false;
    o.gesturePaused = false;
    o.status = code;
    o.heading = null;
    o.accuracyDeg = null;
    o.error = orientationFailureMessage(code);
    syncHeadingButton();
    scheduleRotationFrame();
    setLive(o.error);
  }

  function disableHeadingFollow(message) {
    stopOrientationResources();
    state.orientation = blankOrientation();
    syncHeadingButton();
    scheduleRotationFrame();
    if (message) setLive(message);
  }

  function clearOrientationForNavigation() {
    stopOrientationResources();
    if (rotationRaf) {
      window.cancelAnimationFrame(rotationRaf);
      rotationRaf = null;
    }
    rotationLastTs = 0;
    state.rotation = 0;
    state.orientation = blankOrientation();
    syncHeadingButton();
    if (els.viewport) applyView();
  }

  function applyOrientationSnapshot(snapshot) {
    const o = state.orientation;
    if (!o.enabled || !snapshot || !snapshot.samples) return;
    const previous = o.status;
    o.status = snapshot.state;
    o.heading = snapshot.heading;
    o.accuracyDeg = snapshot.accuracyDeg;
    if (previous !== o.status) {
      if ((previous === 'requesting' || previous === 'waiting') && o.status === 'active') {
        setLive('朝向跟随已开启：地图会随手机方向转动，手机前方保持在屏幕上方。');
      } else if (o.status === 'weak') {
        setLive('方向信号较弱，地图暂时不转动。请将手机朝前握持，远离强磁场后再试。');
      } else if (o.status === 'stale') {
        setLive('一段时间没有收到方向变化，地图暂时停止转动。请检查方向传感器后继续行走。');
      } else if (o.status === 'active' && (previous === 'weak' || previous === 'stale')) {
        setLive('方向信号已恢复，地图继续随手机朝向转动。');
      }
      syncHeadingButton();
    }
    if (o.status === 'active' && Number.isFinite(o.heading)) scheduleRotationFrame();
  }

  function onOrientationSample(token, sample) {
    if (token !== orientationSession || !state.orientation.enabled || !orientationTracker) return;
    const numericAccuracy = Number(sample && sample.accuracyDeg);
    const snapshot = orientationTracker.push({
      heading: sample ? sample.heading : null,
      accuracyDeg: Number.isFinite(numericAccuracy) && numericAccuracy >= 0 ? numericAccuracy : null,
      usable: Boolean(sample) && sample.usable !== false
    }, Date.now());
    applyOrientationSnapshot(snapshot);
  }

  function beginOrientationWaiting(token) {
    if (token !== orientationSession) return;
    const o = state.orientation;
    if (!o.enabled) return;
    if (o.status === 'requesting') {
      o.status = 'waiting';
      o.startedAt = Date.now();
    }
    if (orientationHealthTimer) window.clearInterval(orientationHealthTimer);
    orientationHealthTimer = window.setInterval(() => {
      if (token !== orientationSession) return;
      const current = state.orientation;
      if (!current.enabled || !orientationTracker) return;
      if (current.status === 'waiting' && Date.now() - current.startedAt > ORIENTATION_WAIT_MS) {
        failOrientation('unsupported');
        return;
      }
      const snapshot = orientationTracker.peek(Date.now());
      if (snapshot.samples) applyOrientationSnapshot(snapshot);
    }, ORIENTATION_HEALTH_MS);
    syncHeadingButton();
  }

  async function startOrientationDriver(token) {
    const o = state.orientation;
    const capacitor = window.Capacitor;
    const native = Boolean(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
    const plugin = native && capacitor.Plugins ? capacitor.Plugins.OrientationGuide : null;
    if (native) {
      if (!plugin || typeof plugin.addListener !== 'function' || typeof plugin.start !== 'function') {
        failOrientation('unsupported');
        return;
      }
      let listener = null;
      try {
        listener = await plugin.addListener('heading', (sample) => onOrientationSample(token, sample));
        if (token !== orientationSession) {
          if (listener && typeof listener.remove === 'function') listener.remove();
          return;
        }
        orientationCleanup = () => {
          try { if (listener && typeof listener.remove === 'function') listener.remove(); } catch (caught) { /* 已释放 */ }
          try { if (typeof plugin.stop === 'function') Promise.resolve(plugin.stop()).catch(() => {}); } catch (caught) { /* 已释放 */ }
        };
        await plugin.start();
        if (token !== orientationSession) {
          const cleanup = orientationCleanup;
          orientationCleanup = null;
          if (cleanup) cleanup();
          return;
        }
        o.source = 'native';
        beginOrientationWaiting(token);
      } catch (error) {
        if (token !== orientationSession) return;
        failOrientation(classifyOrientationError(error));
      }
      return;
    }

    const DeviceOrientation = window.DeviceOrientationEvent;
    if (typeof DeviceOrientation === 'undefined') {
      failOrientation('unsupported');
      return;
    }
    if (typeof DeviceOrientation.requestPermission === 'function') {
      let permission;
      try {
        permission = await DeviceOrientation.requestPermission();
      } catch (error) {
        if (token !== orientationSession) return;
        failOrientation('denied');
        return;
      }
      if (token !== orientationSession) return;
      if (permission !== 'granted') {
        failOrientation('denied');
        return;
      }
    }
    const onAbsolute = (event) => {
      if (token !== orientationSession) return;
      const sample = Compass.fromDeviceOrientation(event, { absoluteEvent: true });
      if (sample) onOrientationSample(token, sample);
    };
    const onOrientation = (event) => {
      if (token !== orientationSession) return;
      const sample = Compass.fromDeviceOrientation(event, { absoluteEvent: event.type === 'deviceorientationabsolute' });
      if (sample) onOrientationSample(token, sample);
    };
    window.addEventListener('deviceorientationabsolute', onAbsolute);
    window.addEventListener('deviceorientation', onOrientation);
    orientationCleanup = () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute);
      window.removeEventListener('deviceorientation', onOrientation);
    };
    o.source = 'web';
    beginOrientationWaiting(token);
  }

  function enableHeadingFollow() {
    if (!state.navActive) return;
    stopOrientationResources();
    state.orientation = blankOrientation();
    const o = state.orientation;
    o.enabled = true;
    o.status = 'requesting';
    o.startedAt = Date.now();
    orientationTracker = Compass.createHeadingTracker({ now: () => Date.now() });
    const token = orientationSession;
    syncHeadingButton();
    setLive('正在请求手机方向传感器。开启后地图会随你面向的方向旋转。');
    startOrientationDriver(token).catch((error) => {
      if (token === orientationSession && state.orientation.enabled) failOrientation(classifyOrientationError(error));
    });
  }

  function toggleHeadingFollow() {
    if (!state.navActive) return;
    const o = state.orientation;
    if (o.enabled) {
      if (o.gesturePaused) {
        o.gesturePaused = false;
        syncHeadingButton();
        scheduleRotationFrame();
        setLive('已继续朝向跟随，地图会随手机方向转动。');
      } else {
        disableHeadingFollow('已切换为北朝上视角，地图恢复固定方向。');
      }
      return;
    }
    enableHeadingFollow();
  }

  function suspendOrientationFollow() {
    const o = state.orientation;
    if (!o.enabled || o.gesturePaused) return;
    o.gesturePaused = true;
    syncHeadingButton();
  }

  function resumeOrientationFollow() {
    const o = state.orientation;
    if (!o.enabled || !o.gesturePaused) return;
    o.gesturePaused = false;
    syncHeadingButton();
    scheduleRotationFrame();
  }

  // 北朝上时，行走箭头沿用原有方向；朝向朝上时，改为“路线方向相对手机朝向”的夹角。
  function liveGuidanceBearing(step) {
    const stepBearing = Number(step && step.bearing);
    const o = state.orientation;
    if (o.enabled && Number.isFinite(o.heading) && Number.isFinite(stepBearing)) {
      return Compass.normalizeHeading(stepBearing - o.heading);
    }
    if (Number.isFinite(state.live.heading)) return state.live.heading;
    return Number.isFinite(stepBearing) ? stepBearing : null;
  }

  function updateLiveGuidanceArrow() {
    const arrow = $('.nav-arrow--turn[data-live-bearing]', els.navPanel);
    if (!arrow) return;
    const stepBearing = Number(arrow.getAttribute('data-live-bearing'));
    if (!Number.isFinite(stepBearing)) return;
    const bearing = liveGuidanceBearing({ bearing: stepBearing });
    if (Number.isFinite(bearing)) arrow.style.setProperty('--bearing', `${fmt(bearing, 1)}deg`);
  }

  function scheduleRotationFrame() {
    if (rotationRaf || !state.navActive) return;
    rotationLastTs = 0;
    rotationRaf = window.requestAnimationFrame(tickMapRotation);
  }

  function tickMapRotation(timestamp) {
    rotationRaf = null;
    if (!state.navActive) {
      rotationLastTs = 0;
      return;
    }
    const o = state.orientation;
    updateLiveGuidanceArrow();
    if (state.live.point && state.location.point) updateLocationView();
    let target = 0;
    if (o.enabled) {
      if (o.gesturePaused) return;
      if (o.status === 'active' && Number.isFinite(o.heading)) target = Compass.rotationForHeading(o.heading);
      else if (o.status === 'weak' || o.status === 'stale') return;
      else target = 0;
    }
    const current = currentRotation();
    const delta = rotationLastTs ? clamp(timestamp - rotationLastTs, 8, 64) : 16.67;
    rotationLastTs = timestamp;
    const alpha = REDUCED.matches ? 1 : (1 - Math.exp(-delta / ROTATION_SMOOTH_MS));
    let next = Compass.approachRotation(current, target, alpha);
    if (Math.abs(Compass.shortestDelta(next, target)) < 0.06) next = target;
    const changed = Math.abs(Compass.shortestDelta(current, next)) > 0.0005;
    if (changed) {
      state.rotation = next;
      if (liveCameraCanFollow()) recenterLiveView();
      else applyView();
    }
    if (Math.abs(Compass.shortestDelta(state.rotation, target)) > 0.06) {
      rotationRaf = window.requestAnimationFrame(tickMapRotation);
    } else {
      rotationLastTs = 0;
    }
  }

  function detachLiveWatch() {
    const live = state.live;
    if (!live) return;
    live.watchSession += 1;
    const id = live.watchId;
    const kind = live.watchKind;
    live.watchId = null;
    live.watchKind = '';
    live.watching = false;
    if (id == null) return;
    if (kind === 'web') {
      try { navigator.geolocation.clearWatch(id); } catch (caught) { /* 浏览器已释放 */ }
    } else if (kind === 'capacitor') {
      const capacitor = window.Capacitor;
      const plugin = capacitor && capacitor.Plugins ? capacitor.Plugins.Geolocation : null;
      if (plugin && typeof plugin.clearWatch === 'function') {
        Promise.resolve(plugin.clearWatch({ id })).catch(() => {});
      }
    }
  }

  function failLiveWatch(caught) {
    const live = state.live;
    if (state.live !== live || !state.navActive || !live.tracker) return;
    const code = normalizeLocationError(caught);
    detachLiveWatch();
    live.status = 'error';
    live.code = code;
    live.errorText = liveErrorMessage(code);
    live.cameraFollow = false;
    renderNavPanel();
    renderLocationLayer();
    updateFollowMapUi();
    setLive(live.errorText);
  }

  function startLiveWatch() {
    const live = state.live;
    if (!state.navActive || !live.tracker) return;
    detachLiveWatch();
    const token = live.watchSession;
    live.watching = true;
    const isCurrent = () => state.navActive && state.live === live && live.watching && token === live.watchSession;
    const onPosition = (position) => { if (isCurrent()) handleLivePosition(position); };
    const onError = (caught) => { if (isCurrent()) failLiveWatch(caught); };
    const capacitor = window.Capacitor;
    const plugin = capacitor && capacitor.Plugins ? capacitor.Plugins.Geolocation : null;
    if (plugin && typeof plugin.watchPosition === 'function') {
      (async () => {
        try {
          let permission = await plugin.checkPermissions();
          if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
            permission = await plugin.requestPermissions();
          }
          if (token !== live.watchSession || !live.watching || !state.navActive || state.live !== live) return;
          if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
            const denied = new Error('位置权限未授予');
            denied.code = 'PERMISSION_DENIED';
            throw denied;
          }
          const id = await plugin.watchPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 }, onPosition, onError);
          if (token !== live.watchSession || !live.watching || !state.navActive || state.live !== live) {
            try { await plugin.clearWatch({ id }); } catch (caught) { /* 已被替换的监听无需清理 */ }
            return;
          }
          live.watchId = id;
          live.watchKind = 'capacitor';
        } catch (caught) {
          if (token === live.watchSession && live.watching && state.navActive && state.live === live) failLiveWatch(caught);
        }
      })();
      return;
    }
    if (!navigator.geolocation) { failLiveWatch({ code: 'UNSUPPORTED' }); return; }
    if (window.isSecureContext === false) { failLiveWatch({ code: 'INSECURE' }); return; }
    try {
      const id = navigator.geolocation.watchPosition(onPosition, onError, { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 });
      if (token !== live.watchSession || !live.watching || state.live !== live) {
        try { navigator.geolocation.clearWatch(id); } catch (caught) { /* 已被替换 */ }
        return;
      }
      live.watchId = id;
      live.watchKind = 'web';
    } catch (caught) {
      failLiveWatch(caught);
    }
  }

  function beginLiveFromPlannedLocation() {
    const live = state.live;
    const route = state.route;
    if (!state.navActive || !route || !route.fromCurrentLocation || state.fromMode !== 'location'
      || state.location.status !== 'located' || !state.location.point) return false;
    // 实时跟随使用底部 HUD，收起定位卡片，避免在手机上盖住当前指引。
    state.locationCollapsed = true;
    updateLocationUi();
    live.point = { x: state.location.point.x, y: state.location.point.y };
    live.accuracy = state.location.accuracy;
    live.raw = state.location.raw ? { ...state.location.raw } : null;
    live.heading = Number.isFinite(Number(state.location.heading)) ? Number(state.location.heading) : null;
    live.startedAt = Date.now();
    live.errorText = '';
    live.code = '';
    live.nearNotified = false;
    live.cameraFollow = true;
    live.cameraPausedByUser = false;
    live.tracker = Follow.createTracker(route, fullRoutePoints());
    live.result = live.tracker.snapshot();
    live.status = live.result.quality === 'weak' ? 'weak' : 'following';
    state.navIndex = clamp(live.result.stepIndex, 0, Math.max(0, route.steps.length - 1));
    guideDirector = Voice.createReminderDirector(route, { index: state.navIndex, preAnnounceNext: true });
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    renderLocationLayer();
    updateFollowMapUi();
    recenterLiveView({ resetZoom: true });
    startLiveWatch();
    guideReminders.announce(Voice.startCue(PLACE.get(state.toId).title, firstGuideStep(route, state.navIndex)));
    setLive(`实时跟随已开启，正从你的位置前往${PLACE.get(state.toId).title}。`);
    return true;
  }

  function resumeLiveFollowing() {
    const live = state.live;
    if (!state.navActive || !live.tracker || !live.point) return;
    live.status = 'following';
    live.code = '';
    live.errorText = '';
    live.cameraFollow = true;
    live.cameraPausedByUser = false;
    renderNavPanel();
    renderLocationLayer();
    updateFollowMapUi();
    recenterLiveView();
    startLiveWatch();
    guideReminders.announce(Voice.resumeCue(firstGuideStep(state.route, state.navIndex) || currentStep()));
    setLive('继续实时跟随，蓝点会随着你的位置更新。');
  }

  function pauseLiveFollowing() {
    const live = state.live;
    if (!state.navActive || !live.tracker || !['following', 'weak'].includes(live.status)) return;
    detachLiveWatch();
    live.status = 'paused';
    live.errorText = '';
    guideReminders.stop();
    renderNavPanel();
    renderLocationLayer();
    updateFollowMapUi();
    setLive('已暂停实时跟随。位置不会更新，可以继续按步骤手动导航。');
  }

  function fallbackToManual() {
    if (!state.navActive) return;
    guideReminders.stop();
    guideDirector = null;
    detachLiveWatch();
    state.live = blankLive();
    state.navIndex = clamp(state.navIndex, 0, Math.max(0, (state.route ? state.route.steps.length : 1) - 1));
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    renderLocationLayer();
    updateFollowMapUi();
    fitStepView();
    setLive('已切回手动分步导航，用“上一步 / 下一步”继续。');
  }

  function arriveLiveFollowing() {
    const live = state.live;
    const route = state.route;
    if (!route) return;
    live.status = 'arrived';
    live.cameraFollow = true;
    live.cameraPausedByUser = false;
    detachLiveWatch();
    state.navIndex = route.steps.length - 1;
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    renderLocationLayer();
    recenterLiveView();
    updateFollowMapUi();
    const destination = PLACE.get(state.toId).title;
    guideDirector = null;
    guideReminders.announce(Voice.arrivedCue(destination));
    setLive(`已到达${destination}附近，实时跟随结束。可以点击完成导航。`);
  }

  function rerouteLive() {
    const live = state.live;
    if (!state.navActive || !live.tracker || !live.point) return;
    live.status = 'rerouting';
    live.errorText = '';
    guideReminders.stop();
    renderNavPanel();
    updateFollowMapUi();
    setLive('检测到你偏离了原路线，正在从当前位置重新规划。');
    try {
      const nextRoute = Nav.planRouteFromPoint(live.point, state.toId, state.modeId);
      if (!nextRoute || nextRoute.samePlace || !nextRoute.steps || !nextRoute.steps.length) throw new Error('no route');
      const nextCompare = typeof Nav.compareModesFromPoint === 'function'
        ? (Nav.compareModesFromPoint(live.point, state.toId) || [])
        : [];
      state.fromMode = 'location';
      state.location = {
        ...state.location,
        status: 'located',
        point: { x: live.point.x, y: live.point.y },
        raw: live.raw ? { ...live.raw } : null,
        accuracy: live.accuracy,
        timestamp: live.lastFixAt || Date.now(),
        heading: live.heading
      };
      state.route = nextRoute;
      state.compare = nextCompare;
      state.error = null;
      state.navIndex = 0;
      live.tracker.resetRoute(nextRoute, fullRoutePoints());
      live.result = live.tracker.snapshot();
      live.reroutes += 1;
      live.nearNotified = false;
      live.status = live.result.quality === 'weak' ? 'weak' : 'following';
      live.errorText = '';
      guideDirector = Voice.createReminderDirector(nextRoute, { index: 0, preAnnounceNext: true });
      syncEndpointLabels();
      updateEndpointHighlights();
      renderPins();
      renderRouteLayer();
      renderResult();
      updateStartButton();
      updateLocationUi();
      renderNavPanel();
      renderLocationLayer();
      recenterLiveView();
      updateFollowMapUi();
      guideReminders.announce(Voice.reroutedCue(firstGuideStep(nextRoute, 0)));
      setLive('已从当前位置重新规划路线，继续实时跟随。');
    } catch (caught) {
      guideDirector = null;
      live.status = 'error';
      live.code = 'POSITION_UNAVAILABLE';
      live.errorText = '暂时无法从当前位置重新规划路线。你仍可按步骤手动继续。';
      detachLiveWatch();
      renderNavPanel();
      renderLocationLayer();
      updateFollowMapUi();
      setLive(live.errorText);
    }
  }

  function handleLivePosition(position) {
    const live = state.live;
    if (state.live !== live || !state.navActive || !live.watching || !live.tracker
      || !['following', 'weak'].includes(live.status)) return;
    const parsed = parseLivePosition(position);
    if (!parsed) return;
    const detected = detectCampusAt(parsed.latitude, parsed.longitude);
    if (!detected.campus || detected.campus !== CAMPUS) {
      const elsewhere = detected.campus && detected.campus !== CAMPUS;
      live.status = 'error';
      live.code = elsewhere ? 'OUTSIDE_CAMPUS' : 'OUTSIDE_CAMPUS';
      live.errorText = elsewhere
        ? `定位显示你在${CAMPUS_LABELS[detected.campus]}，已离开当前${CAMPUS_LABELS[CAMPUS]}导航范围。请结束导航后切换校区。`
        : '定位已离开已收录的校园范围，实时跟随已暂停。仍可按步骤手动继续。';
      live.cameraFollow = false;
      detachLiveWatch();
      renderNavPanel();
      renderLocationLayer();
      updateFollowMapUi();
      setLive(live.errorText);
      return;
    }
    live.point = { x: detected.point.x, y: detected.point.y };
    live.accuracy = parsed.accuracy;
    live.raw = { latitude: parsed.latitude, longitude: parsed.longitude, accuracy: parsed.accuracy };
    live.lastFixAt = Date.now();
    const result = live.tracker.update({
      x: live.point.x,
      y: live.point.y,
      accuracy: parsed.accuracy == null ? 50 : parsed.accuracy,
      heading: parsed.heading,
      timestamp: parsed.timestamp
    });
    if (!result.accepted) return;
    live.result = result;
    if (Number.isFinite(Number(result.heading))) live.heading = Number(result.heading);
    state.location.accuracy = parsed.accuracy;
    state.location.raw = { ...live.raw };
    state.location.timestamp = parsed.timestamp;
    state.location.heading = live.heading;
    if (result.needsReroute) {
      rerouteLive();
      return;
    }
    if (result.arrived) {
      arriveLiveFollowing();
      return;
    }
    live.status = result.weak || result.quality === 'weak' ? 'weak' : 'following';
    const maxAutoIndex = Math.max(0, state.route.steps.length - 2);
    if (result.stepIndex > state.navIndex && state.navIndex < state.route.steps.length - 1) {
      const nextIndex = Math.min(result.stepIndex, maxAutoIndex);
      if (nextIndex > state.navIndex) {
        state.navIndex = nextIndex;
        renderRouteLayer();
        renderPins();
        const step = currentStep();
        if (step) setLive(`已自动切换到第 ${nextIndex + 1} 步：${step.title}。${stepDetail(step)}`);
      }
    }
    if (result.near && !live.nearNotified) {
      live.nearNotified = true;
      setLive(`已接近${PLACE.get(state.toId).title}，请留意终点。`);
    }
    if (guideDirector) {
      const cues = guideDirector.evaluate(result, {
        stepIndex: state.navIndex,
        destination: PLACE.get(state.toId).title
      });
      announceGuideCues(cues);
    }
    renderLocationLayer();
    renderNavPanel();
    if (liveCameraCanFollow()) recenterLiveView();
    updateFollowMapUi();
  }

  async function acquireLiveFromHere() {
    const live = state.live;
    if (!state.navActive || !state.route) return;
    guideReminders.stop();
    guideDirector = null;
    live.status = 'acquiring';
    live.errorText = '';
    live.code = '';
    live.cameraFollow = true;
    renderNavPanel();
    setLive('正在获取当前位置，准备开启实时跟随。');
    let position;
    try {
      position = await requestCurrentPosition({ fresh: true });
    } catch (caught) {
      if (state.live !== live || !state.navActive || live.status !== 'acquiring') return;
      live.status = 'off';
      live.errorText = liveErrorMessage(normalizeLocationError(caught));
      renderNavPanel();
      setLive(live.errorText);
      return;
    }
    if (state.live !== live || !state.navActive || live.status !== 'acquiring') return;
    const parsed = parseLivePosition(position);
    if (!parsed) {
      live.status = 'off';
      live.errorText = '返回的位置数据无效，暂时不能开启实时跟随，仍可按步骤手动导航。';
      renderNavPanel();
      return;
    }
    const detected = detectCampusAt(parsed.latitude, parsed.longitude);
    if (!detected.campus || detected.campus !== CAMPUS) {
      live.status = 'off';
      live.errorText = detected.campus && detected.campus !== CAMPUS
        ? `定位显示你在${CAMPUS_LABELS[detected.campus]}，请先结束导航并切换到对应校区。`
        : '当前位置不在已收录的校园范围内，暂时不能开启实时跟随。仍可按步骤手动导航。';
      renderNavPanel();
      setLive(live.errorText);
      return;
    }
    live.point = { x: detected.point.x, y: detected.point.y };
    live.accuracy = parsed.accuracy;
    live.heading = parsed.heading;
    live.raw = { latitude: parsed.latitude, longitude: parsed.longitude, accuracy: parsed.accuracy };
    live.startedAt = Date.now();
    live.lastFixAt = Date.now();
    state.fromMode = 'location';
    state.locationCollapsed = true;
    state.location = {
      ...blankLocation(),
      status: 'located',
      point: { ...live.point },
      raw: { ...live.raw },
      accuracy: parsed.accuracy,
      timestamp: parsed.timestamp,
      heading: parsed.heading
    };
    state.navIndex = 0;
    computeRoute({ fit: null });
    if (!state.route || state.error || state.route.samePlace) {
      live.status = 'off';
      live.errorText = '从当前位置暂时无法规划步行路线，已保留原本的分步导航。';
      state.fromMode = 'place';
      computeRoute({ fit: null });
      renderNavPanel();
      setLive(live.errorText);
      return;
    }
    live.tracker = Follow.createTracker(state.route, fullRoutePoints());
    live.result = live.tracker.snapshot();
    live.status = live.result.quality === 'weak' ? 'weak' : 'following';
    live.errorText = '';
    live.code = '';
    live.reroutes = 0;
    live.nearNotified = false;
    live.cameraFollow = true;
    live.cameraPausedByUser = false;
    guideDirector = Voice.createReminderDirector(state.route, { index: 0, preAnnounceNext: true });
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    renderLocationLayer();
    updateFollowMapUi();
    recenterLiveView({ resetZoom: true });
    startLiveWatch();
    guideReminders.announce(Voice.startCue(PLACE.get(state.toId).title, firstGuideStep(state.route, 0)));
    setLive(`实时跟随已开启，已从你的位置重新规划到${PLACE.get(state.toId).title}。`);
  }

  function startLiveFollowing() {
    if (!state.navActive || !state.route) return;
    const live = state.live;
    if (LIVE_ACTIVE_STATUSES.includes(live.status) || live.status === 'acquiring' || live.status === 'arrived') return;
    if (live.tracker && live.point && state.route.fromCurrentLocation) {
      resumeLiveFollowing();
      return;
    }
    if (state.route.fromCurrentLocation && state.location.status === 'located' && state.location.point) {
      beginLiveFromPlannedLocation();
      return;
    }
    acquireLiveFromHere();
  }

  function commitLiveSession() {
    const live = state.live;
    const hasLive = Boolean(live.tracker && live.point && LIVE_VIEW_STATUSES.includes(live.status));
    if (hasLive) {
      state.location = {
        ...blankLocation(),
        status: 'located',
        point: { x: live.point.x, y: live.point.y },
        raw: live.raw ? { ...live.raw } : null,
        accuracy: live.accuracy,
        timestamp: live.lastFixAt || Date.now(),
        heading: live.heading
      };
      state.fromMode = 'location';
      state.locationRequestId += 1;
    }
    detachLiveWatch();
    state.live = blankLive();
    updateFollowMapUi();
    return hasLive;
  }

  /* ------------------------------------------------------------------ */
  /* 第一人称分段导航                                                    */
  /* ------------------------------------------------------------------ */

  function currentStep() {
    return state.route && state.route.steps ? state.route.steps[state.navIndex] : null;
  }

  function endNavigationState() {
    window.clearTimeout(navRefitTimer);
    guideReminders.stop();
    guideDirector = null;
    detachLiveWatch();
    if (state.live.watching || state.live.tracker) state.live = blankLive();
    updateFollowMapUi();
    state.navActive = false;
    clearOrientationForNavigation();
    state.navIndex = 0;
    resetMapGestures();
    els.app.classList.remove('is-navigating');
    document.body.classList.remove('nav-lock');
    els.planView.hidden = false;
    els.navPanel.hidden = true;
    stopFlowAnimation();
  }

  function exitNavigation(options = {}) {
    if (!state.navActive) return;
    const hadLive = commitLiveSession();
    endNavigationState();
    refreshPane();
    if (hadLive && state.fromMode === 'location' && state.location.status === 'located') {
      computeRoute({ fit: null });
    }
    renderPins();
    renderRouteLayer();
    renderLocationLayer();
    renderNavSurfaceIfNeeded();
    fitRouteView();
    if (options.restoreFocus !== false) {
      window.requestAnimationFrame(() => els.startNavBtn.focus({ preventScroll: true }));
    }
    setLive('已结束导航，回到路线规划。');
  }

  function renderNavSurfaceIfNeeded() {
    // 占位函数：地图以外的导航界面在进入或切步时渲染。
  }

  function nextInstructionMeta(nextStep) {
    if (!nextStep) return '';
    return `${formatDistance(nextStep.distance || 0)}${nextStep.type === 'arrive' ? ' · 到达目的地前' : ''}`;
  }

  function liveStatusLabel(status) {
    return ({
      following: '实时跟随中',
      weak: '定位信号较弱',
      rerouting: '正在重新规划',
      paused: '已暂停',
      arrived: '已到达',
      error: '需要处理'
    })[status] || '实时跟随';
  }

  function liveEtaText(result) {
    if (!result) return '';
    if (result.remainingMinutes <= 0 || result.remaining <= 0.05) return '即将到达';
    return `约 ${result.remainingMinutes} 分钟`;
  }

  function liveHintText(live) {
    if (live.errorText) return live.errorText;
    if (live.status === 'weak') return '当前定位精度较低，蓝点仅供参考，暂不推进步骤或触发偏航重算。请到开阔处稍候。';
    if (live.status === 'rerouting') return '检测到你偏离了原路线，正从当前位置重新规划。';
    if (live.status === 'paused') return '位置更新已暂停。可以继续跟随，或切回手动分步导航。';
    if (live.status === 'arrived') return '已到达终点附近，地图跟随结束。';
    if (live.cameraPausedByUser) return '地图自动居中已暂停，蓝点和进度仍会更新。点击地图上的“回到我的位置”可恢复。';
    return '跟着蓝点走，进度会自动更新。拖动或缩放地图会暂停自动居中。';
  }

  function renderLiveNavPanel(route, step) {
    const live = state.live;
    const result = live.result || {};
    const total = route.steps.length;
    const index = state.navIndex;
    const nextStep = route.steps[index + 1] || null;
    const isArrived = live.status === 'arrived' || Boolean(result.arrived);
    const percent = clamp(Math.round((isArrived ? 1 : (Number(result.ratio) || 0)) * 100), 0, 100);
    const remaining = isArrived ? 0 : Math.max(0, Number(result.remaining) || 0);
    const accuracy = Number(live.accuracy);
    const accuracyText = Number.isFinite(accuracy) && accuracy > 0 ? `定位精度约 ±${Math.round(accuracy)} m` : '正在确认定位精度';
    const stateClass = esc(live.status || 'following');
    const arrowClass = step.type === 'depart'
      ? 'nav-arrow nav-arrow--depart'
      : (step.type === 'finish' || step.type === 'arrive' ? 'nav-arrow nav-arrow--finish' : 'nav-arrow nav-arrow--turn');
    const mainIcon = step.type === 'depart' || step.type === 'finish' ? 'flag' : (step.type === 'arrive' ? 'pin' : 'up');
    const turnBearing = step.type === 'walk' ? liveGuidanceBearing(step) : null;
    const arrowStyle = Number.isFinite(turnBearing)
      ? ` data-live-bearing="${fmt(Number(step.bearing) || 0, 1)}" style="--bearing:${fmt(turnBearing, 1)}deg"`
      : '';
    const eyebrow = isArrived ? '抵达目的地' : ({ depart: '准备出发', arrive: '即将到达', finish: '抵达目的地' }[step.type] || '实时跟随 · 沿途前行');
    let nextCard;
    if (isArrived) {
      nextCard = `<div class="nav-next-card nav-next-card--finish"><span class="nav-next-card__label">${icon('flag')}终点</span><strong class="nav-next-card__title">${esc(PLACE.get(state.toId).title)}</strong><span class="nav-next-card__meta">本次步行已到达终点附近</span></div>`;
    } else if (nextStep) {
      nextCard = `<div class="nav-next-card"><span class="nav-next-card__label">${icon('route')}下一步</span><strong class="nav-next-card__title">${esc(nextStep.title)}</strong><span class="nav-next-card__meta">${esc(nextInstructionMeta(nextStep))}</span></div>`;
    } else {
      nextCard = `<div class="nav-next-card nav-next-card--finish"><span class="nav-next-card__label">${icon('flag')}终点</span><strong class="nav-next-card__title">${esc(PLACE.get(state.toId).title)}</strong><span class="nav-next-card__meta">继续跟随，留意终点</span></div>`;
    }
    let primary;
    if (isArrived) {
      primary = `<button type="button" class="nav-btn nav-btn--primary nav-btn--finish" id="navNextBtn">${icon('check')}<span>完成导航</span></button>`;
    } else if (live.status === 'paused' || live.status === 'error') {
      primary = `<button type="button" class="live-action live-action--primary" data-live-action="resume">${icon('locate')}<span>${live.status === 'error' ? '重试跟随' : '继续跟随'}</span></button>`;
    } else if (live.status === 'rerouting') {
      primary = `<button type="button" class="live-action live-action--primary" disabled>${icon('route')}<span>正在重新规划…</span></button>`;
    } else {
      primary = `<button type="button" class="live-action live-action--primary" data-live-action="pause">${icon('pause')}<span>暂停跟随</span></button>`;
    }
    const secondary = isArrived ? '' : `<button type="button" class="live-action" data-live-action="fallback">${icon('route')}<span>切回手动</span></button>`;
    const reroutes = live.reroutes > 0 ? `<span class="live-hud__reroutes">已重规划 ${live.reroutes} 次</span>` : '';
    let markup = `<div class="nav-top"><div class="nav-brand"><span class="nav-brand__mark" aria-hidden="true">${icon('route')}</span><div class="nav-brand__text"><span class="nav-brand__name">首义行</span><span class="nav-brand__sub">实时跟随</span></div></div><button type="button" class="nav-exit" id="navExitBtn">${icon('close')}<span>退出导航</span></button></div>`;
    markup += `<div class="live-hud live-hud--${stateClass}"><div class="live-hud__head"><span class="live-hud__signal"><i aria-hidden="true"></i>${esc(liveStatusLabel(live.status))}</span><span class="live-hud__accuracy">${esc(accuracyText)}</span>${reroutes}</div>`
      + `<div class="live-hud__metrics"><div class="live-hud__metric"><span>${isArrived ? '已到达终点附近' : '距离终点'}</span><strong>${isArrived ? '到达' : esc(formatDistance(remaining))}</strong><small>${esc(isArrived ? '本次实时跟随结束' : liveEtaText(result))}</small></div><div class="live-hud__metric"><span>路线进度</span><strong>${percent}%</strong><small>第 ${index + 1} / ${total} 步</small></div></div>`
      + `<div class="live-hud__meter" role="progressbar" aria-label="实时路线进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div><p class="live-hud__hint">${icon('info')}<span>${esc(liveHintText(live))}</span></p>${isArrived ? '' : guideToggleMarkup()}</div>`;
    markup += `<div class="nav-step nav-step--live"><div class="${arrowClass}"${arrowStyle} aria-hidden="true">${icon(mainIcon)}</div><div class="nav-instruction"><span class="nav-eyebrow">${esc(eyebrow)}</span><h2>${esc(step.title)}</h2><p class="nav-detail">${esc(stepDetail(step))}</p></div>${nextCard}<div class="live-actions">${primary}${secondary}</div></div>`;
    els.navPanel.classList.remove('has-live-cta');
    els.navPanel.innerHTML = markup;
    updateFollowMapUi();
  }

  function renderNavPanel() {
    const route = state.route;
    const step = currentStep();
    if (!route || !step) return;
    if (state.live.tracker && state.live.result && route.fromCurrentLocation) {
      renderLiveNavPanel(route, step);
      return;
    }
    const steps = route.steps;
    const total = steps.length;
    const index = state.navIndex;
    const percent = clamp(Math.round((step.endM / Math.max(0.01, route.distance)) * 100), 0, 100);
    const nextStep = steps[index + 1] || null;
    const isFinish = step.type === 'finish';
    const isLast = index >= total - 1;
    const eyebrow = { depart: '准备出发', arrive: '即将到达', finish: '抵达目的地' }[step.type] || (step.shade >= 0.62 ? '树荫路段 · 沿途前行' : '沿途前行');
    let arrowClass;
    if (step.type === 'depart') arrowClass = 'nav-arrow nav-arrow--depart';
    else if (step.type === 'finish' || step.type === 'arrive') arrowClass = 'nav-arrow nav-arrow--finish';
    else arrowClass = 'nav-arrow nav-arrow--turn';
    const arrowStyle = step.type === 'walk' && Number.isFinite(step.bearing) ? ` style="--bearing:${fmt(step.bearing, 1)}deg"` : '';
    const mainIcon = step.type === 'depart' || step.type === 'finish' ? 'flag' : (step.type === 'arrive' ? 'pin' : 'up');
    const ticks = steps.map((_, tickIndex) => `<i class="nav-progress__tick${tickIndex < index ? ' is-done' : (tickIndex === index ? ' is-current' : '')}"></i>`).join('');
    let nextCard;
    if (nextStep) {
      nextCard = `<div class="nav-next-card"><span class="nav-next-card__label">${icon('route')}下一步</span><strong class="nav-next-card__title">${esc(nextStep.title)}</strong><span class="nav-next-card__meta">${esc(nextInstructionMeta(nextStep))}</span></div>`;
    } else {
      nextCard = `<div class="nav-next-card nav-next-card--finish"><span class="nav-next-card__label">${icon('flag')}终点</span><strong class="nav-next-card__title">${esc(PLACE.get(state.toId).title)}</strong><span class="nav-next-card__meta">步行即将完成</span></div>`;
    }
    const primaryLabel = isFinish ? '完成导航' : '下一步';
    const primaryIcon = isFinish ? 'check' : 'right';
    let markup = `<div class="nav-top"><div class="nav-brand"><span class="nav-brand__mark" aria-hidden="true">${icon('route')}</span><div class="nav-brand__text"><span class="nav-brand__name">首义行</span><span class="nav-brand__sub">步行导航</span></div></div><button type="button" class="nav-exit" id="navExitBtn">${icon('close')}<span>退出导航</span></button></div>`;
    markup += `<div class="nav-progress"><div class="nav-progress__row"><span>第 ${index + 1} 步 / 共 ${total} 步</span><b>${percent}%</b></div><div class="nav-progress__track"><div class="nav-progress__fill" style="width:${percent}%"></div></div><div class="nav-progress__ticks" aria-hidden="true">${ticks}</div></div>`;
    const live = state.live;
    const acquiring = live.status === 'acquiring';
    const liveLabel = acquiring ? '正在开启实时跟随…' : (live.errorText ? '重试实时跟随' : '实时跟随');
    const liveNote = live.errorText || (acquiring ? '正在获取当前位置与精度，请稍候。' : '持续定位，自动推进步骤；偏离路线会提示并重算。');
    markup += `<button type="button" class="live-cta" id="liveStartBtn"${acquiring ? ' disabled' : ''}>${icon('locate')}<span class="live-cta__text"><strong>${esc(liveLabel)}</strong><small>${esc(liveNote)}</small></span>${icon('right')}</button>`;
    markup += `<div class="nav-step"><div class="${arrowClass}"${arrowStyle} aria-hidden="true">${icon(mainIcon)}</div><div class="nav-instruction"><span class="nav-eyebrow">${esc(eyebrow)}</span><h2>${esc(step.title)}</h2><p class="nav-detail">${esc(stepDetail(step))}</p></div>${nextCard}<div class="nav-actions"><button type="button" class="nav-btn" id="navPrevBtn"${index === 0 ? ' disabled' : ''}>${icon('arrow-left')}<span>上一步</span></button><button type="button" class="nav-btn nav-btn--primary${isFinish ? ' nav-btn--finish' : ''}" id="navNextBtn">${icon(primaryIcon)}<span>${primaryLabel}</span></button></div><p class="nav-footnote">${icon('info')}<span>导航按步行分段指引，请以现场道路与通行提示为准。</span></p></div>`;
    els.navPanel.classList.add('has-live-cta');
    els.navPanel.innerHTML = markup;
    updateFollowMapUi();
  }

  function goToStep(index) {
    if (!state.route) return;
    const nextIndex = clamp(index, 0, state.route.steps.length - 1);
    state.navIndex = nextIndex;
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    fitStepView();
    const step = currentStep();
    if (step) setLive(`第 ${nextIndex + 1} 步，共 ${state.route.steps.length} 步：${step.title}。${stepDetail(step)}`);
    window.requestAnimationFrame(() => {
      const primary = $('#navNextBtn', els.navPanel);
      if (primary) primary.focus({ preventScroll: true });
    });
  }

  function enterNavigation(stepIndex = 0) {
    if (!state.route || state.route.samePlace || state.error || !state.route.steps || !state.route.steps.length) return;
    closePopover(false);
    guideReminders.stop();
    guideDirector = null;
    detachLiveWatch();
    state.live = blankLive();
    clearOrientationForNavigation();
    state.navActive = true;
    state.navIndex = clamp(stepIndex, 0, state.route.steps.length - 1);
    state.expanded = false;
    els.app.classList.add('is-navigating');
    document.body.classList.add('nav-lock');
    els.planView.hidden = true;
    els.navPanel.hidden = false;
    refreshPane();
    renderNavPanel();
    renderRouteLayer();
    renderPins();
    renderLocationLayer();
    refitNavigationView();
    const step = currentStep();
    if (step) setLive(`开始导航。第 ${state.navIndex + 1} 步，共 ${state.route.steps.length} 步：${step.title}。${stepDetail(step)}`);
    window.requestAnimationFrame(() => {
      refitNavigationView();
      const primary = $('#navNextBtn', els.navPanel);
      if (primary) primary.focus({ preventScroll: true });
    });
    window.clearTimeout(navRefitTimer);
    navRefitTimer = window.setTimeout(() => { if (state.navActive) refitNavigationView(); updateFollowMapUi(); }, 390);
  }

  /* ------------------------------------------------------------------ */
  /* 地图拖动、缩放与事件委托                                            */
  /* ------------------------------------------------------------------ */

  function svgTargetPlace(target) {
    if (!(target instanceof Element)) return null;
    const hit = target.closest('.poi-marker, .pin-group, .building.is-place');
    if (!hit) return null;
    let placeId = hit.getAttribute('data-place-id');
    if (!placeId) {
      const buildingId = hit.getAttribute('data-building-id');
      const place = buildingId ? PLACE_BY_BUILDING.get(buildingId) : null;
      placeId = place ? place.id : null;
    }
    return placeId && PLACE.has(placeId) ? { placeId, hit } : null;
  }

  function onSvgPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    const onPlace = Boolean(target && target.closest('.poi-marker, .pin-group, .building.is-place'));
    // 鼠标保留原行为：按下地点即留给 click；触摸时仍记录第一指，
    // 这样一指落在地点上、另一指随后落下也能立刻进入双指缩放。
    if (onPlace && event.pointerType === 'mouse') return;
    if (mapPointers.has(event.pointerId)) return;
    const firstPointer = mapPointers.size === 1 ? mapPointers.values().next().value : null;
    if (mapPointers.size && (!firstPointer || firstPointer.pointerType !== 'touch' || event.pointerType !== 'touch')) return;
    mapPointers.set(event.pointerId, {
      pointerId: event.pointerId,
      pointerType: event.pointerType || 'mouse',
      clientX: event.clientX,
      clientY: event.clientY
    });
    try { els.svg.setPointerCapture(event.pointerId); } catch (caught) { /* 忽略不支持的指针 */ }
    if (mapPointers.size === 2) {
      beginPinchGesture();
      return;
    }
    state.drag = {
      pointerId: event.pointerId,
      pointerType: event.pointerType || 'mouse',
      startX: event.clientX,
      startY: event.clientY,
      viewX: state.view.x,
      viewY: state.view.y,
      rotation: currentRotation(),
      moved: false
    };
  }

  function beginPinchGesture() {
    const points = Array.from(mapPointers.values());
    if (points.length !== 2) return;
    refreshPane();
    const rect = els.mapWrap.getBoundingClientRect();
    const a = { x: points[0].clientX - rect.left, y: points[0].clientY - rect.top };
    const b = { x: points[1].clientX - rect.left, y: points[1].clientY - rect.top };
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const basePinchScale = scale();
    const rotation = currentRotation();
    // 记下双指中点下的同一世界坐标；之后不论放大、缩小还是双指一起平移，
    // 都让这个点贴着新的中点，画面就不会在指缝间滑动。
    const offset = rotateVector(midX - state.pane.w / 2, midY - state.pane.h / 2, -rotation);
    const camera = cameraCenter();
    pinchState = {
      baseScale: basePinchScale,
      rotation,
      startDistance: Math.max(distance, 12),
      anchorX: camera.x + offset.x / basePinchScale,
      anchorY: camera.y + offset.y / basePinchScale
    };
    state.drag = null;
    els.mapWrap.classList.remove('is-dragging');
    els.mapWrap.classList.add('is-pinching');
    suppressMapClickUntil = performance.now() + 500;
    hideTooltip();
    closePopover(false);
    // 双指操作等同于轻拖地图：立刻停住实时跟随和朝向旋转，不在手势中抢回相机。
    suspendLiveCamera();
  }

  function updatePinchGesture() {
    if (!pinchState || mapPointers.size !== 2) return;
    const points = Array.from(mapPointers.values());
    const rect = els.mapWrap.getBoundingClientRect();
    const a = { x: points[0].clientX - rect.left, y: points[0].clientY - rect.top };
    const b = { x: points[1].clientX - rect.left, y: points[1].clientY - rect.top };
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    if (distance < 0.5) return;
    const targetScale = clamp(pinchState.baseScale * distance / pinchState.startDistance, minScale(), maxScale());
    const nextW = state.pane.w / targetScale;
    const nextH = state.pane.h / targetScale;
    const nextCamera = anchoredCamera(
      pinchState.anchorX, pinchState.anchorY,
      (a.x + b.x) / 2, (a.y + b.y) / 2,
      targetScale, pinchState.rotation
    );
    state.view = { x: nextCamera.x - nextW / 2, y: nextCamera.y - nextH / 2, w: nextW, h: nextH };
    state.viewMode = 'free';
    applyView();
    showZoomStatus(1200);
    suppressMapClickUntil = performance.now() + 500;
  }

  function finishPinchGesture(remainingId = null) {
    pinchState = null;
    els.mapWrap.classList.remove('is-pinching');
    if (remainingId != null && mapPointers.has(remainingId)) {
      // 先抬起一指时不结束手势：剩下那指从当前位置无缝继续拖动。
      const remaining = mapPointers.get(remainingId);
      state.drag = {
        pointerId: remaining.pointerId,
        pointerType: remaining.pointerType,
        startX: remaining.clientX,
        startY: remaining.clientY,
        viewX: state.view.x,
        viewY: state.view.y,
        rotation: currentRotation(),
        moved: false
      };
    } else {
      state.drag = null;
    }
  }

  function resetMapGestures(suppressClick = false) {
    for (const pointerId of mapPointers.keys()) {
      try { els.svg.releasePointerCapture(pointerId); } catch (caught) { /* 忽略已结束的指针 */ }
    }
    mapPointers.clear();
    pinchState = null;
    state.drag = null;
    els.mapWrap.classList.remove('is-dragging', 'is-pinching');
    if (suppressClick) suppressMapClickUntil = performance.now() + 500;
  }

  function onSvgPointerMove(event) {
    const tracked = mapPointers.get(event.pointerId);
    if (tracked) {
      tracked.clientX = event.clientX;
      tracked.clientY = event.clientY;
    }
    if (pinchState) {
      if (tracked) updatePinchGesture();
      return;
    }
    if (state.drag) {
      if (event.pointerId !== state.drag.pointerId) return;
      const dx = event.clientX - state.drag.startX;
      const dy = event.clientY - state.drag.startY;
      if (!state.drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (!state.drag.moved) {
        // 停住此刻仍在过渡的旋转，再从当前的相机位置开始拖，避免一上手就跳一下。
        suspendLiveCamera();
        state.drag.viewX = state.view.x;
        state.drag.viewY = state.view.y;
        state.drag.rotation = currentRotation();
      }
      state.drag.moved = true;
      els.mapWrap.classList.add('is-dragging');
      suppressMapClickUntil = performance.now() + 500;
      hideTooltip();
      closePopover(false);
      const wrapRect = els.mapWrap.getBoundingClientRect();
      const unit = state.view.w / Math.max(1, wrapRect.width);
      const worldShift = rotateVector(-dx * unit, -dy * unit, -Number(state.drag.rotation || 0));
      state.view.x = state.drag.viewX + worldShift.x;
      state.view.y = state.drag.viewY + worldShift.y;
      state.viewMode = 'free';
      applyView();
      return;
    }
    // 只有悬停在桌面端才有意义；触摸抬手后的残留 move 不应留下悬浮提示。
    if (event.pointerType !== 'mouse') return;
    const hit = svgTargetPlace(event.target);
    if (hit) {
      const place = PLACE.get(hit.placeId);
      if (place) showTooltip(place, event.clientX, event.clientY);
    } else {
      hideTooltip();
    }
  }

  function onSvgPointerUp(event, cancelled = false) {
    if (cancelled) {
      resetMapGestures(true);
      return;
    }
    const tracked = mapPointers.get(event.pointerId);
    if (tracked) {
      mapPointers.delete(event.pointerId);
      try { els.svg.releasePointerCapture(event.pointerId); } catch (caught) { /* 忽略 */ }
    }
    if (pinchState) {
      if (!tracked) return;
      suppressMapClickUntil = performance.now() + 500;
      const remaining = mapPointers.size === 1 ? mapPointers.keys().next().value : null;
      finishPinchGesture(remaining);
      return;
    }
    if (!state.drag || event.pointerId !== state.drag.pointerId) return;
    const drag = state.drag;
    state.drag = null;
    els.mapWrap.classList.remove('is-dragging');
    if (drag.moved) {
      suppressMapClickUntil = performance.now() + (drag.pointerType === 'touch' ? 500 : 120);
    } else if (!cancelled) {
      closePopover(false);
    }
  }

  function onSvgWheel(event) {
    event.preventDefault();
    const wrapRect = els.mapWrap.getBoundingClientRect();
    const pointerX = event.clientX - wrapRect.left;
    const pointerY = event.clientY - wrapRect.top;
    const unit = event.deltaMode === 1 ? 16 : (event.deltaMode === 2 ? 120 : 1);
    const delta = event.deltaY * unit;
    const currentScale = scale();
    const targetScale = clamp(currentScale * Math.exp(-delta * 0.0015), minScale(), maxScale());
    if (Math.abs(targetScale - currentScale) < 0.0001) return;
    // 旋转后的指针位置要逆旋转回地图世界坐标，缩放时鼠标下的地点才能保持不动。
    const offset = rotateVector(pointerX - state.pane.w / 2, pointerY - state.pane.h / 2, -currentRotation());
    const camera = cameraCenter();
    const worldX = camera.x + offset.x / currentScale;
    const worldY = camera.y + offset.y / currentScale;
    const nextW = state.pane.w / targetScale;
    const nextH = state.pane.h / targetScale;
    const nextCamera = anchoredCamera(worldX, worldY, pointerX, pointerY, targetScale);
    state.view = {
      x: nextCamera.x - nextW / 2,
      y: nextCamera.y - nextH / 2,
      w: nextW,
      h: nextH
    };
    state.viewMode = 'free';
    applyView();
    showZoomStatus();
    suspendLiveCamera();
    hideTooltip();
  }

  /* ------------------------------------------------------------------ */
  /* 事件绑定                                                            */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    els.modeTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.mode-tab');
      if (tab) setMode(tab.getAttribute('data-mode-id'));
    });

    els.fromField.addEventListener('click', () => openPicker('from'));
    els.toField.addEventListener('click', () => openPicker('to'));
    els.swapBtn.addEventListener('click', () => {
      if (state.fromMode === 'location') {
        setLive('从当前位置出发时不能直接交换起终点，请点选起点手动更换。');
        return;
      }
      if (state.navActive) endNavigationState();
      const oldFrom = state.fromId;
      state.fromId = state.toId;
      state.toId = oldFrom;
      computeRoute({ fit: 'route' });
      announceRoute();
    });
    els.startNavBtn.addEventListener('click', () => enterNavigation(0));
    if (els.locateBtn) els.locateBtn.addEventListener('click', locateMe);
    if (els.headingBtn) els.headingBtn.addEventListener('click', toggleHeadingFollow);
    if (els.locationPanel) {
      els.locationPanel.addEventListener('click', (event) => {
        if (event.target.closest('#locationClearBtn')) {
          clearLocation();
          if (els.locateBtn) els.locateBtn.focus({ preventScroll: true });
          return;
        }
        if (event.target.closest('#locationRetryBtn')) { locateMe(); return; }
        if (event.target.closest('#useMyLocationBtn')) { useMyLocationAsOrigin(); return; }
        if (event.target.closest('#locationManualBtn')) { openPicker('from'); return; }
        const nearby = event.target.closest('[data-nearby-id]');
        if (nearby) chooseNearbyPlace(nearby.getAttribute('data-nearby-id'));
      });
    }

    els.resultMount.addEventListener('click', (event) => {
      const alt = event.target.closest('[data-alt-mode]');
      if (alt) {
        setMode(alt.getAttribute('data-alt-mode'), true);
        return;
      }
      const more = event.target.closest('[data-more-steps]');
      if (more) {
        state.expanded = !state.expanded;
        renderResult();
        const nextMore = $('[data-more-steps]', els.resultMount);
        if (nextMore) nextMore.focus({ preventScroll: true });
        return;
      }
      const emptyAction = event.target.closest('[data-empty-action]');
      if (emptyAction) { openPicker('to'); return; }
      const step = event.target.closest('.step');
      if (step && els.resultMount.contains(step)) {
        enterNavigation(Number(step.getAttribute('data-step-index')) || 0);
      }
    });
    els.resultMount.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const step = event.target.closest('.step');
      if (step && els.resultMount.contains(step)) {
        event.preventDefault();
        enterNavigation(Number(step.getAttribute('data-step-index')) || 0);
      }
    });

    els.pickerCloseBtn.classList.add('picker__close');
    els.pickerCloseBtn.addEventListener('click', () => els.pickerDialog.close());
    els.pickerSearch.addEventListener('input', () => {
      state.pickerQuery = els.pickerSearch.value;
      els.pickerClearBtn.hidden = !state.pickerQuery;
      renderPickerList();
    });
    els.pickerClearBtn.addEventListener('click', () => {
      els.pickerSearch.value = '';
      state.pickerQuery = '';
      els.pickerClearBtn.hidden = true;
      renderPickerList();
      els.pickerSearch.focus();
    });
    els.pickerChips.addEventListener('click', (event) => {
      const chip = event.target.closest('.picker-chip');
      if (!chip) return;
      state.pickerCategory = chip.getAttribute('data-category') || 'all';
      $$('.picker-chip', els.pickerChips).forEach((button) => {
        button.setAttribute('aria-pressed', button === chip ? 'true' : 'false');
      });
      renderPickerList();
    });
    els.pickerList.addEventListener('click', (event) => {
      const myLocation = event.target.closest('[data-pick-my-location]');
      if (myLocation) {
        if (els.pickerDialog.open) els.pickerDialog.close();
        useMyLocationAsOrigin();
        window.requestAnimationFrame(() => els.fromField.focus({ preventScroll: true }));
        return;
      }
      const option = event.target.closest('[data-pick-id]');
      if (option) pickDestination(option.getAttribute('data-pick-id'));
    });
    els.pickerDialog.addEventListener('click', (event) => {
      if (event.target === els.pickerDialog) els.pickerDialog.close();
    });

    els.aboutBtn.addEventListener('click', () => {
      if (typeof els.aboutDialog.showModal === 'function') els.aboutDialog.showModal();
    });
    els.aboutCloseBtn.addEventListener('click', () => els.aboutDialog.close());
    els.aboutDialog.addEventListener('click', (event) => {
      if (event.target === els.aboutDialog) els.aboutDialog.close();
    });

    els.popover.addEventListener('click', (event) => {
      const button = event.target.closest('[data-pop-action]');
      if (button) handlePopoverAction(button.getAttribute('data-pop-action'));
    });
    els.popover.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closePopover(true);
    });

    document.addEventListener('pointerdown', (event) => {
      if (!state.popoverId) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest('#poiPopover')) return;
      if (target && target.closest('.poi-marker, .pin-group, .building.is-place')) return;
      closePopover(false);
    }, true);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (els.pickerDialog.open || els.aboutDialog.open) return;
      if (state.popoverId) {
        event.preventDefault();
        closePopover(true);
      }
    });

    els.svg.addEventListener('click', (event) => {
      if (performance.now() < suppressMapClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const hit = svgTargetPlace(event.target);
      if (hit) showPopover(hit.placeId, hit.hit, true);
    });
    els.svg.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const hit = svgTargetPlace(event.target);
      if (!hit) return;
      event.preventDefault();
      showPopover(hit.placeId, hit.hit, true);
    });
    els.svg.addEventListener('pointerdown', onSvgPointerDown);
    els.svg.addEventListener('pointermove', onSvgPointerMove);
    els.svg.addEventListener('pointerup', (event) => onSvgPointerUp(event, false));
    els.svg.addEventListener('pointercancel', (event) => onSvgPointerUp(event, true));
    els.svg.addEventListener('pointerleave', () => { if (!state.drag && !pinchState) hideTooltip(); });
    els.svg.addEventListener('wheel', onSvgWheel, { passive: false });
    window.addEventListener('blur', () => {
      if (mapPointers.size || pinchState || state.drag) resetMapGestures(true);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (mapPointers.size || pinchState || state.drag)) resetMapGestures(true);
    });

    els.zoomInBtn.addEventListener('click', () => { zoomAroundCenter(1.25); showZoomStatus(); });
    els.zoomOutBtn.addEventListener('click', () => { zoomAroundCenter(0.8); showZoomStatus(); });
    els.fitBtn.addEventListener('click', () => {
      hideTooltip();
      if (state.navActive) {
        resumeOrientationFollow();
        if (state.live.point && LIVE_VIEW_STATUSES.includes(state.live.status)) {
          state.live.cameraFollow = true;
          state.live.cameraPausedByUser = false;
          updateFollowMapUi();
        }
        refitNavigationView();
        if (state.live.tracker) setLive('已让地图重新跟随你的位置。');
      } else fitAllView();
      showZoomStatus();
    });
    els.poiToggle.addEventListener('click', () => {
      state.showPois = !state.showPois;
      els.poiToggle.setAttribute('aria-pressed', state.showPois ? 'true' : 'false');
      const markerLayer = $('#markerLayer');
      if (markerLayer) markerLayer.style.display = state.showPois ? '' : 'none';
      if (!state.showPois) {
        hideTooltip();
        if (state.popoverId && state.popoverOpener && state.popoverOpener.classList && state.popoverOpener.classList.contains('poi-marker')) closePopover(false);
      }
      setLive(state.showPois ? '已显示地点标注。' : '已隐藏地点标注，起点和终点图钉仍在地图上。');
    });

    els.navPanel.addEventListener('click', (event) => {
      const exitButton = event.target.closest('#navExitBtn');
      if (exitButton) { exitNavigation({ restoreFocus: true }); return; }
      const liveButton = event.target.closest('[data-live-action]');
      if (liveButton) {
        const action = liveButton.getAttribute('data-live-action');
        if (action === 'toggle-guide') toggleGuideReminders();
        else if (action === 'pause') pauseLiveFollowing();
        else if (action === 'resume') startLiveFollowing();
        else if (action === 'fallback') fallbackToManual();
        return;
      }
      if (event.target.closest('#liveStartBtn')) { startLiveFollowing(); return; }
      const prevButton = event.target.closest('#navPrevBtn');
      if (prevButton) {
        if (state.navIndex > 0) goToStep(state.navIndex - 1);
        return;
      }
      const nextButton = event.target.closest('#navNextBtn');
      if (nextButton) {
        if (!state.route) return;
        if (state.navIndex >= state.route.steps.length - 1) exitNavigation({ restoreFocus: true });
        else goToStep(state.navIndex + 1);
      }
    });
    if (els.followRecenterBtn) {
      els.followRecenterBtn.addEventListener('click', () => {
        if (!state.live.point || !state.navActive) return;
        if (!LIVE_VIEW_STATUSES.includes(state.live.status)) return;
        state.live.cameraFollow = true;
        state.live.cameraPausedByUser = false;
        resumeOrientationFollow();
        updateFollowMapUi();
        recenterLiveView();
        updateFollowMapUi();
        setLive('地图已重新居中到你的位置，继续自动跟随。');
      });
    }

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => {
        if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
        resizeRaf = window.requestAnimationFrame(() => {
          resizeRaf = null;
          handleResize();
        });
      });
      observer.observe(els.mapWrap);
    } else {
      window.addEventListener('resize', handleResize);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 启动                                                                */
  /* ------------------------------------------------------------------ */

  function applyCampusCopy() {
    const isJiayu = CAMPUS === 'jiayu';
    $$('[data-campus-only]').forEach((node) => {
      node.hidden = node.getAttribute('data-campus-only') !== CAMPUS;
    });
    $$('[data-campus-link]').forEach((link) => {
      if (link.getAttribute('data-campus-link') === CAMPUS) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const brand = $('.brand');
    // 明确指向 index.html：file:// 下“./?campus=…”会解析成文件夹，浏览器只显示目录索引。
    if (brand) brand.setAttribute('href', isJiayu ? './index.html?campus=jiayu' : './index.html');
    const description = $('meta[name="description"]');
    if (isJiayu) {
      document.title = '首义行 · 嘉鱼校区校园步行导览';
      if (description) description.setAttribute('content', '首义行：武昌首义学院嘉鱼校区步行导览。基于公开三维校园模型绘制示意图，规划校园步行路线，比较距离、时间与林荫，查看分段指引。');
      els.svg.setAttribute('aria-label', '嘉鱼校区手绘示意地图。可拖动平移、滚轮缩放，点击地点圆点查看可规划的地点。');
    } else {
      document.title = '首义行 · 武昌校区校园步行导览';
      if (description) description.setAttribute('content', '首义行：武昌首义学院武昌校区步行导览。规划校园步行路线，比较距离、时间与林荫，查看分段指引。');
      els.svg.setAttribute('aria-label', '武昌校区手绘示意地图。可拖动平移、滚轮缩放，点击地点圆点查看可规划的地点。');
    }
  }

  function maybeAutoLocateFromQuery() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('locate') !== '1') return;
    try { window.sessionStorage.removeItem(AUTO_LOCATE_STORAGE); } catch (caught) { /* 存储不可用时只按地址栏参数继续 */ }
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('locate');
      window.history.replaceState(null, '', url.href);
    } catch (caught) { /* file:// 下若不能改写地址，保留参数也不影响本次自动定位 */ }
    window.setTimeout(() => {
      if (state.location.status === 'idle') locateMe();
    }, 320);
  }

  function init() {
    applyCampusCopy();
    buildModeTabs();
    buildMapBase();
    els.viewport = $('#mapViewport');
    els.routeLayer = $('#routeLayer');
    els.markerLayer = $('#markerLayer');
    els.locationLayer = $('#locationLayer');
    els.pinLayer = $('#pinLayer');
    renderMarkers();
    refreshPane();
    computeRoute({ fit: 'all' });
    bindEvents();
    updateFollowMapUi();
    maybeAutoLocateFromQuery();
  }

  // 新底部导航的「探索 / 我的」通过这组接口复用原有路线、定位和提醒逻辑，
  // 不复制任何业务状态，也不改变旧版调用方式。
  function appSetDestination(placeId) {
    const place = PLACE.get(String(placeId || ''));
    if (!place) return { ok: false };
    const beforeFrom = state.fromId;
    const beforeTo = state.toId;
    applyEndpointChoice('to', place.id);
    return {
      ok: true,
      id: place.id,
      title: place.title,
      changed: beforeFrom !== state.fromId || beforeTo !== state.toId,
      fromTitle: state.fromMode === 'location' ? '我的位置' : ((PLACE.get(state.fromId) || {}).title || ''),
      route: state.route
    };
  }

  function appReminderState() {
    return guideReminders.describe();
  }

  function appToggleReminders() {
    guideReminders.toggleMuted();
    return guideReminders.describe();
  }

  function appStateInfo() {
    return {
      campus: CAMPUS,
      campusTitle: (D.meta && (D.meta.name || D.meta.campusName)) || (CAMPUS === 'jiayu' ? '嘉鱼校区' : '武昌校区'),
      fromTitle: state.fromMode === 'location' ? '我的位置' : ((PLACE.get(state.fromId) || {}).title || ''),
      toTitle: (PLACE.get(state.toId) || {}).title || '',
      navActive: state.navActive,
      liveActive: state.live.status === 'following' || state.live.status === 'weak' || state.live.status === 'paused',
      liveStatus: state.live.status
    };
  }

  window.ShouyiApp = {
    setDestination: appSetDestination,
    getReminderState: appReminderState,
    toggleReminders: appToggleReminders,
    getInfo: appStateInfo
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
