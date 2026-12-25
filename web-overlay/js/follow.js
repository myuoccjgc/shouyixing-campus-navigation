/*
 * 首义行 · 实时步行跟随引擎
 * 纯本地计算：把连续的定位点投影到当前路线，估计剩余路程，判断偏航和到达。
 * 不访问网络，也不直接调用定位 API；app.js 负责 watchPosition、界面与重算。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CampusFollow = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULTS = {
    walkSpeed: 72,
    goodAccuracy: 45,
    fairAccuracy: 80,
    maxArrivalAccuracy: 60,
    arrivalMin: 12,
    arrivalMax: 28,
    arrivalAccuracyFactor: 0.7,
    arrivalFixes: 2,
    nearMeters: 30,
    offRouteBase: 24,
    offRouteMax: 70,
    offRouteAccuracyFactor: 1.25,
    offRouteFixes: 2,
    offRouteMs: 2000,
    rerouteCooldownMs: 8000,
    searchWindow: 80,
    minHeadingMove: 1.2
  };

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function normalizeHeading(value) {
    if (!Number.isFinite(value)) return null;
    return ((value % 360) + 360) % 360;
  }

  // 屏幕坐标 y 向下、两校区地图上方均为北。CSS rotate 正值是顺时针。
  function headingFromVector(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx, dy) < 1e-6) return null;
    return normalizeHeading(Math.atan2(dx, -dy) * 180 / Math.PI);
  }

  function sanitizePoints(points) {
    const out = [];
    (points || []).forEach((point) => {
      if (!point) return;
      const x = Number(Array.isArray(point) ? point[0] : point.x);
      const y = Number(Array.isArray(point) ? point[1] : point.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const last = out[out.length - 1];
      if (last && Math.hypot(x - last.x, y - last.y) < 0.01) return;
      out.push({ x, y });
    });
    return out;
  }

  function buildTrack(points) {
    const clean = sanitizePoints(points);
    const cumulative = [0];
    for (let i = 1; i < clean.length; i += 1) {
      cumulative.push(cumulative[i - 1] + Math.hypot(clean[i].x - clean[i - 1].x, clean[i].y - clean[i - 1].y));
    }
    return { points: clean, cumulative, total: cumulative[cumulative.length - 1] || 0 };
  }

  function projectToTrack(track, point, hint = null, windowMetres = DEFAULTS.searchWindow) {
    const points = track.points;
    if (!points.length) return null;
    if (points.length === 1) {
      const only = points[0];
      return {
        along: 0, distance: Math.hypot(point.x - only.x, point.y - only.y),
        projection: { x: only.x, y: only.y }, segmentIndex: 0, trackHeading: null,
        distanceToEnd: Math.hypot(point.x - only.x, point.y - only.y)
      };
    }
    const candidates = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lengthSq = dx * dx + dy * dy;
      if (lengthSq < 1e-9) continue;
      const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq, 0, 1);
      const qx = a.x + dx * t;
      const qy = a.y + dy * t;
      const distance = Math.hypot(point.x - qx, point.y - qy);
      const segmentLength = Math.sqrt(lengthSq);
      candidates.push({
        along: track.cumulative[i] + segmentLength * t,
        distance, projection: { x: qx, y: qy }, segmentIndex: i,
        trackHeading: headingFromVector(dx, dy)
      });
    }
    if (!candidates.length) return null;
    let pool = candidates;
    if (Number.isFinite(hint) && Number.isFinite(windowMetres)) {
      const local = candidates.filter((candidate) => Math.abs(candidate.along - hint) <= windowMetres);
      if (local.length) pool = local;
    }
    let best = pool[0];
    for (let i = 1; i < pool.length; i += 1) {
      const candidate = pool[i];
      const delta = candidate.distance - best.distance;
      if (delta < -1e-7) best = candidate;
      else if (Math.abs(delta) <= 1e-7 && hint != null
        && Math.abs(candidate.along - hint) < Math.abs(best.along - hint)) best = candidate;
    }
    best.distanceToEnd = Math.hypot(point.x - points[points.length - 1].x, point.y - points[points.length - 1].y);
    return best;
  }

  function createTracker(route, points, options = {}) {
    const settings = Object.assign({}, DEFAULTS, options || {});
    let routeRef = route;
    let track = buildTrack(points && points.length ? points : (route && route.path) || []);
    let along = 0;
    let hint = null;
    let lastRerouteAt = -Infinity;
    let offCount = 0;
    let offSince = null;
    let arrivalCount = 0;
    let arrived = false;
    let heading = null;
    let previous = null;
    let lastTimestamp = null;
    let fixCount = 0;
    let acceptedCount = 0;
    let lastQuality = 'good';
    let lastAccuracy = null;
    let distanceToEnd = track.total;

    function suggestedStepIndex(nominalM) {
      const steps = routeRef && routeRef.steps ? routeRef.steps : [];
      if (steps.length <= 1) return 0;
      const maxAuto = steps.length - 2;
      let index = 0;
      for (let i = 0; i <= maxAuto; i += 1) {
        // endM 是这一步结束时的沿路里程：走完一段，下一步才是当前指引。
        // 旧逻辑把“刚走完的段”当成了当前段，长路口会让提示慢一整段。
        const endM = Number(steps[i].endM);
        if (!Number.isFinite(endM)) break;
        if (endM + 0.25 > nominalM) break;
        index = i + 1;
      }
      return clamp(index, 0, maxAuto);
    }

    // 重算后从新路线重新投影；保留冷却计时与连续定位方向，避免立刻反复重算。
    function resetRoute(nextRoute, nextPoints, resetOptions = {}) {
      routeRef = nextRoute;
      track = buildTrack(nextPoints && nextPoints.length ? nextPoints : (nextRoute && nextRoute.path) || []);
      along = 0;
      hint = null;
      offCount = 0;
      offSince = null;
      arrivalCount = 0;
      arrived = false;
      distanceToEnd = track.total;
      if (resetOptions.fresh) {
        lastRerouteAt = -Infinity;
        previous = null;
        lastTimestamp = null;
        heading = null;
        fixCount = 0;
        acceptedCount = 0;
        lastAccuracy = null;
        lastQuality = 'good';
      }
    }

    function result(extra = {}) {
      const remaining = arrived ? 0 : Math.max(0, track.total - along);
      const nominalM = track.total > 0 ? clamp(along / track.total, 0, 1) * (Number(routeRef && routeRef.distance) || track.total) : 0;
      return Object.assign({
        accepted: true, quality: lastQuality, accuracy: lastAccuracy,
        along, remaining, remainingMinutes: remaining <= 0.05 ? 0 : Math.max(1, Math.ceil(remaining / settings.walkSpeed)),
        ratio: track.total > 0 ? clamp(along / track.total, 0, 1) : 0,
        nominalM, stepIndex: suggestedStepIndex(nominalM), heading,
        distanceToEnd, near: remaining <= settings.nearMeters || distanceToEnd <= settings.nearMeters,
        offRoute: false, needsReroute: false, arrived, newlyArrived: false,
        fixCount, acceptedCount
      }, extra);
    }

    function update(fix, context = {}) {
      const x = Number(fix && fix.x);
      const y = Number(fix && fix.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return Object.assign(result({ accepted: false, reason: 'invalid_point' }), { newlyArrived: false, needsReroute: false });
      }
      const timestamp = Number.isFinite(Number(fix.timestamp)) ? Number(fix.timestamp) : Date.now();
      const rawAccuracy = Number(fix.accuracy);
      const accuracy = Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? rawAccuracy : 50;
      const quality = accuracy <= settings.goodAccuracy ? 'good' : (accuracy <= settings.fairAccuracy ? 'fair' : 'weak');
      lastQuality = quality;
      lastAccuracy = accuracy;
      fixCount += 1;
      acceptedCount += 1;

      const dx = previous ? x - previous.x : 0;
      const dy = previous ? y - previous.y : 0;
      const moved = previous ? Math.hypot(dx, dy) : 0;
      const deviceHeading = normalizeHeading(Number(fix.heading));
      if (previous && moved >= settings.minHeadingMove && lastTimestamp != null && timestamp > lastTimestamp) {
        heading = headingFromVector(dx, dy);
      } else if (deviceHeading != null && Number.isFinite(Number(fix.heading))) {
        heading = deviceHeading;
      }
      previous = { x, y };
      lastTimestamp = timestamp;

      // 精度太差时仍显示蓝点，但不推进步数、不判定到达，也不触发偏航重算。
      if (quality === 'weak' || track.total <= 0) {
        arrivalCount = 0;
        offCount = 0;
        offSince = null;
        return result({ weak: true });
      }

      const projection = projectToTrack(track, { x, y }, hint, settings.searchWindow);
      if (!projection) return result({ accepted: false, reason: 'no_route' });
      along = clamp(projection.along, 0, track.total);
      hint = along;
      distanceToEnd = projection.distanceToEnd;

      const arrivalRadius = clamp(Math.max(settings.arrivalMin, accuracy * settings.arrivalAccuracyFactor), settings.arrivalMin, settings.arrivalMax);
      const remainingNow = Math.max(0, track.total - along);
      const nearEnd = remainingNow <= arrivalRadius || distanceToEnd <= arrivalRadius;
      if (accuracy <= settings.maxArrivalAccuracy && nearEnd) {
        arrivalCount += 1;
        if (!arrived && arrivalCount >= settings.arrivalFixes) arrived = true;
      } else if (!arrived) {
        arrivalCount = 0;
      }
      if (arrived) {
        along = track.total;
        offCount = 0;
        offSince = null;
        return result({ newlyArrived: arrivalCount === settings.arrivalFixes, arrived: true });
      }

      const threshold = clamp(Math.max(settings.offRouteBase, accuracy * settings.offRouteAccuracyFactor), settings.offRouteBase, settings.offRouteMax);
      let needsReroute = false;
      if (projection.distance > threshold) {
        if (offCount === 0) offSince = timestamp;
        offCount += 1;
        if (offCount >= settings.offRouteFixes && timestamp - offSince >= settings.offRouteMs
          && timestamp - lastRerouteAt >= settings.rerouteCooldownMs) {
          needsReroute = true;
          lastRerouteAt = timestamp;
        }
      } else {
        offCount = 0;
        offSince = null;
      }

      // 若调用方刚手动切步，以 index 为参照；纯引擎只给建议，由 app 只向前推进。
      const suggested = suggestedStepIndex(Number(routeRef.distance) * (track.total > 0 ? along / track.total : 0));
      return result({
        stepIndex: suggested, offRoute: projection.distance > threshold, offRouteDistance: projection.distance,
        offRouteThreshold: threshold, needsReroute
      });
    }

    return {
      update, resetRoute,
      snapshot: () => result(),
      get track() { return track; },
      thresholds: settings
    };
  }

  return {
    DEFAULTS, buildTrack, projectToTrack, createTracker, headingFromVector, normalizeHeading
  };
}));
