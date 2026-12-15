/**
 * DeliveryList.js - 物流管理列表模拟数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「物流管理」列表页提供送货单记录、关键字/状态筛选、
 *           状态更新与删除等模拟数据，通过 Object.assign 注册到 uni.$g.api，
 *           页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getDeliveryList - 异步取得所有送货单记录（附带状态标签样式）
 * @method filterDelivery - 按关键字/送货状态异步筛选送货单记录
 * @method updateDeliveryStatus - 更新指定送货单的运输状态
 * @method removeDelivery - 按送货单号异步删除送货单记录
 * @method getDeliveryStatusTag - 取得送货状态对应的 ds-tag 配色类
 */

/**
 * 送货状态对应的标签配色（还原原型 送货管理.html 的 tag-blue/teal/green 及扩展 org/gray）
 */
const STATUS_TAG = {
  '待装车': 'org',
  '在途': 'blue',
  '已送达': 'teal',
  '已完成': 'green'
}

/**
 * 送货单记录（结合原型「送货管理.html」业务字段：单号/状态/轨迹/路线/产品数量 + 详情所需司机/车牌/目的地/批次/供应商）
 * @type {Array}
 */
let deliveryList = [
  {
    id: 1001,
    no: 'PS-260826-001',
    status: '在途',
    origin: '钦州港',
    dest: '南宁XX贸易',
    supplier: '南宁XX贸易',
    driver: '梁师傅',
    plate: '桂A·8K221',
    product: '速冻大蚝 500g',
    qty: 400,
    qtyUnit: '盒',
    load: '2026-08-26 08:12',
    arrive: '进行中（预计今日送达）',
    batch: 'PC-260806-00A',
    trace: '已打卡 3 次'
  },
  {
    id: 1002,
    no: 'PS-260826-002',
    status: '已送达',
    origin: '北海净化厂',
    dest: '商超',
    supplier: '商超',
    driver: '周司机',
    plate: '桂B·7Q330',
    product: '即食蚝 250g',
    qty: 600,
    qtyUnit: '盒',
    load: '2026-08-26 07:50',
    arrive: '2026-08-26 16:40',
    batch: 'PC-260825-00B',
    trace: '轨迹完整'
  },
  {
    id: 1003,
    no: 'PS-260825-007',
    status: '已完成',
    origin: '北海净化厂',
    dest: '广州XX批发',
    supplier: '广州XX批发',
    driver: '梁师傅',
    plate: '桂A·8K221',
    product: '半壳蚝 300g',
    qty: 800,
    qtyUnit: '盒',
    load: '2026-08-25 07:20',
    arrive: '2026-08-25 16:32',
    batch: 'PC-260824-00C',
    trace: '签收确认'
  },
  {
    id: 1004,
    no: 'PS-260824-003',
    status: '待装车',
    origin: '北海净化厂',
    dest: '深圳XX水产',
    supplier: '深圳XX水产',
    driver: '陈师傅',
    plate: '桂E·9T552',
    product: '速冻大蚝 1000g',
    qty: 260,
    qtyUnit: '盒',
    load: '—',
    arrive: '待装车',
    batch: 'PC-260823-00D',
    trace: '未打卡'
  }
]

/**
 * 送货状态标签样式 class
 * @param {String} status - 送货状态（待装车/在途/已送达/已完成）
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function statusTag(status)
{
  return STATUS_TAG[status] || 'gray'
}

/**
 * 异步取得所有送货单记录（附带标签样式）
 * @returns {Promise<Array>} 送货单数组
 */
function getDeliveryList()
{
  return Promise.resolve(deliveryList.map(function (d) { return Object.assign({}, d, { tag: statusTag(d.status) }) }))
}

/**
 * 按关键字与送货状态异步筛选送货单记录
 * @param {String} keyword - 搜索关键字（匹配单号/目的地/司机/产品）
 * @param {String} status - 送货状态（全部/待装车/在途/已送达/已完成）
 * @returns {Promise<Array>} 筛选后的送货单数组
 */
function filterDelivery(keyword, status)
{
  const kw = (keyword || '').trim().toLowerCase()
  const result = deliveryList.filter(function (d)
  {
    if (status !== '全部' && d.status !== status) return false
    if (kw &&
      d.no.toLowerCase().indexOf(kw) === -1 &&
      d.dest.toLowerCase().indexOf(kw) === -1 &&
      d.driver.toLowerCase().indexOf(kw) === -1 &&
      d.product.toLowerCase().indexOf(kw) === -1) return false
    return true
  })
  return Promise.resolve(result.map(function (d) { return Object.assign({}, d, { tag: statusTag(d.status) }) }))
}

/**
 * 更新指定送货单的运输状态（同时刷新标签）
 * @param {Number} id - 送货单ID
 * @param {String} status - 目标状态
 * @returns {Promise<Boolean>} 是否更新成功
 */
function updateDeliveryStatus(id, status)
{
  const item = deliveryList.find(function (d) { return d.id === id })
  if (!item) return Promise.resolve(false)
  item.status = status
  item.tag = statusTag(status)
  return Promise.resolve(true)
}

/**
 * 按送货单号异步删除送货单记录
 * @param {Number} id - 送货单ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removeDelivery(id)
{
  const idx = deliveryList.findIndex(function (d) { return d.id === id })
  if (idx === -1) return Promise.resolve(false)
  const clone = deliveryList.slice()
  clone.splice(idx, 1)
  deliveryList = clone
  return Promise.resolve(true)
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getDeliveryList,
  filterDelivery,
  updateDeliveryStatus,
  removeDelivery,
  getDeliveryStatusTag: statusTag
})