/*
 * 首义行 · 手机朝向引擎
 * 把指南针 / 方向传感器给出的航向做圆周平滑，供地图旋转使用。
 * 纯本地计算、不访问网络。输入航向为罗盘方位角：0°=北、90°=东、180°=南、270°=西。
 * 注意：设备朝向（手机顶部指向哪里）和 GPS 行进方向是两回事，app.js 会分别保存。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CampusCompass = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULTS = {
    // 指数平滑时间常数：越大越稳、越小越跟手；30 Hz 下约 0.18~0.22 的更新权重。
    smoothingMs: 120,
    // 超过这段时间没有新读数，视为信号中断；保留最后朝向，不再转动地图。
    staleMs: 2600,
    // 传感器自报的航向误差（度）超过它时冻结地图转向。没有误差字段的设备按可用处理。
    weakAccuracyDeg: 45
  };

  function finiteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  /** 任意角度归一到 [0, 360)。无效输入返回 null。 */
  function normalizeHeading(value) {
    if (!finiteNumber(value)) return null;
    let result = value % 360;
    if (result < 0) result += 360;
    if (Object.is(result, -0)) result = 0;
    return result;
  }

  /** 地图画面的旋转角度归一到 [-180, 180)，负数表示逆时针。 */
  function normalizeRotation(value) {
    const heading = normalizeHeading(value);
    if (heading === null) return null;
    return heading >= 180 ? heading - 360 : heading;
  }

  /** 从 from 转到 to 的最短圆周差，范围 [-180, 180)。 */
  function shortestDelta(from, to) {
    if (!finiteNumber(from) || !finiteNumber(to)) return 0;
    let delta = (to - from) % 360;
    if (delta >= 180) delta -= 360;
    if (delta < -180) delta += 360;
    return delta;
  }

  /** 两个航向之间取最短弧做插值，避免 359° ↔ 1° 时绕一大圈。 */
  function blendHeading(from, to, alpha) {
    const a = normalizeHeading(from);
    const b = normalizeHeading(to);
    if (a === null) return b;
    if (b === null) return a;
    return normalizeHeading(a + shortestDelta(a, b) * clamp(alpha, 0, 1));
  }

  /** 当前画面旋转角度向目标角度靠拢，保持角度在 [-180, 180)。 */
  function approachRotation(current, target, alpha) {
    const a = normalizeRotation(current);
    const b = normalizeRotation(target);
    if (a === null) return b;
    if (b === null) return a;
    return normalizeRotation(a + shortestDelta(a, b) * clamp(alpha, 0, 1));
  }

  /**
   * 手机朝东（heading=90）时，地图应逆时针转 90° 才能让东边朝上。
   * 地图旋转角 = -航向，并归一到 [-180, 180)。
   */
  function rotationForHeading(heading) {
    const value = normalizeHeading(heading);
    return value === null ? null : normalizeRotation(-value);
  }

  /**
   * 把浏览器 DeviceOrientation 事件转成统一样本。
   * - iOS / WebKit：webkitCompassHeading 直接是以北为 0、顺时针的航向。
   * - 标准绝对朝向：alpha 绕 z 轴逆时针增长，所以航向 = 360 - alpha。
   * - 只有相对 alpha 的普通 deviceorientation（非绝对）不足以指北，返回 null，宁可不转也不乱指。
   */
  function fromDeviceOrientation(event, options = {}) {
    if (!event || typeof event !== 'object') return null;
    const webkitHeading = event.webkitCompassHeading;
    if (webkitHeading !== undefined && webkitHeading !== null) {
      const heading = normalizeHeading(Number(webkitHeading));
      if (heading !== null && Number.isFinite(Number(webkitHeading)) && Number(webkitHeading) >= 0) {
        const rawAccuracy = Number(event.webkitCompassAccuracy);
        return {
          heading,
          accuracyDeg: Number.isFinite(rawAccuracy) && rawAccuracy >= 0 ? rawAccuracy : null,
          source: 'webkit'
        };
      }
    }
    const absolute = options.absoluteEvent === true || event.absolute === true;
    if (!absolute) return null;
    if (event.alpha === undefined || event.alpha === null || !Number.isFinite(Number(event.alpha))) return null;
    const heading = normalizeHeading(360 - Number(event.alpha));
    if (heading === null) return null;
    const rawAccuracy = Number(event.webkitCompassAccuracy);
    return {
      heading,
      accuracyDeg: Number.isFinite(rawAccuracy) && rawAccuracy >= 0 ? rawAccuracy : null,
      source: 'absolute-alpha'
    };
  }

  /**
   * 航向平滑器。每次 push 一个样本，返回同一时刻的快照。
   * 状态：idle（还没读数）/ active（稳定跟随）/ weak（传感器报告精度不足，冻结朝向）/
   *       stale（一段时间没有新读数，冻结朝向）。
   * 弱精度时不会把坏读数混进平滑结果；已经得到的上一次可靠航向会保留下来。
   */
  function createHeadingTracker(options = {}) {
    const settings = { ...DEFAULTS, ...options };
    const getNow = typeof options.now === 'function' ? options.now : () => Date.now();
    let filtered = null;
    let rawHeading = null;
    let accuracyDeg = null;
    let acceptedAt = null;
    let lastSeenAt = null;
    let samples = 0;
    let accepted = 0;
    let rejected = 0;
    let lastUsable = false;

    function snapshot(at) {
      const time = finiteNumber(at) ? at : getNow();
      let state = 'idle';
      if (samples) {
        if (lastSeenAt !== null && time - lastSeenAt > settings.staleMs) state = 'stale';
        else if (!lastUsable || acceptedAt === null) state = 'weak';
        else state = 'active';
      }
      return {
        state,
        quality: state,
        heading: filtered,
        rawHeading,
        accuracyDeg,
        ageMs: lastSeenAt === null ? null : Math.max(0, time - lastSeenAt),
        acceptedAt,
        samples,
        accepted,
        rejected
      };
    }

    function push(sample, at) {
      const time = finiteNumber(at) ? at : getNow();
      const numericHeading = Number(sample && sample.heading);
      const hasHeading = Boolean(sample) && sample.heading !== null && sample.heading !== undefined
        && sample.heading !== '' && Number.isFinite(numericHeading);
      const heading = normalizeHeading(hasHeading ? numericHeading : null);
      if (heading === null) return snapshot(time);
      const previousSeen = lastSeenAt;
      lastSeenAt = time;
      samples += 1;
      rawHeading = heading;
      const rawAccuracy = sample && sample.accuracyDeg !== undefined && sample.accuracyDeg !== null ? Number(sample.accuracyDeg) : NaN;
      accuracyDeg = Number.isFinite(rawAccuracy) && rawAccuracy >= 0 ? rawAccuracy : null;
      const usable = !(sample && sample.usable === false) && !(accuracyDeg !== null && accuracyDeg > settings.weakAccuracyDeg);
      if (!usable) {
        rejected += 1;
        lastUsable = false;
        return snapshot(time);
      }
      accepted += 1;
      lastUsable = true;
      if (filtered === null || acceptedAt === null) {
        filtered = heading;
      } else {
        const elapsed = previousSeen === null ? settings.smoothingMs : Math.max(0, time - previousSeen);
        const alpha = 1 - Math.exp(-elapsed / Math.max(1, settings.smoothingMs));
        filtered = blendHeading(filtered, heading, alpha);
      }
      acceptedAt = time;
      return snapshot(time);
    }

    function peek(at) {
      return snapshot(at === undefined ? getNow() : at);
    }

    function reset() {
      filtered = null;
      rawHeading = null;
      accuracyDeg = null;
      acceptedAt = null;
      lastSeenAt = null;
      samples = 0;
      accepted = 0;
      rejected = 0;
      lastUsable = false;
    }

    return { push, peek, reset, settings };
  }

  return {
    DEFAULTS,
    normalizeHeading,
    normalizeRotation,
    shortestDelta,
    blendHeading,
    approachRotation,
    rotationForHeading,
    fromDeviceOrientation,
    createHeadingTracker
  };
}));
