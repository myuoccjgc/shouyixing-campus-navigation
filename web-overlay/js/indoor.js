/* 首义行 · 室内导航（两校区图书馆示意平面 + 嘉鱼教学楼导览牌照片重绘）
 * 独立于主地图的脚本：不请求网络、不依赖构建工具，直接打开 index.html 也能使用。
 * 两座图书馆及教学楼的门位、通道和距离均为交互示意，不是学校官方 CAD。
 */
(function () {
  'use strict';

  const DATA = window.IndoorData;
  const dialog = document.getElementById('indoorDialog');
  const entryBtn = document.getElementById('indoorEntryBtn');
  if (!DATA || !dialog || !entryBtn) return;

  const META = DATA.meta;
  const SCALE = META.scale;
  const G = META.geometry;
  const NOTES = META.note;
  const INDEX = {};
  let els = null;
  let state = null;
  let lastTrigger = null;
  let booted = false;

  const MODE_META = {
    fastest: { label: '最快路线', short: '按耗时估算' },
    accessible: { label: '无障碍', short: '避开楼梯' }
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function nodeKey(level, id) { return `${level}:${id}`; }

  function round(value, digits) {
    const n = Math.pow(10, digits || 0);
    return Math.round(value * n) / n;
  }

  /* ------------------------------ 图形数据索引 ------------------------------ */

  function indexFor(campus) {
    if (INDEX[campus]) return INDEX[campus];
    const building = DATA.buildings[campus];
    const list = [];
    for (const fl of building.floors) {
      for (const room of fl.rooms) {
        list.push({
          key: nodeKey(fl.level, room.id),
          id: room.id,
          name: room.name,
          type: room.type,
          kind: 'room',
          level: fl.level,
          point: room.door.slice()
        });
      }
      for (const spot of fl.spots) {
        list.push({
          key: nodeKey(fl.level, spot.id),
          id: spot.id,
          name: spot.name,
          type: spot.type,
          kind: 'spot',
          level: fl.level,
          point: spot.point.slice()
        });
      }
      for (const connector of building.connectors) {
        if (!connector.levels.includes(fl.level)) continue;
        list.push({
          key: nodeKey(fl.level, connector.id),
          id: connector.id,
          name: connector.name,
          short: connector.short,
          type: 'connector',
          kind: 'connector',
          connectorKind: connector.kind,
          level: fl.level,
          point: connector.point.slice()
        });
      }
    }
    const byKey = new Map(list.map((loc) => [loc.key, loc]));
    const byLevel = new Map(building.floors.map((fl) => [fl.level, []]));
    for (const loc of list) byLevel.get(loc.level).push(loc);
    INDEX[campus] = { list, byKey, byLevel, building };
    return INDEX[campus];
  }

  function buildingsInGroup(campus) {
    const building = DATA.buildings[campus];
    if (!building) return [];
    const group = building.group || campus;
    return Object.keys(DATA.buildings).filter((id) => (DATA.buildings[id].group || id) === group);
  }

  function floorOf(building, level) {
    return building.floors.find((fl) => fl.level === level);
  }

  function floorName(building, level) {
    const fl = floorOf(building, level);
    return fl ? `${fl.level}F ${fl.name}` : `${level}F`;
  }

  /* ------------------------------ 走廊与最短路径 ------------------------------ */

  // 沿主走廊行走的折线：先到走廊内的中线，再水平到目标列，最后到目标门点。
  function walkPoints(a, b) {
    const A = a.point;
    const B = b.point;
    const top = G.corridor.y + 8;
    const bottom = G.corridor.y + G.corridor.h - 8;
    const bend = Math.max(top, Math.min(bottom, Math.round((A[1] + B[1]) / 2)));
    const raw = [[A[0], A[1]], [A[0], bend], [B[0], bend], [B[0], B[1]]];
    const pts = [];
    for (const p of raw) {
      const last = pts[pts.length - 1];
      if (!last || Math.abs(last[0] - p[0]) > 0.01 || Math.abs(last[1] - p[1]) > 0.01) pts.push(p);
    }
    return pts;
  }

  function pathLength(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.abs(points[i][0] - points[i - 1][0]) + Math.abs(points[i][1] - points[i - 1][1]);
    }
    return total;
  }

  function joinPoints(target, points) {
    for (const p of points) {
      const last = target[target.length - 1];
      if (!last || Math.abs(last[0] - p[0]) > 0.01 || Math.abs(last[1] - p[1]) > 0.01) target.push(p.slice());
    }
  }

  function shortestPath(campus, fromKey, toKey, mode) {
    const idx = indexFor(campus);
    const building = idx.building;
    const connectorById = new Map(building.connectors.map((c) => [c.id, c]));
    const dist = new Map();
    const prev = new Map();
    const visited = new Set();
    for (const loc of idx.list) dist.set(loc.key, Infinity);
    dist.set(fromKey, 0);

    while (true) {
      let current = null;
      let best = Infinity;
      for (const loc of idx.list) {
        const d = dist.get(loc.key);
        if (!visited.has(loc.key) && d < best) { best = d; current = loc; }
      }
      if (!current) break;
      if (current.key === toKey) break;
      visited.add(current.key);

      const relax = (nextKey, addCost) => {
        if (visited.has(nextKey)) return;
        const nextDist = best + addCost;
        if (nextDist + 1e-9 < dist.get(nextKey)) {
          dist.set(nextKey, nextDist);
          prev.set(nextKey, current.key);
        }
      };

      // 同层任意两点可沿主走廊直达（每层的所有门点 / 楼梯电梯点都在走廊带内）。
      for (const other of idx.byLevel.get(current.level)) {
        if (other.key === current.key) continue;
        const units = pathLength(walkPoints(current, other));
        relax(other.key, units * SCALE / 72);
      }

      // 垂直交通：无障碍模式仅允许电梯；最快路线可走楼梯或电梯。
      if (current.kind === 'connector') {
        const conn = connectorById.get(current.id);
        if (!conn) continue;
        if (mode === 'accessible' && conn.kind !== 'elevator') continue;
        const at = conn.levels.indexOf(current.level);
        for (const delta of [-1, 1]) {
          const nextLevel = conn.levels[at + delta];
          if (nextLevel === undefined) continue;
          relax(nodeKey(nextLevel, current.id), conn.kind === 'elevator' ? 0.42 : 0.25);
        }
      }
    }

    if (!Number.isFinite(dist.get(toKey))) return null;
    const keys = [];
    let cursor = toKey;
    while (cursor) {
      keys.unshift(cursor);
      if (cursor === fromKey) break;
      cursor = prev.get(cursor);
    }
    if (keys[0] !== fromKey) return null;
    return { keys, cost: dist.get(toKey) };
  }

  /* ----------------------------- 教学楼：图上最短路径 ----------------------------- */

  function polylineLength(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    }
    return total;
  }

  // 教学楼没有“贯穿主走廊”的单线几何，改在 build-indoor 依据导览牌重绘的可走图上找路。
  function shortestPathTeach(campus, fromKey, toKey, mode) {
    const idx = indexFor(campus);
    const building = idx.building;
    const startLoc = idx.byKey.get(fromKey);
    const endLoc = idx.byKey.get(toKey);
    if (!startLoc || !endLoc) return null;

    const adj = new Map();
    const coordToNode = new Map();
    for (const fl of building.floors) {
      const points = new Map();
      for (const node of fl.walk.nodes) {
        const full = `${fl.level}:${node.id}`;
        adj.set(full, []);
        points.set(`${node.x}|${node.y}`, node.id);
      }
      coordToNode.set(fl.level, points);
      for (const [a, b] of fl.walk.edges) {
        const na = fl.walk.nodes.find((node) => node.id === a);
        const nb = fl.walk.nodes.find((node) => node.id === b);
        if (!na || !nb) continue;
        const weight = Math.hypot(na.x - nb.x, na.y - nb.y) * SCALE / 72;
        adj.get(`${fl.level}:${a}`).push({ to: `${fl.level}:${b}`, weight });
        adj.get(`${fl.level}:${b}`).push({ to: `${fl.level}:${a}`, weight });
      }
    }
    const anchorOf = (level, point) => {
      const points = coordToNode.get(level);
      const nodeId = points && points.get(`${point[0]}|${point[1]}`);
      return nodeId ? `${level}:${nodeId}` : null;
    };
    const startNode = anchorOf(startLoc.level, startLoc.point);
    const endNode = anchorOf(endLoc.level, endLoc.point);
    if (!startNode || !endNode) return null;

    for (const conn of building.connectors) {
      if (mode === 'accessible' && conn.kind !== 'elevator') continue;
      const levels = conn.levels.slice().sort((a, b) => a - b);
      for (let i = 1; i < levels.length; i++) {
        const a = levels[i - 1];
        const b = levels[i];
        const ka = anchorOf(a, conn.point);
        const kb = anchorOf(b, conn.point);
        if (!ka || !kb) continue;
        const weight = (conn.kind === 'elevator' ? 0.42 : 0.25) * Math.abs(b - a);
        adj.get(ka).push({ to: kb, weight });
        adj.get(kb).push({ to: ka, weight });
      }
    }

    const dist = new Map();
    const prev = new Map();
    const visited = new Set();
    for (const id of adj.keys()) dist.set(id, Infinity);
    dist.set(startNode, 0);
    while (true) {
      let current = null;
      let best = Infinity;
      for (const id of adj.keys()) {
        const d = dist.get(id);
        if (!visited.has(id) && d < best) { best = d; current = id; }
      }
      if (!current) break;
      if (current === endNode) break;
      visited.add(current);
      for (const edge of adj.get(current) || []) {
        if (visited.has(edge.to)) continue;
        const nextDist = best + edge.weight;
        if (nextDist + 1e-9 < dist.get(edge.to)) {
          dist.set(edge.to, nextDist);
          prev.set(edge.to, current);
        }
      }
    }
    if (!Number.isFinite(dist.get(endNode))) return null;
    const keys = [];
    let cursor = endNode;
    while (cursor) {
      keys.unshift(cursor);
      if (cursor === startNode) break;
      cursor = prev.get(cursor);
    }
    if (keys[0] !== startNode) return null;
    return { keys, cost: dist.get(endNode) };
  }

  function buildRouteTeach(campus, fromKey, toKey, mode) {
    const building = DATA.buildings[campus];
    const idx = indexFor(campus);
    const startLoc = idx.byKey.get(fromKey);
    const endLoc = idx.byKey.get(toKey);
    if (!startLoc || !endLoc) return { error: '找不到所选位置。', steps: [], floors: [] };
    if (fromKey === toKey) {
      return { same: true, startKey: fromKey, endKey: toKey, startLevel: startLoc.level, endLevel: endLoc.level, steps: [], floors: [startLoc.level], meters: 0, minutes: 0, horizontalMeters: 0, stairFlights: 0, liftFlights: 0 };
    }
    if (!['fastest', 'accessible'].includes(mode)) mode = 'fastest';
    const found = shortestPathTeach(campus, fromKey, toKey, mode);
    if (!found) {
      return { error: mode === 'accessible' ? '当前条件下没有可用的电梯路线。请尝试“最快路线”，或切换起终点。' : '暂时找不到可行的室内路线，请换一组起终点试试。', steps: [], floors: [] };
    }

    const locAt = new Map();
    for (const loc of idx.list) {
      const k = `${loc.level}|${loc.point[0]}|${loc.point[1]}`;
      if (!locAt.has(k)) locAt.set(k, loc);
    }
    const nodeAt = new Map();
    for (const fl of building.floors) for (const node of fl.walk.nodes) nodeAt.set(`${fl.level}:${node.id}`, { node, fl });
    const path = found.keys.map((key) => {
      const entry = nodeAt.get(key);
      if (!entry) return null;
      const { node, fl } = entry;
      return {
        key,
        level: fl.level,
        point: [node.x, node.y],
        loc: locAt.get(`${fl.level}|${node.x}|${node.y}`) || null
      };
    });
    if (path.some((item) => !item)) {
      return { error: '暂时找不到可行的室内路线，请换一组起终点试试。', steps: [], floors: [] };
    }
    const sameConnector = (a, b) => Boolean(a.loc && b.loc && a.loc.kind === 'connector' && b.loc.kind === 'connector' && a.loc.id === b.loc.id);

    const steps = [];
    const floorsSet = new Set([startLoc.level, endLoc.level]);
    let stairFlights = 0;
    let liftFlights = 0;
    let horizontalUnits = 0;
    let i = 0;
    while (i < path.length - 1) {
      const a = path[i];
      const b = path[i + 1];
      if (sameConnector(a, b)) {
        let j = i + 1;
        while (j < path.length - 1 && sameConnector(path[j], path[j + 1])) j++;
        const from = path[i].loc;
        const to = path[j].loc;
        const flights = Math.abs(to.level - from.level);
        const up = to.level > from.level;
        const isLift = from.connectorKind === 'elevator';
        const title = `${from.name} · ${up ? '上' : '下'} ${flights} 层`;
        const detail = isLift
          ? `乘电梯${up ? '上' : '下'}行 ${flights} 层，到达${floorName(building, to.level)}。`
          : `走${from.name}${up ? '上' : '下'}行 ${flights} 层，到达${floorName(building, to.level)}。`;
        steps.push({ kind: 'vertical', type: isLift ? 'elevator' : 'stairs', connectorId: from.id, connectorName: from.name, level: from.level, targetFloor: to.level, flights, up, title, detail });
        if (isLift) liftFlights += flights; else stairFlights += flights;
        const low = Math.min(from.level, to.level);
        const high = Math.max(from.level, to.level);
        for (let lv = low; lv <= high; lv++) floorsSet.add(lv);
        i = j;
      } else {
        let j = i;
        while (j < path.length - 1 && !sameConnector(path[j], path[j + 1])) j++;
        const from = path[i].loc;
        const to = path[j].loc;
        if (!from || !to) {
          return { error: '暂时找不到可行的室内路线，请换一组起终点试试。', steps: [], floors: [] };
        }
        const points = [];
        joinPoints(points, path.slice(i, j + 1).map((item) => item.point));
        const units = polylineLength(points);
        horizontalUnits += units;
        const meters = Math.max(1, Math.round(units * SCALE));
        steps.push({ kind: 'walk', level: from.level, from, to, points, units, meters, title: '', detail: '' });
        floorsSet.add(from.level);
        i = j;
      }
    }

    steps.forEach((step, index) => {
      if (step.kind !== 'walk') return;
      const first = index === 0;
      const last = index === steps.length - 1;
      if (first && last) {
        step.title = `从${step.from.name}前往${step.to.name}`;
        step.detail = `沿走廊步行约 ${step.meters} m，到达${step.to.name}。`;
      } else if (first) {
        step.title = `从${step.from.name}出发`;
        step.detail = `沿走廊步行约 ${step.meters} m，前往${step.to.name}。`;
      } else if (last) {
        step.title = `到达${step.to.name}`;
        step.detail = `沿走廊步行约 ${step.meters} m，走到${step.to.name}。`;
      } else {
        step.title = `继续前往${step.to.name}`;
        step.detail = `沿走廊步行约 ${step.meters} m，前往${step.to.name}。`;
      }
    });

    const horizontalMeters = horizontalUnits * SCALE;
    const meters = Math.max(1, Math.ceil(horizontalMeters + stairFlights * 2.2 + liftFlights * 0.25));
    const minutes = Math.max(1, Math.round(found.cost + (liftFlights > 0 ? 1 : 0) + 0.4));
    return {
      same: false,
      startKey: fromKey,
      endKey: toKey,
      startLevel: startLoc.level,
      endLevel: endLoc.level,
      steps,
      floors: Array.from(floorsSet).sort((x, y) => x - y),
      meters,
      minutes,
      horizontalMeters: round(horizontalMeters, 1),
      stairFlights,
      liftFlights,
      usesStairs: stairFlights > 0,
      usesLift: liftFlights > 0
    };
  }

  function directionWord(from, to) {
    const dx = to.point[0] - from.point[0];
    if (dx > 14) return '向东';
    if (dx < -14) return '向西';
    return '直行';
  }

  function buildRoute(campus, fromKey, toKey, mode) {
    const building = DATA.buildings[campus];
    if (building && building.layout === 'teach') return buildRouteTeach(campus, fromKey, toKey, mode);
    const idx = indexFor(campus);
    const startLoc = idx.byKey.get(fromKey);
    const endLoc = idx.byKey.get(toKey);
    if (!startLoc || !endLoc) return { error: '找不到所选位置。', steps: [], floors: [] };
    if (fromKey === toKey) {
      return { same: true, startKey: fromKey, endKey: toKey, startLevel: startLoc.level, endLevel: endLoc.level, steps: [], floors: [startLoc.level], meters: 0, minutes: 0, horizontalMeters: 0, stairFlights: 0, liftFlights: 0 };
    }
    if (!['fastest', 'accessible'].includes(mode)) mode = 'fastest';
    const found = shortestPath(campus, fromKey, toKey, mode);
    if (!found) {
      return { error: mode === 'accessible' ? '当前条件下没有可用的电梯路线。请尝试“最快路线”，或切换起终点。' : '暂时找不到可行的室内路线，请换一组起终点试试。', steps: [], floors: [] };
    }

    const path = found.keys.map((key) => idx.byKey.get(key));
    const steps = [];
    const floorsSet = new Set([startLoc.level, endLoc.level]);
    let stairFlights = 0;
    let liftFlights = 0;
    let horizontalUnits = 0;
    let i = 0;
    while (i < path.length - 1) {
      const a = path[i];
      const b = path[i + 1];
      const isVertical = a.kind === 'connector' && b.kind === 'connector' && a.id === b.id;
      if (isVertical) {
        let j = i + 1;
        while (j < path.length - 1 && path[j].kind === 'connector' && path[j + 1].kind === 'connector' && path[j].id === path[j + 1].id) j++;
        const from = path[i];
        const to = path[j];
        const flights = Math.abs(to.level - from.level);
        const up = to.level > from.level;
        const isLift = from.connectorKind === 'elevator';
        const title = `${from.name} · ${up ? '上' : '下'} ${flights} 层`;
        const detail = isLift
          ? `乘电梯${up ? '上' : '下'}行 ${flights} 层，到达${floorName(building, to.level)}。`
          : `走${from.name}${up ? '上' : '下'}行 ${flights} 层，到达${floorName(building, to.level)}。`;
        steps.push({ kind: 'vertical', type: isLift ? 'elevator' : 'stairs', connectorId: from.id, connectorName: from.name, level: from.level, targetFloor: to.level, flights, up, title, detail });
        if (isLift) liftFlights += flights; else stairFlights += flights;
        // 让经过的中间楼层也能显示“路线经过”，方便按下楼层标签查看。
        const fromIndex = from.level;
        const toIndex = to.level;
        const low = Math.min(fromIndex, toIndex);
        const high = Math.max(fromIndex, toIndex);
        for (let lv = low; lv <= high; lv++) floorsSet.add(lv);
        i = j;
      } else {
        let j = i;
        while (j < path.length - 1 && !(path[j].kind === 'connector' && path[j + 1].kind === 'connector' && path[j].id === path[j + 1].id)) j++;
        const from = path[i];
        const to = path[j];
        const points = [];
        for (let k = i; k < j; k++) joinPoints(points, walkPoints(path[k], path[k + 1]));
        const units = pathLength(points);
        horizontalUnits += units;
        const meters = Math.max(1, Math.round(units * SCALE));
        steps.push({ kind: 'walk', level: from.level, from, to, points, units, meters, title: '', detail: '' });
        floorsSet.add(from.level);
        i = j;
      }
    }

    steps.forEach((step, index) => {
      if (step.kind !== 'walk') return;
      const first = index === 0;
      const last = index === steps.length - 1;
      const dir = directionWord(step.from, step.to);
      if (first && last) {
        step.title = `从${step.from.name}前往${step.to.name}`;
        step.detail = `沿主走廊${dir}步行约 ${step.meters} m，到达${step.to.name}。`;
      } else if (first) {
        step.title = `从${step.from.name}出发`;
        step.detail = `沿主走廊${dir}步行约 ${step.meters} m，前往${step.to.name}。`;
      } else if (last) {
        step.title = `到达${step.to.name}`;
        step.detail = `沿主走廊${dir}步行约 ${step.meters} m，走到${step.to.name}。`;
      } else {
        step.title = `继续前往${step.to.name}`;
        step.detail = `沿主走廊${dir}步行约 ${step.meters} m，前往${step.to.name}。`;
      }
    });

    const horizontalMeters = horizontalUnits * SCALE;
    const meters = Math.max(1, Math.ceil(horizontalMeters + stairFlights * 2.2 + liftFlights * 0.25));
    const minutes = Math.max(1, Math.round(found.cost + (liftFlights > 0 ? 1 : 0) + 0.4));
    return {
      same: false,
      startKey: fromKey,
      endKey: toKey,
      startLevel: startLoc.level,
      endLevel: endLoc.level,
      steps,
      floors: Array.from(floorsSet).sort((x, y) => x - y),
      meters,
      minutes,
      horizontalMeters: round(horizontalMeters, 1),
      stairFlights,
      liftFlights,
      usesStairs: stairFlights > 0,
      usesLift: liftFlights > 0
    };
  }

  /* --------------------------------- 界面外壳 -------------------------------- */

  function mountShell() {
    if (dialog.dataset.initialized === 'true') return;
    dialog.dataset.initialized = 'true';
    dialog.setAttribute('aria-modal', 'true');

    const sourceLinks = DATA.sources.map((source) => {
      const text = source.id === 'news' ? '极目云探校' : source.id === 'history' ? '图书馆沿革' : source.label;
      return `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
    }).join(' · ');

    dialog.innerHTML = `
      <div class="indoor-shell">
        <header class="indoor-head">
          <div class="indoor-head__title">
            <span class="section-kicker" id="indoorKicker">INDOOR GUIDE <i></i> 示意室内图</span>
            <h2 id="indoorTitle">图书馆 · 室内导航</h2>
            <p class="indoor-head__desc" id="indoorDescription"></p>
          </div>
          <div class="indoor-head__side">
            <span class="indoor-campus-chip"><svg class="icon"><use href="#i-building"></use></svg><span id="indoorCampusName">武昌校区</span></span>
            <button class="icon-btn indoor-close" type="button" data-action="close" aria-label="关闭室内导航" title="关闭">
              <svg class="icon"><use href="#i-close"></use></svg>
            </button>
          </div>
        </header>

        <div class="indoor-building-bar" id="indoorBuildingBar" hidden>
          <span class="indoor-building-bar__label">嘉鱼校区 · 选择楼栋</span>
          <div class="indoor-building-tabs" id="indoorBuildingTabs" role="group" aria-label="选择室内导航楼栋"></div>
        </div>

        <div class="indoor-layout">
          <aside class="indoor-panel" aria-label="室内路线设置">
            <p class="indoor-note"><span class="indoor-note__badge">示意</span><span id="indoorNoteText">${esc(NOTES.plan)}</span></p>

            <div class="indoor-fields">
              <label class="indoor-field indoor-field--start" for="indoorFrom">
                <span class="indoor-field__label"><i class="indoor-dot indoor-dot--start"></i>起点</span>
                <select id="indoorFrom" class="indoor-select" aria-label="选择起点"></select>
              </label>
              <button class="indoor-swap" type="button" data-action="swap" aria-label="交换起点和终点" title="交换起点和终点">
                <svg class="icon"><use href="#i-swap"></use></svg>
              </button>
              <label class="indoor-field indoor-field--end" for="indoorTo">
                <span class="indoor-field__label"><i class="indoor-dot indoor-dot--end"></i>终点</span>
                <select id="indoorTo" class="indoor-select" aria-label="选择终点"></select>
              </label>
            </div>

            <div class="indoor-modes" role="group" aria-label="室内路线偏好">
              <button class="indoor-mode" type="button" data-action="mode" data-mode="fastest">
                <svg class="icon"><use href="#i-clock"></use></svg>
                <span><strong>最快路线</strong><small>楼梯 / 电梯均可</small></span>
              </button>
              <button class="indoor-mode" type="button" data-action="mode" data-mode="accessible">
                <svg class="icon"><use href="#i-up"></use></svg>
                <span><strong>无障碍</strong><small>只走电梯，避开楼梯</small></span>
              </button>
            </div>

            <section class="indoor-result" aria-label="路线结果">
              <div id="indoorSummary" class="indoor-summary" aria-live="polite"></div>
              <div class="indoor-steps-head">
                <h3>楼内指引</h3>
                <span>点步骤可切换楼层</span>
              </div>
              <ol class="indoor-steps" id="indoorSteps"></ol>
            </section>

            <p class="indoor-source" id="indoorSource">功能命名参考公开介绍：${sourceLinks}。室内布局仅为示意。</p>
          </aside>

          <section class="indoor-stage" aria-label="室内示意平面">
            <div class="indoor-stage__head">
              <div class="indoor-floor-title">
                <span class="indoor-floor-title__num" id="indoorFloorNum">1F</span>
                <div>
                  <h3 id="indoorFloorName">一层</h3>
                  <p id="indoorFloorTagline"></p>
                </div>
              </div>
              <div class="indoor-floors" id="indoorFloorTabs" role="tablist" aria-label="选择楼层"></div>
            </div>

            <div class="indoor-mapbox" id="indoorMapBox">
              <div class="indoor-map-scroll" id="indoorMapScroll">
                <svg class="indoor-map" id="indoorMap" viewBox="0 0 760 430" role="img" aria-labelledby="indoorMapTitle indoorMapDesc">
                  <title id="indoorMapTitle">室内示意平面</title>
                  <desc id="indoorMapDesc">室内示意平面，可点击房间或楼梯、电梯，将其设为终点。</desc>
                  <g id="indoorMapScene"></g>
                </svg>
              </div>
              <div class="indoor-map-hint" id="indoorMapHint">点击房间，可设为终点</div>
            </div>

            <div class="indoor-stage__foot">
              <div class="indoor-legend" aria-label="室内地图图例">
                <span><i class="indoor-legend__mark indoor-legend__mark--start">起</i>起点</span>
                <span><i class="indoor-legend__mark indoor-legend__mark--end">终</i>终点</span>
                <span><i class="indoor-legend__line"></i>步行路线</span>
                <span><i class="indoor-legend__stairs"></i>楼梯 / 电梯</span>
              </div>
              <p class="indoor-access-note" id="indoorAccessNote">${esc(NOTES.access)}</p>
            </div>
          </section>
        </div>

        <p class="indoor-footnote"><svg class="icon"><use href="#i-info"></use></svg><span id="indoorFootnoteText">${esc(NOTES.distance)}房间及出入口位置为演示布设；开放与预约信息请以学校现场通知为准。</span></p>
      </div>
    `;

    els = {
      title: document.getElementById('indoorTitle'),
      desc: document.getElementById('indoorDescription'),
      campusName: document.getElementById('indoorCampusName'),
      kicker: document.getElementById('indoorKicker'),
      buildingBar: document.getElementById('indoorBuildingBar'),
      buildingTabs: document.getElementById('indoorBuildingTabs'),
      noteText: document.getElementById('indoorNoteText'),
      source: document.getElementById('indoorSource'),
      accessNote: document.getElementById('indoorAccessNote'),
      footnoteText: document.getElementById('indoorFootnoteText'),
      from: document.getElementById('indoorFrom'),
      to: document.getElementById('indoorTo'),
      summary: document.getElementById('indoorSummary'),
      steps: document.getElementById('indoorSteps'),
      map: document.getElementById('indoorMap'),
      mapTitle: document.getElementById('indoorMapTitle'),
      mapDesc: document.getElementById('indoorMapDesc'),
      mapScene: document.getElementById('indoorMapScene'),
      mapHint: document.getElementById('indoorMapHint'),
      mapBox: document.getElementById('indoorMapBox'),
      mapScroll: document.getElementById('indoorMapScroll'),
      floorNum: document.getElementById('indoorFloorNum'),
      floorName: document.getElementById('indoorFloorName'),
      floorTagline: document.getElementById('indoorFloorTagline'),
      floorTabs: document.getElementById('indoorFloorTabs'),
      panel: dialog.querySelector('.indoor-panel'),
      modes: Array.from(dialog.querySelectorAll('[data-action="mode"]'))
    };
  }

  function fillSelects() {
    const idx = indexFor(state.campus);
    let html = '';
    for (const fl of state.building.floors) {
      html += `<optgroup label="${esc(`${fl.level}F · ${fl.name} · ${fl.tagline}`)}">`;
      for (const loc of idx.byLevel.get(fl.level)) {
        html += `<option value="${esc(loc.key)}">${esc(loc.name)}</option>`;
      }
      html += '</optgroup>';
    }
    els.from.innerHTML = html;
    els.to.innerHTML = html;
  }

  function syncControls() {
    els.from.value = state.fromKey;
    els.to.value = state.toKey;
    for (const btn of els.modes) {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function renderBuildingBar() {
    const ids = buildingsInGroup(state.campus);
    els.buildingBar.hidden = ids.length <= 1;
    els.buildingTabs.innerHTML = ids.map((id) => {
      const building = DATA.buildings[id];
      const active = id === state.campus;
      return `<button class="indoor-building-tab${active ? ' is-active' : ''}" type="button" data-action="building" data-building="${esc(id)}" aria-pressed="${active}" title="${esc(`${building.campusName} · ${building.name}`)}"><svg class="icon" aria-hidden="true"><use href="#i-building"></use></svg><span>${esc(building.name)}</span></button>`;
    }).join('');
  }

  // 嘉鱼校区的图书馆（示意）与教学楼（导览牌照片重绘）共用同一个弹层，切换时同步文案口径。
  function applyBuildingCopy(building) {
    els.title.textContent = building.dialogTitle;
    els.desc.textContent = building.description;
    els.campusName.textContent = building.campusName;
    els.kicker.innerHTML = `INDOOR GUIDE <i></i> ${building.layout === 'teach' ? '导览牌照片重绘' : '示意室内图'}`;
    const notes = building.notes || NOTES;
    els.noteText.textContent = notes.plan;
    els.accessNote.textContent = notes.access;
    if (building.layout === 'teach') {
      els.footnoteText.textContent = `${notes.distance}${notes.footnote || ''}`;
      els.source.textContent = building.sourceText || '';
    } else {
      const links = DATA.sources.map((source) => {
        const text = source.id === 'news' ? '极目云探校' : source.id === 'history' ? '图书馆沿革' : source.label;
        return `<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
      }).join(' · ');
      els.footnoteText.textContent = `${notes.distance}房间及出入口位置为演示布设；开放与预约信息请以学校现场通知为准。`;
      els.source.innerHTML = `功能命名参考公开介绍：${links}。室内布局仅为示意。`;
    }
  }

  function isStepActive(step) {
    if (step.kind === 'walk') return step.level === state.floor;
    const low = Math.min(step.level, step.targetFloor);
    const high = Math.max(step.level, step.targetFloor);
    return state.floor >= low && state.floor <= high;
  }

  function renderAll() {
    if (!state) return;
    renderBuildingBar();
    syncControls();
    renderFloorHeader();
    renderTabs();
    renderSummary();
    renderSteps();
    renderMap();
    requestAnimationFrame(revealMapFocus);
  }

  function renderFloorHeader() {
    const fl = floorOf(state.building, state.floor);
    if (!fl) return;
    els.floorNum.textContent = `${fl.level}F`;
    els.floorName.textContent = fl.name;
    els.floorTagline.textContent = fl.tagline;
    els.mapTitle.textContent = `${state.building.name}${fl.name}示意平面`;
    els.mapDesc.textContent = `${state.building.campusName}${state.building.name}${fl.name}的示意图，包含${fl.rooms.map((room) => room.name).join('、')}。点击任一位置可将其设为终点。`;
    els.map.setAttribute('aria-label', `${state.building.name}${fl.name}示意平面，可点击房间设为终点`);
  }

  function renderTabs() {
    const route = state.route;
    const visited = new Set(route && !route.error && !route.same ? route.floors : []);
    els.floorTabs.innerHTML = state.building.floors.map((fl) => {
      const active = fl.level === state.floor;
      return `<button class="indoor-floor-tab${active ? ' is-active' : ''}${visited.has(fl.level) ? ' has-route' : ''}" type="button" role="tab" aria-selected="${active}" aria-label="${esc(`${fl.level}F ${fl.name}，${fl.tagline}`)}" data-action="floor" data-floor="${fl.level}" title="${esc(`${fl.name} · ${fl.tagline}`)}"><span>${fl.level}F</span><i aria-hidden="true"></i></button>`;
    }).join('');
  }

  function renderSummary() {
    const route = state.route;
    const fromLoc = indexFor(state.campus).byKey.get(state.fromKey);
    if (!route) return;
    if (route.same) {
      els.summary.dataset.via = 'same';
      els.summary.innerHTML = `<div class="indoor-summary__empty"><strong>起点和终点是同一处</strong><span>换一个目的地，或直接点击平面图上的房间。</span></div>`;
      return;
    }
    if (route.error) {
      els.summary.dataset.via = 'error';
      els.summary.innerHTML = `<div class="indoor-summary__empty"><strong>暂时无法规划路线</strong><span>${esc(route.error)}</span></div>`;
      return;
    }
    const via = route.usesLift && route.usesStairs ? '电梯 + 楼梯' : route.usesLift ? '乘电梯' : route.usesStairs ? '走楼梯' : '同层步行';
    els.summary.dataset.via = route.usesLift && route.usesStairs ? 'mixed' : route.usesLift ? 'elevator' : route.usesStairs ? 'stairs' : 'walk';
    const floorLine = route.startLevel === route.endLevel
      ? `同在 ${route.startLevel}F · 同层路线`
      : `${route.startLevel}F → ${route.endLevel}F · 跨 ${Math.abs(route.endLevel - route.startLevel)} 层`;
    const modeNote = state.mode === 'accessible' ? '已避开楼梯，仅使用电梯' : '按最短耗时估算';
    els.summary.innerHTML = `
      <div class="indoor-summary__main">
        <span class="indoor-summary__dist"><b>${route.meters}</b><small>m</small></span>
        <span class="indoor-summary__time">约 ${route.minutes} 分钟</span>
        <span class="indoor-summary__pill">${via}</span>
      </div>
      <p><span>${esc(floorLine)}</span><i></i><span>${esc(modeNote)}</span></p>
      <span class="sr-only">起点：${esc(fromLoc.name)}；终点：${esc(indexFor(state.campus).byKey.get(state.toKey).name)}；约 ${route.meters} 米，${route.minutes} 分钟。</span>
    `;
  }

  function renderSteps() {
    const route = state.route;
    if (!route || route.same || route.error || !route.steps.length) {
      els.steps.innerHTML = '<li class="indoor-steps__empty">选择起点与终点后，这里会列出逐段楼内指引。</li>';
      return;
    }
    els.steps.innerHTML = route.steps.map((step, index) => {
      const active = isStepActive(step);
      const mark = step.kind === 'vertical' ? (step.up ? '↑' : '↓') : String(index + 1).padStart(2, '0');
      const floor = step.kind === 'vertical' ? `${step.level}F → ${step.targetFloor}F` : `${step.level}F`;
      return `<li><button class="indoor-step${active ? ' is-active' : ''}${step.kind === 'vertical' ? ' indoor-step--vertical' : ''}" type="button" data-action="step" data-step-index="${index}" aria-label="${esc(`${step.title}。${step.detail} 切换到 ${step.targetFloor || step.level}F`)}"><span class="indoor-step__mark" aria-hidden="true">${mark}</span><span class="indoor-step__body"><strong>${esc(step.title)}</strong><small>${esc(step.detail)}</small></span><span class="indoor-step__floor">${esc(floor)}</span></button></li>`;
    }).join('');
  }

  function roomLines(room) {
    if (Array.isArray(room.lines) && room.lines.length) return room.lines;
    const width = room.rect[2];
    const maxChars = Math.max(2, Math.floor((width - 12) / 12.5));
    const name = room.name;
    if (name.length <= maxChars) return [name];
    const bracket = name.indexOf('（');
    if (bracket > 0 && bracket < name.length - 1 && bracket <= maxChars && name.length - bracket <= maxChars) {
      return [name.slice(0, bracket), name.slice(bracket)];
    }
    const middle = Math.ceil(name.length / 2);
    return [name.slice(0, middle), name.slice(middle)];
  }

  function routeCrossesLevel(step, level) {
    if (!step || step.kind !== 'vertical') return false;
    const low = Math.min(step.level, step.targetFloor);
    const high = Math.max(step.level, step.targetFloor);
    return level >= low && level <= high;
  }

  // 房间门在房间边界上。把起/终标记向走廊一侧挪 10px，避免圆形标记盖住房号；路线仍然画到门口。
  function teachMarkerPoint(loc, fl) {
    if (!loc || loc.kind !== 'room') return loc.point;
    const room = fl.rooms.find((item) => item.id === loc.id);
    if (!room) return loc.point;
    const [x, y, width, height] = room.rect;
    const [dx, dy] = room.door;
    const [px, py] = loc.point;
    const gap = 10;
    if (Math.abs(dy - y) < 0.05) return [px, round(py - gap, 1)];
    if (Math.abs(dy - (y + height)) < 0.05) return [px, round(py + gap, 1)];
    // 侧边房间顺着走廊再向下让 8px，避开门口的电梯/步梯图标。
    if (Math.abs(dx - x) < 0.05) return [round(px - gap, 1), round(py + 8, 1)];
    if (Math.abs(dx - (x + width)) < 0.05) return [round(px + gap, 1), round(py + 8, 1)];
    return loc.point;
  }

  // 嘉鱼教学楼：按照片重绘的 760×430 导览牌。A 区、B 区、房间号、洗手间、步梯与电梯均按图定位。
  function renderTeachMap(building, fl, route, routeUsable) {
    const parts = [];
    parts.push(`<rect class="indoor-plate" x="${G.plate.x}" y="${G.plate.y}" width="${G.plate.w}" height="${G.plate.h}" rx="28" />`);
    parts.push('<rect class="indoor-plate__line" x="48" y="48" width="664" height="336" rx="22" />');
    parts.push('<rect class="indoor-teach-slab" x="56" y="50" width="648" height="318" rx="24" />');
    parts.push('<rect class="indoor-courtyard" x="102" y="108" width="214" height="206" rx="18" /><text class="indoor-courtyard__label" x="209" y="190" text-anchor="middle">内侧采光空间</text><text class="indoor-courtyard__label indoor-courtyard__label--sub" x="209" y="207" text-anchor="middle">重绘示意</text>');
    parts.push('<rect class="indoor-courtyard" x="444" y="108" width="214" height="206" rx="18" /><text class="indoor-courtyard__label" x="551" y="190" text-anchor="middle">内侧采光空间</text><text class="indoor-courtyard__label indoor-courtyard__label--sub" x="551" y="207" text-anchor="middle">重绘示意</text>');
    parts.push('<path class="indoor-aisle" d="M104 102H656M104 318H656M104 75V318M656 75V318M380 102V318" />');
    parts.push(`<text class="indoor-teach-stamp" x="700" y="386" text-anchor="end">嘉鱼校区 · 教学楼 · ${esc(fl.name)}（${fl.level}F）· 照片重绘</text>`);

    // 房间：密集编号用房用 A/B 色系区分，文字保持房号本身，便于与导览牌对照。
    for (const room of fl.rooms) {
      const key = nodeKey(fl.level, room.id);
      const [x, y, width, height] = room.rect;
      const stateClass = key === state.fromKey ? ' is-origin' : '';
      const destClass = key === state.toKey ? ' is-destination' : '';
      const [dx, dy] = room.door;
      parts.push(`<g class="indoor-room indoor-room--teach indoor-room--${esc(room.type)}${stateClass}${destClass}" data-location-key="${esc(key)}" data-room-type="${esc(room.type)}" tabindex="0" role="button" aria-label="${esc(`${fl.level}F ${room.name}，点击设为终点`)}">`);
      parts.push(`<title>${esc(`${room.name} · ${fl.name} · 点击设为终点`)}</title>`);
      parts.push(`<rect class="indoor-room__shape" x="${x}" y="${y}" width="${width}" height="${height}" rx="5" />`);
      parts.push(`<text class="indoor-room__name" x="${round(x + width / 2, 1)}" y="${round(y + height / 2 + 3.3, 1)}" text-anchor="middle">${esc(room.name)}</text>`);
      parts.push(`<line class="indoor-door" x1="${round(dx - 3.5, 1)}" x2="${round(dx + 3.5, 1)}" y1="${dy}" y2="${dy}" />`);
      parts.push('</g>');
    }

    // 7 处步梯 + 2 处电梯：位置与编号来自导览牌，垂直可达楼层为示意（全层可达）。
    for (const conn of building.connectors) {
      if (!conn.levels.includes(fl.level)) continue;
      const key = nodeKey(fl.level, conn.id);
      const [x, y, width, height] = conn.rect;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const used = routeUsable && route.steps.some((step) => (step.kind === 'vertical' && step.connectorId === conn.id && routeCrossesLevel(step, fl.level)) || ((step.from && step.from.key === key) || (step.to && step.to.key === key)));
      const stateClass = key === state.fromKey ? ' is-origin' : '';
      const destClass = key === state.toKey ? ' is-destination' : '';
      parts.push(`<g class="indoor-connector indoor-connector--teach indoor-connector--${conn.kind}${used ? ' is-on-route' : ''}${stateClass}${destClass}" data-location-key="${esc(key)}" data-connector-kind="${conn.kind}" tabindex="0" role="button" aria-label="${esc(`${conn.name}，${fl.name}，点击设为终点`)}">`);
      parts.push(`<title>${esc(`${conn.name} · 点击设为终点`)}</title>`);
      parts.push(`<rect class="indoor-connector__shape" x="${x}" y="${y}" width="${width}" height="${height}" rx="5" />`);
      if (conn.kind === 'stairs') {
        const ix = cx - 8;
        const iy = y + Math.max(12, height - 10);
        parts.push(`<path class="indoor-connector__icon" d="M${ix} ${iy}h4v-4h4v-4h4v-4h4" />`);
      } else {
        parts.push(`<rect class="indoor-connector__icon" x="${cx - 7}" y="${y + 4}" width="14" height="11" rx="1.8" />`);
        parts.push(`<path class="indoor-connector__icon indoor-connector__arrows" d="M${cx - 3} ${y + 10}l3-3 3 3" />`);
      }
      parts.push(`<text class="indoor-connector__label" x="${cx}" y="${y + height - 2.8}" text-anchor="middle">${esc(conn.short)}</text>`);
      parts.push('</g>');
    }

    // 洗手间与南门主入口
    for (const spot of fl.spots) {
      const key = nodeKey(fl.level, spot.id);
      const [px, py] = spot.point;
      const origin = key === state.fromKey;
      const dest = key === state.toKey;
      if (spot.type === 'entrance') {
        const star = [];
        for (let i = 0; i < 10; i++) {
          const radius = i % 2 === 0 ? 9 : 4.2;
          const angle = -Math.PI / 2 + (i * Math.PI) / 5;
          star.push(`${round(px + Math.cos(angle) * radius, 1)},${round(py + Math.sin(angle) * radius, 1)}`);
        }
        parts.push(`<g class="indoor-entry${origin ? ' is-origin' : ''}${dest ? ' is-destination' : ''}" data-location-key="${esc(key)}" data-spot="true" tabindex="0" role="button" aria-label="${esc(`${spot.name}，点击设为终点`)}">`);
        parts.push(`<title>${esc(`${spot.name} · 点击设为终点`)}</title>`);
        parts.push(`<polygon class="indoor-entry__star" points="${star.join(' ')}" />`);
        parts.push(`<text class="indoor-entry__label" x="${px}" y="${py + 23}" text-anchor="middle">主入口</text>`);
        parts.push('</g>');
      } else {
        const width = 49;
        parts.push(`<g class="indoor-facility${origin ? ' is-origin' : ''}${dest ? ' is-destination' : ''}" data-location-key="${esc(key)}" data-spot="true" tabindex="0" role="button" aria-label="${esc(`${spot.name}，${fl.name}，点击设为终点`)}">`);
        parts.push(`<title>${esc(`${spot.name} · 点击设为终点`)}</title>`);
        parts.push(`<rect class="indoor-facility__shape" x="${round(px - width / 2, 1)}" y="${py - 8.5}" width="${width}" height="17" rx="8.5" />`);
        parts.push(`<text class="indoor-facility__name" x="${px}" y="${py + 2.8}" text-anchor="middle">${esc(spot.short)}</text>`);
        parts.push('</g>');
      }
    }

    if (routeUsable) {
      const segments = route.steps.filter((step) => step.kind === 'walk' && step.level === fl.level);
      for (const segment of segments) {
        const points = segment.points.map((p) => `${p[0]},${p[1]}`).join(' ');
        parts.push(`<polyline class="indoor-route-casing" points="${points}" />`);
        parts.push(`<polyline class="indoor-route-line" points="${points}" />`);
      }
      if (segments.length) {
        const first = segments[0].points[0];
        parts.push(`<circle class="indoor-route-origin-dot" cx="${first[0]}" cy="${first[1]}" r="4.2" />`);
      }
    }

    if (state.fromKey !== state.toKey) {
      const origin = INDEX[state.campus].byKey.get(state.fromKey);
      const dest = INDEX[state.campus].byKey.get(state.toKey);
      if (origin && origin.level === fl.level) {
        const [mx, my] = teachMarkerPoint(origin, fl);
        parts.push(`<g class="indoor-marker indoor-marker--start" transform="translate(${mx} ${my})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">起</text></g>`);
      }
      if (dest && dest.level === fl.level) {
        const [mx, my] = teachMarkerPoint(dest, fl);
        parts.push(`<g class="indoor-marker indoor-marker--end" transform="translate(${mx} ${my})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">终</text></g>`);
      }
    } else {
      const loc = INDEX[state.campus].byKey.get(state.fromKey);
      if (loc && loc.level === fl.level) {
        const [mx, my] = teachMarkerPoint(loc, fl);
        parts.push(`<g class="indoor-marker indoor-marker--start indoor-marker--single" transform="translate(${mx} ${my})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">起</text></g>`);
      }
    }

    els.mapScene.innerHTML = parts.join('');
    els.mapBox.dataset.onRoute = routeUsable ? (route.steps.some((step) => step.kind === 'walk' && step.level === fl.level) ? 'true' : 'pass') : 'false';
    if (routeUsable) {
      const hasWalk = route.steps.some((step) => step.kind === 'walk' && step.level === fl.level);
      const passes = route.floors.includes(fl.level);
      els.mapHint.textContent = hasWalk ? '点击房间，可设为终点' : passes ? '此层为途经楼层，继续前往目的楼层' : '此层不在本次路线内，可继续浏览平面';
    } else if (route && route.same) {
      els.mapHint.textContent = '起点和终点相同，换个目的地试试';
    } else if (route && route.error) {
      els.mapHint.textContent = '暂时无法规划路线';
    } else {
      els.mapHint.textContent = '点击房间，可设为终点';
    }
  }

  function renderMap() {
    const building = state.building;
    const fl = floorOf(building, state.floor);
    const route = state.route;
    const routeUsable = route && !route.error && !route.same;
    els.map.classList.toggle('indoor-map--teach', building.layout === 'teach');
    if (building.layout === 'teach') {
      renderTeachMap(building, fl, route, routeUsable);
      return;
    }
    const parts = [];

    parts.push(`<rect class="indoor-plate" x="${G.plate.x}" y="${G.plate.y}" width="${G.plate.w}" height="${G.plate.h}" rx="28" />`);
    parts.push('<rect class="indoor-plate__line" x="48" y="48" width="664" height="336" rx="22" />');
    parts.push(`<text class="indoor-plate__stamp" x="704" y="78" text-anchor="end">${esc(building.campusName)} · ${fl.level}F</text>`);
    parts.push(`<rect class="indoor-corridor" x="${G.corridor.x}" y="${G.corridor.y}" width="${G.corridor.w}" height="${G.corridor.h}" rx="12" />`);
    parts.push(`<line class="indoor-corridor__axis" x1="${G.corridor.x + 16}" x2="${G.corridor.x + G.corridor.w - 16}" y1="${G.corridor.centerY + 1}" y2="${G.corridor.centerY + 1}" />`);
    parts.push('<text class="indoor-corridor__label" x="60" y="236">主走廊</text>');

    // 房间
    for (const room of fl.rooms) {
      const key = nodeKey(fl.level, room.id);
      const [x, y, width, height] = room.rect;
      const stateClass = key === state.fromKey ? ' is-origin' : '';
      const destClass = key === state.toKey ? ' is-destination' : '';
      const lines = roomLines(room);
      const lineHeight = 17;
      const startY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2 + 5;
      const [dx, dy] = room.door;
      parts.push(`<g class="indoor-room indoor-room--${esc(room.type)}${stateClass}${destClass}" data-location-key="${esc(key)}" data-room-type="${esc(room.type)}" tabindex="0" role="button" aria-label="${esc(`${fl.level}F ${room.name}，点击设为终点`)}">`);
      parts.push(`<title>${esc(`${room.name} · 点击设为终点`)}</title>`);
      parts.push(`<rect class="indoor-room__shape" x="${x}" y="${y}" width="${width}" height="${height}" rx="9" />`);
      parts.push(`<line class="indoor-room__tick" x1="${x + 12}" x2="${x + Math.min(30, width - 24)}" y1="${y + 12}" y2="${y + 12}" />`);
      lines.forEach((line, index) => {
        parts.push(`<text class="indoor-room__name" x="${round(x + width / 2, 1)}" y="${round(startY + index * lineHeight, 1)}" text-anchor="middle">${esc(line)}</text>`);
      });
      parts.push(`<line class="indoor-door" x1="${dx - 5}" x2="${dx + 5}" y1="${dy}" y2="${dy}" />`);
      parts.push('</g>');
    }

    // 楼梯与电梯
    for (const conn of building.connectors) {
      if (!conn.levels.includes(fl.level)) continue;
      const key = nodeKey(fl.level, conn.id);
      const [x, y, width, height] = conn.rect;
      const cx = x + width / 2;
      const cy = y + height / 2;
      const used = routeUsable && route.steps.some((step) => (step.kind === 'vertical' && step.connectorId === conn.id && routeCrossesLevel(step, fl.level)) || ((step.from && step.from.key === key) || (step.to && step.to.key === key)));
      const stateClass = key === state.fromKey ? ' is-origin' : '';
      const destClass = key === state.toKey ? ' is-destination' : '';
      parts.push(`<g class="indoor-connector indoor-connector--${conn.kind}${used ? ' is-on-route' : ''}${stateClass}${destClass}" data-location-key="${esc(key)}" data-connector-kind="${conn.kind}" tabindex="0" role="button" aria-label="${esc(`${conn.name}，${fl.name}，点击设为终点`)}">`);
      parts.push(`<title>${esc(`${conn.name} · 点击设为终点`)}</title>`);
      parts.push(`<rect class="indoor-connector__shape" x="${x}" y="${y}" width="${width}" height="${height}" rx="8" />`);
      if (conn.kind === 'stairs') {
        parts.push(`<path class="indoor-connector__icon" d="M${cx - 12} ${cy + 1}h6v-5h6v-5h6v-5h6" />`);
      } else {
        parts.push(`<rect class="indoor-connector__icon" x="${cx - 9}" y="${cy - 15}" width="18" height="18" rx="2" />`);
        parts.push(`<path class="indoor-connector__icon indoor-connector__arrows" d="M${cx - 4} ${cy - 6}l4-4 4 4M${cx - 4} ${cy + 1}l4 4 4-4" />`);
      }
      parts.push(`<text class="indoor-connector__label" x="${cx}" y="${y + height - 6}" text-anchor="middle">${esc(conn.short)}</text>`);
      parts.push('</g>');
    }

    // 可选的走廊标记（入口）
    for (const spot of fl.spots) {
      const key = nodeKey(fl.level, spot.id);
      const [px, py] = spot.point;
      const width = Math.max(70, spot.name.length * 10.6 + 24);
      const origin = key === state.fromKey;
      const dest = key === state.toKey;
      parts.push(`<g class="indoor-spot${origin ? ' is-origin' : ''}${dest ? ' is-destination' : ''}" data-location-key="${esc(key)}" data-spot="true" tabindex="0" role="button" aria-label="${esc(`${spot.name}，点击设为终点`)}">`);
      parts.push(`<title>${esc(`${spot.name} · 点击设为终点`)}</title>`);
      parts.push(`<rect class="indoor-spot__shape" x="${round(px - width / 2, 1)}" y="${py - 13}" width="${round(width, 1)}" height="26" rx="13" />`);
      parts.push(`<text class="indoor-spot__name" x="${px}" y="${py + 3.5}" text-anchor="middle">${esc(spot.name)}</text>`);
      parts.push('</g>');
    }

    // 步行路线
    if (routeUsable) {
      const segments = route.steps.filter((step) => step.kind === 'walk' && step.level === fl.level);
      for (const segment of segments) {
        const points = segment.points.map((p) => `${p[0]},${p[1]}`).join(' ');
        parts.push(`<polyline class="indoor-route-casing" points="${points}" />`);
        parts.push(`<polyline class="indoor-route-line" points="${points}" />`);
      }
      if (segments.length) {
        const first = segments[0].points[0];
        parts.push(`<circle class="indoor-route-origin-dot" cx="${first[0]}" cy="${first[1]}" r="4.2" />`);
      }
    }

    // 起点 / 终点图钉
    if (state.fromKey !== state.toKey) {
      const origin = INDEX[state.campus].byKey.get(state.fromKey);
      const dest = INDEX[state.campus].byKey.get(state.toKey);
      if (origin && origin.level === fl.level) {
        parts.push(`<g class="indoor-marker indoor-marker--start" transform="translate(${origin.point[0]} ${origin.point[1]})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">起</text></g>`);
      }
      if (dest && dest.level === fl.level) {
        parts.push(`<g class="indoor-marker indoor-marker--end" transform="translate(${dest.point[0]} ${dest.point[1]})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">终</text></g>`);
      }
    } else if (state.fromKey === state.toKey) {
      const loc = INDEX[state.campus].byKey.get(state.fromKey);
      if (loc && loc.level === fl.level) {
        parts.push(`<g class="indoor-marker indoor-marker--start indoor-marker--single" transform="translate(${loc.point[0]} ${loc.point[1]})" aria-hidden="true"><circle class="indoor-marker__halo" r="16" /><circle class="indoor-marker__disc" r="12.5" /><text class="indoor-marker__label" y="4.2" text-anchor="middle">起</text></g>`);
      }
    }

    els.mapScene.innerHTML = parts.join('');
    els.mapBox.dataset.onRoute = routeUsable ? (route.steps.some((step) => step.kind === 'walk' && step.level === fl.level) ? 'true' : 'pass') : 'false';
    if (routeUsable) {
      const hasWalk = route.steps.some((step) => step.kind === 'walk' && step.level === fl.level);
      const passes = route.floors.includes(fl.level);
      els.mapHint.textContent = hasWalk ? '点击房间，可设为终点' : passes ? '此层为途经楼层，继续前往目的楼层' : '此层不在本次路线内，可继续浏览平面';
    } else if (route && route.same) {
      els.mapHint.textContent = '起点和终点相同，换个目的地试试';
    } else if (route && route.error) {
      els.mapHint.textContent = '暂时无法规划路线';
    } else {
      els.mapHint.textContent = '点击房间，可设为终点';
    }
  }

  function setEndpoint(which, key) {
    if (!key || !indexFor(state.campus).byKey.has(key)) return;
    const oldFrom = state.fromKey;
    const oldTo = state.toKey;
    if (which === 'from') {
      if (key === oldTo) state.toKey = oldFrom;
      state.fromKey = key;
    } else if (key === oldFrom) {
      state.fromKey = oldTo;
      state.toKey = key;
    } else {
      state.toKey = key;
    }
    computeRoute(true);
  }

  /* 小屏上平面图可横向滑动，自动把当前层的路线（或起点）带到视野中央。 */
  function revealMapFocus() {
    if (!state || !els.mapScroll) return;
    const box = els.mapScroll;
    const max = box.scrollWidth - box.clientWidth;
    els.mapBox.dataset.scrollable = max > 8 ? 'true' : 'false';
    if (max <= 0) { box.scrollLeft = 0; return; }
    const xs = [];
    const route = state.route;
    if (route && !route.same && !route.error) {
      for (const step of route.steps) {
        if (step.kind === 'walk' && step.level === state.floor) {
          for (const p of step.points) xs.push(p[0]);
        }
      }
    }
    if (!xs.length) {
      for (const key of [state.fromKey, state.toKey]) {
        const loc = indexFor(state.campus).byKey.get(key);
        if (loc && loc.level === state.floor) xs.push(loc.point[0]);
      }
    }
    if (!xs.length) xs.push(380);
    const center = (Math.min(...xs) + Math.max(...xs)) / 2;
    const ratio = Math.max(0, Math.min(1, (center - 40) / 680));
    box.scrollLeft = Math.max(0, Math.min(max, ratio * box.scrollWidth - box.clientWidth / 2));
  }

  function computeRoute(resetFloor) {
    state.route = buildRoute(state.campus, state.fromKey, state.toKey, state.mode);
    const startLocation = indexFor(state.campus).byKey.get(state.fromKey);
    if (resetFloor || state.floor === null || state.floor === undefined) state.floor = startLocation ? startLocation.level : 1;
    renderAll();
  }

  function closeIndoor() {
    if (dialog.open) dialog.close();
  }

  function openIndoor(campus, trigger) {
    init();
    const key = DATA.buildings[campus] ? campus : 'wuchang';
    const building = DATA.buildings[key];
    lastTrigger = trigger || document.activeElement || entryBtn;
    state = {
      campus: key,
      building,
      fromKey: building.defaultFrom,
      toKey: building.defaultTo,
      mode: 'fastest',
      floor: null,
      route: null
    };
    dialog.dataset.campus = key;
    dialog.dataset.mode = state.mode;
    applyBuildingCopy(building);
    fillSelects();
    computeRoute(true);
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('indoor-open');
    dialog.scrollTop = 0;
    if (els.panel) els.panel.scrollTop = 0;
    requestAnimationFrame(revealMapFocus);
  }

  // 选完终点后地图会重绘并回到起点层；若新终点不在该层，把焦点交给终点下拉框，避免焦点掉到页面外。
  function restorePickFocus(key) {
    const restored = Array.from(dialog.querySelectorAll('[data-location-key]')).find((node) => node.dataset.locationKey === key);
    const target = restored && typeof restored.focus === 'function' ? restored : els.to;
    if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
  }

  function bindEvents() {
    entryBtn.addEventListener('click', () => openIndoor(document.body.dataset.campus || new URLSearchParams(location.search).get('campus') || 'wuchang', entryBtn));

    dialog.addEventListener('change', (event) => {
      if (!state) return;
      if (event.target === els.from) setEndpoint('from', event.target.value);
      else if (event.target === els.to) setEndpoint('to', event.target.value);
    });

    dialog.addEventListener('click', (event) => {
      if (!state) return;
      if (event.target === dialog) { closeIndoor(); return; }
      const actionEl = event.target.closest ? event.target.closest('[data-action]') : null;
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'close') { closeIndoor(); return; }
        if (action === 'building') {
          const id = actionEl.dataset.building;
          if (id && id !== state.campus && DATA.buildings[id]) openIndoor(id, lastTrigger);
          return;
        }
        if (action === 'swap') {
          const temp = state.fromKey;
          state.fromKey = state.toKey;
          state.toKey = temp;
          computeRoute(true);
          return;
        }
        if (action === 'mode') {
          const mode = actionEl.dataset.mode;
          if (mode && MODE_META[mode] && mode !== state.mode) {
            state.mode = mode;
            dialog.dataset.mode = mode;
            computeRoute(true);
          }
          return;
        }
        if (action === 'floor') {
          const level = Number(actionEl.dataset.floor);
          if (floorOf(state.building, level)) {
            state.floor = level;
            renderAll();
          }
          return;
        }
        if (action === 'step') {
          const index = Number(actionEl.dataset.stepIndex);
          const step = state.route && state.route.steps ? state.route.steps[index] : null;
          if (step) {
            state.floor = step.kind === 'vertical' ? step.targetFloor : step.level;
            renderAll();
          }
          return;
        }
      }

      const locationEl = event.target.closest ? event.target.closest('[data-location-key]') : null;
      if (locationEl && dialog.contains(locationEl)) {
        const key = locationEl.dataset.locationKey;
        setEndpoint('to', key);
        restorePickFocus(key);
      }
    });

    dialog.addEventListener('keydown', (event) => {
      if (!state) return;
      if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.matches && event.target.matches('[data-location-key]')) {
        event.preventDefault();
        const key = event.target.dataset.locationKey;
        setEndpoint('to', key);
        restorePickFocus(key);
      }
    });

    dialog.addEventListener('close', () => {
      document.body.classList.remove('indoor-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function' && lastTrigger.isConnected) {
        lastTrigger.focus({ preventScroll: true });
      }
      lastTrigger = null;
    });
  }

  function init() {
    if (booted) return;
    booted = true;
    mountShell();
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 供测试与后续扩展使用的只读接口（不改变界面状态）。
  window.IndoorNav = Object.freeze({
    open: (campus) => openIndoor(campus, entryBtn),
    close: closeIndoor,
    plan: (campus, fromKey, toKey, mode) => buildRoute(campus, fromKey, toKey, mode),
    locations: (campus) => indexFor(campus).list.map((loc) => ({ key: loc.key, level: loc.level, name: loc.name, kind: loc.kind }))
  });
})();
