/*
 * 首义行 · 校园定位坐标换算（无依赖，可在浏览器和 Node 中运行）
 *
 * 手机/浏览器返回 WGS-84 经纬度；这里只做本地坐标换算，不请求任何网络服务。
 * 两套参数均由原始地图资料的配准信息推导，属于近似定位，不代表测绘精度。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.CampusGeo = factory();
    if (root.CampusNav && typeof root.CampusNav === 'object') root.CampusNav.Geo = root.CampusGeo;
    if (root.CampusNavJiayu && typeof root.CampusNavJiayu === 'object') root.CampusNavJiayu.Geo = root.CampusGeo;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEG = Math.PI / 180;
  const CAMPUSES = {
    wuchang: {
      id: 'wuchang', label: '武昌校区', lat0: 30.49, lon0: 114.3025, kind: 'local'
    },
    jiayu: {
      id: 'jiayu', label: '嘉鱼校区', lat0: 29.9584, lon0: 113.95248, kind: 'blender',
      // Blender 场景元数据：北向在当前 XY 平面为 n；东向取顺时针旋转 90°。
      // app 坐标 = [rawX, -rawY]，最终写出经纬度 → app 的系数。
      m: [
        [-0.81604214, -0.57799241],
        [-0.57799241, 0.81604214]
      ]
    }
  };

  function campusConfig(campus) {
    const config = CAMPUSES[campus];
    if (!config) throw new Error(`未知校区：${campus}`);
    return config;
  }

  function validNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${name} 不是有效数字`);
    return value;
  }

  /** 经纬度（WGS-84）→ 当前校区地图坐标（单位：米，y 轴与各校区数据一致）。 */
  function fromLatLng(campus, latitude, longitude) {
    const config = campusConfig(campus);
    const lat = validNumber(latitude, 'latitude');
    const lon = validNumber(longitude, 'longitude');
    const lat0Rad = config.lat0 * DEG;
    const de = (lon - config.lon0) * 111320 * Math.cos(lat0Rad);
    const dn = (lat - config.lat0) * 110574;
    if (config.kind === 'blender') {
      return {
        x: config.m[0][0] * de + config.m[0][1] * dn,
        y: config.m[1][0] * de + config.m[1][1] * dn
      };
    }
    return { x: de, y: dn };
  }

  /** 当前校区地图坐标 → 经纬度（WGS-84）。 */
  function toLatLng(campus, x, y) {
    const config = campusConfig(campus);
    const px = validNumber(x, 'x');
    const py = validNumber(y, 'y');
    let de = px;
    let dn = py;
    if (config.kind === 'blender') {
      // 该矩阵是对称正交矩阵，逆矩阵等于自身。
      de = config.m[0][0] * px + config.m[0][1] * py;
      dn = config.m[1][0] * px + config.m[1][1] * py;
    }
    const lat0Rad = config.lat0 * DEG;
    return {
      latitude: config.lat0 + dn / 110574,
      longitude: config.lon0 + de / (111320 * Math.cos(lat0Rad))
    };
  }

  /** 球面大圆距离，米。 */
  function haversine(lat1, lon1, lat2, lon2) {
    const rad = DEG;
    const dLat = (lat2 - lat1) * rad;
    const dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  }

  /** 两座校区中，哪个离给定经纬度更近（只作校区识别，不代表在校园内）。 */
  function nearestCampus(latitude, longitude) {
    validNumber(latitude, 'latitude');
    validNumber(longitude, 'longitude');
    let best = null;
    Object.keys(CAMPUSES).forEach((id) => {
      const config = CAMPUSES[id];
      const distance = haversine(latitude, longitude, config.lat0, config.lon0);
      if (!best || distance < best.distance) best = { campus: id, distance };
    });
    return best;
  }

  return { CAMPUSES, fromLatLng, toLatLng, haversine, nearestCampus };
});
