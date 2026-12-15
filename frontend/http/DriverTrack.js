/**
 * DriverTrack.js - 司机轨迹查看模拟数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「司机轨迹查看」页提供运输任务概要（司机/车辆/任务）、
 *           运输轨迹摘要与行程点位时间线等模拟数据，通过 Object.assign 注册到 uni.$g.api，
 *           页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getTrackTask     - 按送货单号异步查询运输任务及行程点位时间线
 * @method getTrackTimeline - 异步取得行程点位时间线（出发/途中/到达各点）
 */

/**
 * 行情点位时间线（还原原型「司机轨迹查看.html」三个 tl 节点：装车出发/中途停靠/到达送货点）
 * 每个点位含 类型/时间/地点/GPS/标题/状态标签/图标/时间线状态
 * @type {Array}
 */
const trackPoints = [
  {
    type: '出发',
    state: 'done',
    icon: '🚚',
    title: '装车出发',
    tagText: '打卡',
    tagCls: 'teal',
    time: '08:12 · 钦州港',
    desc: 'GPS 21.6150°N, 110.1552°E 已记录 · 点击查看详情',
    loc: '钦州港',
    gps: '21.6150°N, 110.1552°E'
  },
  {
    type: '途中',
    state: 'done',
    icon: '📍',
    title: '中途停靠',
    tagText: '打卡',
    tagCls: 'teal',
    time: '10:05 · 南宁市江南区',
    desc: 'GPS 22.7820°N, 108.3070°E 已记录 · 点击查看详情',
    loc: '南宁市江南区',
    gps: '22.7820°N, 108.3070°E'
  },
  {
    type: '到达',
    state: 'current',
    icon: '🎯',
    title: '到达送货点',
    tagText: '待打卡',
    tagCls: 'blue',
    time: '当前 · 南宁XX贸易',
    desc: '到达后点击打卡（GPS 实时记录）',
    loc: '南宁XX贸易',
    gps: 'GPS 到达后实时记录'
  }
]

/**
 * Promise 化延时（便于演示 loading）
 * @returns {Promise<void>}
 */
function wait()
{
  return new Promise(function (resolve) { setTimeout(resolve, 150) })
}

/**
 * 按送货单号异步查询运输任务及行程点位时间线
 * @param {String} no - 送货单号（默认为 PS-260826-001）
 * @returns {Promise<Object>} 运输任务对象（task/driver/car/route/summary/points）
 */
function getTrackTask(no)
{
  return wait().then(function ()
  {
    const deliveryNo = no || 'PS-260826-001'
    return {
      no: deliveryNo,
      task: 'RW-260826-001',
      driver: '梁师傅',
      car: '桂A·8K221',
      route: '钦州港 → 南宁XX贸易',
      date: '2026-08-26',
      summary: '钦州港 → 南宁 全程约 156km',
      points: trackPoints.map(function (p) { return Object.assign({}, p) })
    }
  })
}

/**
 * 异步取得行程点位时间线（出发/途中/到达各点）
 * @returns {Promise<Array>} 点位数组
 */
function getTrackTimeline()
{
  return wait().then(function ()
  {
    return trackPoints.map(function (p) { return Object.assign({}, p) })
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getTrackTask: getTrackTask,
  getTrackTimeline: getTrackTimeline
})