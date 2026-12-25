/* 首义行 · 步行路线计算（无依赖，可在浏览器和 Node 中运行） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const nav = factory(require('./campus-data.js'));
    nav.create = factory;
    module.exports = nav;
  } else {
    root.CampusNav = factory(root.CampusData);
    root.CampusNav.create = factory;
    root.CampusNavJiayu = root.CampusDataJiayu ? factory(root.CampusDataJiayu) : null;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function makeNavigation(DATA) {
  'use strict';

  const WALK_SPEED_M_PER_MIN = 72;
  const KCAL_PER_METRE = 0.062;

  const MODES = {
    recommended: {
      id: 'recommended', label: '推荐', hint: '均衡距离与树荫，适合大多数时候。',
      weight: 0.38,
    },
    shade: {
      id: 'shade', label: '林荫优先', hint: '宁可多走一点，也尽量走在树荫下。',
      weight: 3.4,
    },
    shortest: {
      id: 'shortest', label: '最短', hint: '只计算距离，不绕路。',
      weight: 0,
    },
  };

  const nodes = DATA.graph.nodes;
  const edges = DATA.graph.edges;
  const places = DATA.places;
  const placeById = Object.fromEntries(places.map((p) => [p.id, p]));

  const adjacency = Array.from({ length: nodes.length }, () => []);
  edges.forEach((e, i) => {
    adjacency[e.a].push({ to: e.b, edge: i });
    adjacency[e.b].push({ to: e.a, edge: i });
  });

  function edgeCost(edge, weight) {
    const deficit = 1 - Math.max(0, Math.min(1, edge.shade));
    return edge.length * (1 + weight * deficit * deficit);
  }

  function shortestPath(startNode, endNode, mode) {
    const n = nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const prevNode = new Int32Array(n).fill(-1);
    const prevEdge = new Int32Array(n).fill(-1);
    const used = new Uint8Array(n);
    dist[startNode] = 0;

    // 节点数不足 300，用简单的 O(n²) Dijkstra 足够快，也便于调试。
    for (let iter = 0; iter < n; iter++) {
      let u = -1;
      let best = Infinity;
      for (let i = 0; i < n; i++) {
        if (!used[i] && dist[i] < best) { best = dist[i]; u = i; }
      }
      if (u === -1) break;
      used[u] = 1;
      if (u === endNode) break;
      for (const step of adjacency[u]) {
        if (used[step.to]) continue;
        const edge = edges[step.edge];
        const cand = dist[u] + edgeCost(edge, mode.weight);
        // 距离相同时优先少的接入段 / 更连续的路线（路径更干净）。
        if (cand < dist[step.to] - 1e-9) {
          dist[step.to] = cand;
          prevNode[step.to] = u;
          prevEdge[step.to] = step.edge;
        }
      }
    }
    if (!Number.isFinite(dist[endNode])) return null;

    const edgeIndices = [];
    let cur = endNode;
    while (cur !== startNode) {
      const ei = prevEdge[cur];
      if (ei < 0) return null;
      edgeIndices.push(ei);
      cur = prevNode[cur];
    }
    edgeIndices.reverse();
    return edgeIndices;
  }

  function formatDistance(m) {
    if (!Number.isFinite(m)) return '—';
    if (m < 100) return `${Math.round(m)} m`;
    if (m < 1000) return `${Math.round(m / 10) * 10} m`;
    const km = m / 1000;
    return `${km >= 10 ? km.toFixed(0) : km.toFixed(2).replace(/\.?0+$/, '')} km`;
  }

  function formatMinutes(min) {
    if (!Number.isFinite(min)) return '—';
    if (min < 60) return `${min} 分钟`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
  }

  const DIRECTION_NAMES = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  // 武昌数据沿用源模型的“北为 y 正向”；嘉鱼数据绘制为屏幕坐标（y 向下），
  // 通过 meta.northSign = -1 换算为真实方位，确保南北表述与地图指北针一致。
  const NORTH_SIGN = DATA.meta && DATA.meta.northSign === -1 ? -1 : 1;
  function directionInfo(points) {
    let dx = 0, dy = 0;
    for (let i = 1; i < points.length; i++) {
      dx = points[i].x - points[i - 1].x;
      dy = NORTH_SIGN * (points[i].y - points[i - 1].y);
      if (Math.hypot(dx, dy) > 0.5) break;
    }
    const bearing = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
    const name = DIRECTION_NAMES[Math.round(bearing / 45) % 8];
    return { bearing, name, text: `向${name}` };
  }

  function shadeLabel(shade) {
    if (shade >= 0.78) return '绿荫相伴';
    if (shade >= 0.62) return '树荫较多';
    if (shade >= 0.48) return '有一些树荫';
    return '遮荫较少';
  }

  function samePoint(a, b) {
    return Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;
  }
  function appendPoint(list, p) {
    if (!list.length || !samePoint(list[list.length - 1], p)) list.push({ x: p.x, y: p.y });
  }

  function planRoute(fromId, toId, modeId) {
    const from = placeById[fromId];
    const to = placeById[toId];
    const mode = MODES[modeId] || MODES.recommended;
    if (!from || !to) throw new Error('找不到起点或终点');
    if (from.id === to.id) {
      return {
        fromId: from.id, toId: to.id, modeId: mode.id, modeLabel: mode.label, samePlace: true,
        distance: 0, distanceText: formatDistance(0), minutes: 0, minutesText: '0 分钟',
        kcal: 0, shadePct: 100, steps: [], walkStepCount: 0,
        path: [{ x: nodes[from.node].x, y: nodes[from.node].y }], syntheticPct: 0,
      };
    }

    const edgeIndices = shortestPath(from.node, to.node, mode);
    if (!edgeIndices) throw new Error('暂未找到可步行路线');

    // 1）沿边序列重建为一条连续折线，并计算基础指标。
    let curNode = from.node;
    const path = [{ x: nodes[curNode].x, y: nodes[curNode].y }];
    let totalLength = 0, shadeWeighted = 0, syntheticLength = 0;
    for (const ei of edgeIndices) {
      const e = edges[ei];
      const nextNode = e.a === curNode ? e.b : e.a;
      const p = nodes[nextNode];
      appendPoint(path, p);
      totalLength += e.length;
      shadeWeighted += e.length * e.shade;
      if (e.synthetic) syntheticLength += e.length;
      curNode = nextNode;
    }

    // 2）把连续、同名且同类型的边合并成一组“沿某路步行”的指引。
    const groups = [];
    curNode = from.node;
    for (const ei of edgeIndices) {
      const e = edges[ei];
      const nextNode = e.a === curNode ? e.b : e.a;
      const fromPoint = nodes[curNode], toPoint = nodes[nextNode];
      let group;
      if (e.access) {
        // 接入段只应出现在路线首尾；若两端恰为同一段仍分别成组。
        const isStart = groups.length === 0;
        group = { type: isStart ? 'access-start' : 'access-end', access: true, edges: [ei], points: [{ ...fromPoint }, { ...toPoint }], length: e.length, shade: e.shade, synthetic: false, name: e.name };
        groups.push(group);
      } else {
        const last = groups[groups.length - 1];
        if (last && !last.access && last.name === e.name && last.kind === e.kind) {
          group = last;
        } else {
          group = { type: 'road', access: false, edges: [], points: [{ ...fromPoint }], length: 0, weighted: 0, shade: 0, synthetic: Boolean(e.synthetic), name: e.name, kind: e.kind };
          groups.push(group);
        }
        group.edges.push(ei);
        appendPoint(group.points, toPoint);
        group.length += e.length;
        group.weighted += e.length * e.shade;
        group.shade = group.weighted / Math.max(group.length, 0.001);
      }
      curNode = nextNode;
    }

    // 3）生成展示用的分段步骤。
    const steps = [];
    const roadGroups = groups.filter((g) => g.type === 'road');
    const firstRoadName = roadGroups[0]?.name || '步行道';
    const prevRoadName = roadGroups[roadGroups.length - 1]?.name || '步行道';
    for (const g of groups) {
      if (g.type === 'access-start') {
        if (g.length > 0.35) {
          const dir = directionInfo(g.points);
          steps.push({
            type: 'depart', category: 'access', name: g.name, title: `从${from.title}出发`,
            detail: `接驳至${firstRoadName}`, distance: g.length, distanceText: formatDistance(g.length),
            shade: g.shade, shadeLabel: shadeLabel(g.shade), synthetic: false, bearing: dir.bearing,
            direction: dir.text, points: g.points, position: g.points[0],
          });
        }
      } else if (g.type === 'road') {
        const dir = directionInfo(g.points);
        const parts = [shadeLabel(g.shade)];
        if (g.synthetic) parts.push('示意步道');
        steps.push({
          type: 'walk', category: g.kind, name: g.name, title: `沿${g.name}${dir.text}步行`,
          detail: parts.join(' · '), distance: g.length, distanceText: formatDistance(g.length),
          shade: g.shade, shadeLabel: shadeLabel(g.shade), synthetic: g.synthetic, bearing: dir.bearing,
          direction: dir.text, points: g.points, position: g.points[0],
        });
      } else if (g.type === 'access-end') {
        if (g.length > 0.35) {
          const dir = directionInfo(g.points);
          steps.push({
            type: 'arrive', category: 'access', name: g.name, title: `步行至${to.title}`,
            detail: `从${prevRoadName}接入 · 示意入口`, distance: g.length, distanceText: formatDistance(g.length),
            shade: g.shade, shadeLabel: shadeLabel(g.shade), synthetic: false, bearing: dir.bearing,
            direction: dir.text, points: g.points, position: g.points[0],
          });
        }
      }
    }
    steps.push({
      type: 'finish', category: 'finish', name: '', title: `到达${to.title}`, detail: to.fact || '已到达目的地',
      distance: 0, distanceText: '', shade: null, shadeLabel: '', synthetic: false, bearing: null,
      direction: '', points: [], position: { x: nodes[to.node].x, y: nodes[to.node].y },
    });

    // 4）为导航模式标注每一段“从哪里开始、到哪里结束”。
    let cumulative = 0;
    for (const step of steps) {
      step.startM = cumulative;
      cumulative += step.distance;
      step.endM = cumulative;
    }

    const minutes = Math.max(1, Math.ceil(totalLength / WALK_SPEED_M_PER_MIN));
    const kcal = Math.max(1, Math.round(totalLength * KCAL_PER_METRE));
    const shadePct = Math.max(0, Math.min(100, Math.round((shadeWeighted / Math.max(totalLength, 0.001)) * 100)));
    const countWalk = steps.filter((s) => s.type !== 'finish').length;

    return {
      fromId: from.id, toId: to.id, modeId: mode.id, modeLabel: mode.label, samePlace: false,
      distance: totalLength, distanceText: formatDistance(totalLength),
      minutes, minutesText: formatMinutes(minutes), kcal, shadePct,
      shadeLabel: shadeLabel(shadeWeighted / Math.max(totalLength, 0.001)),
      steps, walkStepCount: countWalk, path, syntheticPct: Math.round((syntheticLength / Math.max(totalLength, 0.001)) * 100),
      edgeSequence: edgeIndices.slice(),
    };
  }

  // 从手机定位点出发：把定位点作为临时起点，用示意接驳线连到最近的路网节点。
  // 只在内存里复制一份小图，不修改 DATA，也不影响原有的地点到地点规划。
  const CURRENT_LOCATION_ID = '__current_location__';
  const CURRENT_LOCATION_ANCHORS = 6;

  function networkNodeIndices() {
    const connected = new Set();
    edges.forEach((edge) => {
      if (edge.access) return;
      connected.add(edge.a);
      connected.add(edge.b);
    });
    // 极端情况下也允许接入只有 access 边的节点，避免无路可算。
    if (!connected.size) edges.forEach((edge) => { connected.add(edge.a); connected.add(edge.b); });
    return Array.from(connected);
  }

  function navigationForPoint(point) {
    if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) {
      throw new Error('当前位置坐标无效');
    }
    const px = Number(point.x);
    const py = Number(point.y);
    const candidates = networkNodeIndices().map((node) => {
      const at = nodes[node];
      return { node, x: at.x, y: at.y, distance: Math.hypot(at.x - px, at.y - py) };
    }).sort((a, b) => a.distance - b.distance).slice(0, CURRENT_LOCATION_ANCHORS);
    if (!candidates.length) throw new Error('附近没有可用的步行路网');

    const virtualNodeIndex = nodes.length;
    const virtualPlace = {
      id: CURRENT_LOCATION_ID, title: '当前位置', fullName: '我的位置',
      description: '由手机定位得到的当前位置，接驳段为示意直线。',
      fact: '定位仅供校园内步行参考，请以现场为准。', pin: [px, py],
      category: 'service', aliases: ['我的位置'], node: virtualNodeIndex
    };
    const anchorEdges = candidates.map((candidate) => ({
      a: candidate.node, b: virtualNodeIndex,
      length: Math.max(0.01, Math.round(candidate.distance * 100) / 100),
      roadId: 'current-location-access', name: '当前位置接驳', kind: 'footway',
      shade: 0.45, synthetic: false, access: true
    }));
    const temporaryData = {
      ...DATA,
      places: [...places, virtualPlace],
      graph: {
        ...DATA.graph,
        nodes: [...nodes, { x: px, y: py }],
        edges: [...edges, ...anchorEdges]
      }
    };
    return { nav: makeNavigation(temporaryData), virtualPlace, candidates };
  }

  function planRouteFromPoint(point, toId, modeId) {
    const to = placeById[toId];
    if (!to) throw new Error('找不到终点');
    const { nav, candidates } = navigationForPoint(point);
    const result = nav.planRoute(CURRENT_LOCATION_ID, toId, modeId);
    result.fromId = CURRENT_LOCATION_ID;
    result.fromCurrentLocation = true;
    result.location = { x: Number(point.x), y: Number(point.y) };
    result.locationAnchor = { x: candidates[0].x, y: candidates[0].y };
    return result;
  }

  function compareModesFromPoint(point, toId) {
    return Object.keys(MODES).map((modeId) => {
      const r = planRouteFromPoint(point, toId, modeId);
      return {
        modeId, modeLabel: MODES[modeId].label, distance: r.distance, distanceText: r.distanceText,
        minutes: r.minutes, minutesText: r.minutesText, shadePct: r.shadePct, steps: r.steps.length,
      };
    });
  }

  function compareModes(fromId, toId) {
    return Object.keys(MODES).map((modeId) => {
      const r = planRoute(fromId, toId, modeId);
      return {
        modeId, modeLabel: MODES[modeId].label, distance: r.distance, distanceText: r.distanceText,
        minutes: r.minutes, minutesText: r.minutesText, shadePct: r.shadePct, steps: r.steps.length,
      };
    });
  }

  return {
    DATA, MODES, WALK_SPEED_M_PER_MIN, KCAL_PER_METRE,
    placeById, planRoute, compareModes, planRouteFromPoint, compareModesFromPoint,
    formatDistance, formatMinutes, directionInfo, shadeLabel,
  };
});
