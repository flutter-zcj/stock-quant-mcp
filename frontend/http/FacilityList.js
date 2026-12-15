/**
 * FacilityList.js - 养殖设施管理列表数据接口（对接 aqu_facility_structure 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「养殖设施管理」列表页提供设施列表/分类状态筛选/删除，
 *           数据源为底层 aqu_facility_structure 实体（major=201, minor=4），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getFacilityList - 异步取得指定养殖场的全部设施（**只查一次**）
 * @method filterFacility - 按类型/关键词**本地**筛选已加载的设施（不再重复查库）
 * @method deleteFacility - 按编号异步删除设施
 * @method countFacilityStats - 统计设施状态数量
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_facility_structure）
 * 26-10-12     毛健康      状态文本改由 zhpub 字典 use_status 解析，去掉硬编码文本映射
 * 26-10-13     毛健康      filterFacility 去掉「全部」魔法值：类型传空值即不按类型过滤
 * 26-10-14     毛健康      去掉重复全量查询：新增 getFacilityList 只查一次，
 *                       filterFacility 改为对已加载列表做本地筛选（原来每次切类型/搜索都重查一遍）
 */

const MAJOR = 201        // 业务主类型（养殖）
const MINOR_FACILITY = 4 // 养殖设施实体 aqu_facility_structure

/**
 * 设施状态字典（use_status, disptype=2）
 * 0=空闲 1=使用中 2=维修中 3=已报废
 */
const STATUS_DICT = { 0: '空闲', 1: '使用中', 2: '维修中', 3: '已报废' }

/**
 * 设施状态对应的标签样式 class（还原原型 statusTag）
 */
const STATUS_TAG = {
  '空闲': 'teal',
  '使用中': 'blue',
  '维修中': 'org',
  '已报废': 'gray'
}

/**
 * 解析设施使用状态文本（优先取 zhpub 字典 use_status 的 dispc，未命中回退数字字典）
 * @param {*} v - use_status 值
 * @returns {String} 状态文本
 */
function statusText(v)
{
  if (v === null || v === undefined || v === '') return '空闲'
  const t = uni.cxapp.fldvalue.queryFldValueDispc('aqu_facility_structure', 'use_status', v)
  if (t) return t
  if (typeof v === 'number' || /^\d+$/.test(String(v)))
  {
    return STATUS_DICT[v] || String(v)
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
 * 将 aqu_facility_structure 行映射为设施展示对象（camelCase）
 * @param {Object} r - aqu_facility_structure 行
 * @returns {Object} 设施对象
 */
function mapFacility(r)
{
  const status = statusText(r.use_status)
  return {
    no: r.facility_no || String(r.id),
    type: r.facility_type || '',
    spec: r.spec_size || '',
    area: r.farm_name || '',
    status: status,
    tag: statusTag(status),
    // current_batch_id 为整数引用未直接给批次号；有值时展示，否则「未投放」
    batch: r.current_batch_id ? '批次' + r.current_batch_id : '',
    id: r.id
  }
}

/**
 * 按所属养殖场查询设施（aqu_facility_structure），只查当前养殖场数据
 * @param {Number} farmId - 养殖场ID
 * @returns {Promise<Array>} 该养殖场的设施数组
 */
function queryFacilitiesByFarm(farmId)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, { args: [['farm_id', '=', Number(farmId), null]] })
    .then(function (ret) { return Array.isArray(ret) ? ret : (ret.data || []) })
}

/**
 * 统计设施状态数量
 * @param {Array} list - 设施数组
 * @returns {Object} { free: 空闲数, use: 使用中数, fix: 维修/报废数, total: 总数 }
 */
function countFacilityStats(list)
{
  let free = 0
  let use = 0
  let fix = 0
  list.forEach(function (r)
  {
    if (r.status === '空闲') free++
    else if (r.status === '使用中') use++
    else fix++
  })
  return { free, use, fix, total: list.length }
}

/**
 * 异步取得指定养殖场的全部设施（**只查一次**，按类型/关键词筛选请用 filterFacility）
 * @param {Number} farmId - 养殖场ID
 * @returns {Promise<Array>} 该养殖场的设施展示对象数组
 */
function getFacilityList(farmId)
{
  return queryFacilitiesByFarm(farmId).then(function (raw)
  {
    return (raw || []).map(mapFacility)
  })
}

/**
 * 按类型与关键词筛选设施
 * **本地筛选**：直接过滤 getFacilityList() 已加载的数组，不再重复查库
 * @param {Array} list - 已加载的设施数组
 * @param {String} type - 设施类型（浮排/沉排/延绳吊养/滩涂插柱；传空值表示不按类型过滤）
 * @param {String} keyword - 搜索关键词（匹配编号/规格）
 * @returns {Object} { list: 筛选后的设施数组, stats: 状态统计 }
 */
function filterFacility(list, type, keyword)
{
  const kw = (keyword || '').trim().toLowerCase()
  const result = (list || []).filter(function (r)
  {
    if (type && (r.type || '') !== type) return false
    if (kw)
    {
      const no = String(r.no || '').toLowerCase()
      const spec = String(r.spec || '').toLowerCase()
      if (no.indexOf(kw) === -1 && spec.indexOf(kw) === -1) return false
    }
    return true
  })
  return { list: result, stats: countFacilityStats(result) }
}

/**
 * 按编号异步删除设施（真实库删除，按编号定位单条）
 * @param {String} no - 设施编号
 * @returns {Promise<Boolean>} 是否删除成功
 */
function deleteFacility(no)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, { args: [['facility_no', '=', String(no), null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      if (!list.length) return false
      return uni.cxapp.DataSvr.del(MAJOR, MINOR_FACILITY, list[0].id)
        .then(function (r) { return !!(r && r.ret === 0) })
        .catch(function () { return false })
    })
    .catch(function () { return false })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getFacilityList,
  filterFacility,
  deleteFacility,
  countFacilityStats
})