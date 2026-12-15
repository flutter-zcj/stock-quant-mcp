/**
 * DeliveryDetail.js - 送货单详情模拟数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「送货单详情」页提供送货单概要、基本信息、
 *           货物明细、送货溯源时间线、司机位置打卡记录与运输轨迹点位等模拟数据，
 *           并支持送货单「确认送达」状态更新，通过 Object.assign 注册到 uni.$g.api，
 *           页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getDeliveryDetailById - 按送货单ID异步查询单条送货单完整详情
 * @method getDeliveryDetailByNo - 按送货单号异步查询单条送货单完整详情（兼容旧链接）
 * @method confirmDelivery       - 按送货单ID更新送货状态为「已送达」并返回是否成功
 * 注：getDeliveryStatusTag 由 DeliveryList.js 统一提供（本文件不再重复注册，避免 uni.$g.api 同名覆盖）
 *
 * 修改时间       人员        说明
 * 2026/11/19     毛健康      列表「编辑」原来只带 ?no=，详情页按 id 查不到数据；
 *                         补 getDeliveryDetailByNo，详情页按 id 查不到时再用单号兜底
 */

/**
 * 送货状态对应的标签配色（还原原型 送货单详情.html 的 tag-blue/teal/green 及扩展 org/gray）
 */
const STATUS_TAG = {
  '待装车': 'org',
  '在途': 'blue',
  '已送达': 'teal',
  '已完成': 'green'
}

/**
 * 送货单状态标签样式 class
 * @param {String} status - 送货状态（待装车/在途/已送达/已完成）
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function statusTag(status)
{
  return STATUS_TAG[status] || 'gray'
}

/**
 * 内部模拟存储键：挂在 uni.$g.api 上持久化，便于确认送达后详情可见
 * @type {String}
 */
const STORE_KEY = '_deliveryDetail'

/**
 * 送货单详情记录（还原原型 送货单详情.html 字段）
 * @type {Array}
 */
const DELIVERY_DETAILS = [
  {
    id: 1001,
    no: 'PS-260826-001',
    status: '在途',
    batch: 'PC-260806-00A',
    supplier: '北海净化加工厂',
    sender: '北海净化加工厂',
    receiver: '南宁XX贸易 · 收货部',
    driver: '梁师傅（D-1001）',
    plate: '桂A·8K221',
    load: '2026-08-26 08:12',
    arrive: '进行中（预计今日送达）',
    route: '钦州港 → 南宁XX贸易 · 梁师傅',
    goods: [
      { variety: '速冻大蚝 500g', spec: '大号', qty: 400, unit: '盒' },
      { variety: '速冻大蚝 250g', spec: '中号', qty: 200, unit: '盒' }
    ],
    trace: [
      { ico: '装', key: '司机装车', pill: '物流', time: '2026-08-26 08:12 · 钦州港', desc: '梁师傅装车 · 车牌 桂A·8K221 · 车厢温度 -18℃ 达标', done: true },
      { ico: '卡', key: '司机位置打卡', pill: '物流', time: '2026-08-26 12:30 · 钦州市钦南区', desc: '打卡点 1 · GPS 实时记录 · 轨迹留痕', done: true },
      { ico: '签', key: '客户签收', pill: '物流', time: '进行中 · 预计今日送达', desc: '南宁XX贸易 · 收货人电子签收待完成', done: false }
    ],
    punches: [
      { key: '出发打卡', tag: 'teal', tagText: '已记录', desc: '08:12 · 钦州港 · GPS 21.6150°N, 110.1552°E' },
      { key: '途中打卡', tag: 'teal', tagText: '已记录', desc: '10:05 · 南宁市江南区 · GPS 22.7820°N, 108.3070°E' },
      { key: '到达打卡', tag: 'blue', tagText: '待打卡', desc: '进行中 · 南宁XX贸易 · 到达后打卡' }
    ],
    track: '钦州港 → 南宁 全程约 156km · 3 个打卡点'
  },
  {
    id: 1002,
    no: 'PS-260826-002',
    status: '已送达',
    batch: 'PC-260825-00B',
    supplier: '北海净化加工厂',
    sender: '北海净化加工厂',
    receiver: '商超 · 收货部',
    driver: '周司机（D-1002）',
    plate: '桂B·7Q330',
    load: '2026-08-26 07:50',
    arrive: '2026-08-26 16:40',
    route: '北海净化厂 → 商超 · 周司机',
    goods: [
      { variety: '即食蚝 250g', spec: '中号', qty: 600, unit: '盒' }
    ],
    trace: [
      { ico: '装', key: '司机装车', pill: '物流', time: '2026-08-26 07:50 · 北海净化厂', desc: '周司机装车 · 车牌 桂B·7Q330 · 车厢温度 -16℃ 达标', done: true },
      { ico: '卡', key: '司机位置打卡', pill: '物流', time: '2026-08-26 11:20 · 南宁市江南区', desc: '打卡点 2 · GPS 实时记录 · 轨迹留痕', done: true },
      { ico: '签', key: '客户签收', pill: '物流', time: '2026-08-26 16:40 · 商超', desc: '商超 · 收货人电子签收已完成', done: true }
    ],
    punches: [
      { key: '出发打卡', tag: 'teal', tagText: '已记录', desc: '07:50 · 北海净化厂 · GPS 21.6150°N, 109.0850°E' },
      { key: '途中打卡', tag: 'teal', tagText: '已记录', desc: '11:20 · 南宁市江南区 · GPS 22.7820°N, 108.3070°E' },
      { key: '到达打卡', tag: 'teal', tagText: '已记录', desc: '16:40 · 商超 · GPS 22.8200°N, 108.3660°E' }
    ],
    track: '北海净化厂 → 南宁 全程约 132km · 3 个打卡点'
  },
  {
    id: 1003,
    no: 'PS-260825-007',
    status: '已完成',
    batch: 'PC-260824-00C',
    supplier: '北海净化加工厂',
    sender: '北海净化加工厂',
    receiver: '广州XX批发 · 收货部',
    driver: '梁师傅（D-1001）',
    plate: '桂A·8K221',
    load: '2026-08-25 07:20',
    arrive: '2026-08-25 16:32',
    route: '北海净化厂 → 广州XX批发 · 梁师傅',
    goods: [
      { variety: '半壳蚝 300g', spec: '大号', qty: 800, unit: '盒' },
      { variety: '半壳蚝 200g', spec: '中号', qty: 300, unit: '盒' }
    ],
    trace: [
      { ico: '装', key: '司机装车', pill: '物流', time: '2026-08-25 07:20 · 北海净化厂', desc: '梁师傅装车 · 车牌 桂A·8K221 · 车厢温度 -18℃ 达标', done: true },
      { ico: '卡', key: '司机位置打卡', pill: '物流', time: '2026-08-25 11:00 · 岑溪市', desc: '打卡点 1 · GPS 实时记录 · 轨迹留痕', done: true },
      { ico: '签', key: '客户签收', pill: '物流', time: '2026-08-25 16:32 · 广州XX批发', desc: '广州XX批发 · 收货人电子签收已完成', done: true }
    ],
    punches: [
      { key: '出发打卡', tag: 'teal', tagText: '已记录', desc: '07:20 · 北海净化厂 · GPS 21.6150°N, 109.0850°E' },
      { key: '途中打卡', tag: 'teal', tagText: '已记录', desc: '11:00 · 岑溪市 · GPS 22.9200°N, 110.9900°E' },
      { key: '到达打卡', tag: 'teal', tagText: '已记录', desc: '16:32 · 广州XX批发 · GPS 23.1300°N, 113.2600°E' }
    ],
    track: '北海净化厂 → 广州 全程约 560km · 3 个打卡点'
  },
  {
    id: 1004,
    no: 'PS-260824-003',
    status: '待装车',
    batch: 'PC-260823-00D',
    supplier: '北海净化加工厂',
    sender: '北海净化加工厂',
    receiver: '深圳XX水产 · 收货部',
    driver: '陈师傅（D-1003）',
    plate: '桂E·9T552',
    load: '—',
    arrive: '待装车',
    route: '北海净化厂 → 深圳XX水产 · 陈师傅',
    goods: [
      { variety: '速冻大蚝 1000g', spec: '大号', qty: 260, unit: '盒' }
    ],
    trace: [
      { ico: '装', key: '司机装车', pill: '物流', time: '待装车 · 未打卡', desc: '等待安排装车', done: false },
      { ico: '卡', key: '司机位置打卡', pill: '物流', time: '—', desc: '尚未开始打卡', done: false },
      { ico: '签', key: '客户签收', pill: '物流', time: '—', desc: '尚未开始运输', done: false }
    ],
    punches: [
      { key: '出发打卡', tag: 'gray', tagText: '未打卡', desc: '待装车 · 待出发' },
      { key: '途中打卡', tag: 'gray', tagText: '未打卡', desc: '—' },
      { key: '到达打卡', tag: 'gray', tagText: '未打卡', desc: '—' }
    ],
    track: '北海净化厂 → 深圳 全程约 630km · 3 个打卡点'
  }
]

/**
 * 取得送货单详情内部存储
 * @returns {Array} 详情存储数组
 */
function getStore()
{
  uni.$g.api = uni.$g.api || {}
  uni.$g.api[STORE_KEY] = uni.$g.api[STORE_KEY] || DELIVERY_DETAILS.slice()
  return uni.$g.api[STORE_KEY]
}

/**
 * 复制送货单详情对象（深拷贝 goods/trace/punches/track 等嵌套字段）
 * @param {Object} it - 源送货单详情
 * @returns {Object} 复制后的送货单详情
 */
function clone(it)
{
  return Object.assign({}, it, {
    goods: (it.goods || []).map(function (g) { return Object.assign({}, g) }),
    trace: (it.trace || []).map(function (t) { return Object.assign({}, t) }),
    punches: (it.punches || []).map(function (p) { return Object.assign({}, p) })
  })
}

/**
 * 按送货单ID异步查询单条送货单完整详情
 * @param {Number|String} id - 送货单ID
 * @returns {Promise<Object|null>} 匹配的送货单详情，未找到返回 null
 */
function getDeliveryDetailById(id)
{
  const target = getStore().find(function (d) { return String(d.id) === String(id) })
  return toDetail(target)
}

/**
 * 按送货单号异步查询单条送货单完整详情
 * 兼容只带单号进入详情页的旧链接（列表「编辑」原来只传 ?no=）
 * @param {String} no - 送货单号（如 PS-260826-001）
 * @returns {Promise<Object|null>} 匹配的送货单详情，未找到返回 null
 */
function getDeliveryDetailByNo(no)
{
  const target = getStore().find(function (d) { return String(d.no) === String(no) })
  return toDetail(target)
}

/**
 * 详情记录补状态标签后返回
 * @param {Object|undefined} target - 内部存储中的送货单
 * @returns {Promise<Object|null>} 详情副本
 */
function toDetail(target)
{
  if (!target)
  {
    return Promise.resolve(null)
  }
  const detail = clone(target)
  detail.tag = statusTag(detail.status)
  return Promise.resolve(detail)
}

/**
 * 按送货单ID更新送货状态为「已送达」
 * @param {Number|String} id - 送货单ID
 * @returns {Promise<Boolean>} 是否更新成功
 */
function confirmDelivery(id)
{
  const target = getStore().find(function (d) { return String(d.id) === String(id) })
  if (!target)
  {
    return Promise.resolve(false)
  }
  target.status = '已送达'
  target.arrive = '2026-09-14 ' + ('0' + new Date().getHours()).slice(-2) + ':00'
  target.tag = statusTag('已送达')
  return Promise.resolve(true)
}

/* 注册到 uni.$g.api，供页面统一调用 */
/* 注：getDeliveryStatusTag 不再注册——它由 DeliveryList.js 提供，
   两处同名注册到同一个 uni.$g.api 会互相覆盖（statusTag 仍在本文件内部使用） */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getDeliveryDetailById: getDeliveryDetailById,
  getDeliveryDetailByNo: getDeliveryDetailByNo,
  confirmDelivery: confirmDelivery
})