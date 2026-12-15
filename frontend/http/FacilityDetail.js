/**
 * FacilityDetail.js - 养殖设施详情数据接口（对接 aqu_facility_structure 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「养殖设施详情」页提供按设施编号查询的
 *           设施详情数据，数据源为底层 aqu_facility_structure 实体（major=201, minor=4），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getFacilityDetailById - 按设施编号异步查询设施详情（含状态标签样式）
 */

const MAJOR = 201        // 业务主类型（养殖）
const MINOR_FACILITY = 4 // 养殖设施实体 aqu_facility_structure

/**
 * 设施状态字典（use_status）
 */
const STATUS_DICT = { 0: '空闲', 1: '使用中', 2: '维修中', 3: '已报废' }

/**
 * 设施状态对应的标签样式 class（还原原型 statusTag 映射）
 */
const STATUS_TAG = {
  '空闲': 'teal',
  '使用中': 'blue',
  '维修中': 'org',
  '已报废': 'gray'
}

/**
 * 解析设施使用状态文本
 * @param {*} v - use_status 值
 * @returns {String} 状态文本
 */
function statusText(v)
{
  if (v === null || v === undefined || v === '') return '空闲'
  if (typeof v === 'number' || /^\d+$/.test(String(v)))
  {
    return STATUS_DICT[v] || '空闲'
  }
  return String(v)
}

/**
 * 状态标签样式 class
 * @param {String} status - 设施状态文本
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function statusTag(status)
{
  return STATUS_TAG[status] || 'gray'
}

/**
 * 将 aqu_facility_structure 行映射为设施详情对象（camelCase）
 * @param {Object} r - aqu_facility_structure 行
 * @returns {Object} 设施详情对象
 */
function mapDetail(r)
{
  const status = statusText(r.use_status)
  return {
    no: r.facility_no || String(r.id),
    type: r.facility_type || '',
    spec: r.spec_size || '',
    size: (Number(r.area) || 0) + ' ㎡',
    status: status,
    tag: statusTag(status),
    batch: r.current_batch_id ? '批次' + r.current_batch_id : '',
    area: r.farm_name || '',
    remark: r.material ? ('材质:' + r.material + (r.install_time ? '；安装:' + String(r.install_time).slice(0, 10) : '')) : '',
    farm: r.farm_name || '',
    installTime: r.install_time || '',
    owner: r.owner_farmer || '',
    seaArea: r.sea_area_name || ''
  }
}

/**
 * 按设施编号异步查询设施详情
 * @param {String|Number} no - 设施编号
 * @returns {Promise<Object|null>} 设施详情对象（含 tag 状态样式类），不存在返回 null
 */
function getFacilityDetailById(no)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      const found = list.find(function (r) { return String(r.facility_no) === String(no) })
      return found ? mapDetail(found) : null
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getFacilityDetailById
})