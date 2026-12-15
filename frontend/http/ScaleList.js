/**
 * ScaleList.js - 养殖场规模管理列表数据接口（对接 aqu_farm 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「养殖场规模管理」列表页提供养殖场规模记录、
 *           筛选与删除数据，数据源为底层 aqu_farm 实体（major=201, minor=2），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getScaleFarms - 异步取得养殖场列表（顶部筛选）
 * @method getScaleYears - 异步取得年度筛选选项
 * @method getScaleList - 异步取得规模信息记录列表
 * @method getScaleDetail - 按养殖场ID异步取得规模详情（基本信息 + 各类型信息卡）
 * @method filterData - 按养殖场ID/年度过滤规模信息记录
 * @method deleteScale - 异步删除指定规模信息记录
 * @method getScaleStatusTag - 状态标签配色
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_farm / aqu_facility_structure）
 * 26-10-12     毛健康      状态文本改由 zhpub 字典 business_status 解析；年度筛选去掉 ['2026'] 硬编码兜底
 */

const MAJOR = 201    // 业务主类型（养殖）
const MINOR_FARM = 2 // 养殖场实体 aqu_farm
const MINOR_FACILITY = 4 // 养殖设施实体 aqu_facility_structure

/**
 * 规模类型定义（页面展示顺序）：类型名 + aqu_farm 申报列（面积/数量）
 */
const SCALE_TYPES = [
  { name: '浮排', areaCol: 'float_area', countCol: 'float_count' },
  { name: '沉排', areaCol: 'sink_area', countCol: 'sink_count' },
  { name: '延绳吊养', areaCol: 'rope_area', countCol: 'rope_count' },
  { name: '滩涂插柱', areaCol: 'mudflat_area', countCol: 'mudflat_count' }
]

/**
 * 数值兜底（null/空串 → 0）
 * @param {*} v - 原始值
 * @returns {Number} 数值
 */
function toNum(v) { return Number(v) || 0 }

/**
 * 保留两位小数
 * @param {Number} v - 数值
 * @returns {Number} 两位小数数值
 */
function round2(v) { return Math.round((Number(v) || 0) * 100) / 100 }

/**
 * 文本兜底（null/undefined → 空串）
 * @param {*} v - 原始值
 * @returns {String} 文本
 */
function toText(v) { return (v === null || v === undefined) ? '' : String(v) }

/**
 * 时间格式化（YYYY-MM-DD HH:mm）
 * @param {*} v - 时间戳/日期字符串
 * @returns {String} 格式化时间
 */
function formatTime(v)
{
  if (!v) return ''
  const d = new Date(v)
  if (isNaN(d.getTime())) return String(v)
  const p = function (n) { return n < 10 ? '0' + n : '' + n }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}

/**
 * 按ID查询单个养殖场（aqu_farm）
 * @param {Number} id - 养殖场ID
 * @returns {Promise<Object|null>} 养殖场行，未找到返回 null
 */
function queryFarmById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '=', Number(id), null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      return list.length ? list[0] : null
    })
}

/**
 * 按所属养殖场查询养殖设施（aqu_facility_structure）
 * @param {Number} farmId - 养殖场ID
 * @returns {Promise<Array>} 该养殖场的设施数组
 */
function queryFacilitiesByFarm(farmId)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, { args: [['farm_id', '=', Number(farmId), null]] })
    .then(function (ret) { return Array.isArray(ret) ? ret : (ret.data || []) })
}

/**
 * 取设施集合中某列的首个非空值（代表值）
 * @param {Array} rows - 设施数组
 * @param {String} col - 列名
 * @returns {*} 首个非空值，无则空串
 */
function pickRep(rows, col)
{
  const hit = rows.find(function (r) { return r[col] !== null && r[col] !== undefined && r[col] !== '' })
  return hit ? hit[col] : ''
}

/**
 * 按类型组装规模信息卡（仅展示该养殖场存在的类型）
 * @param {Object} farm - aqu_farm 行
 * @param {Array} facilities - 该养殖场的设施数组
 * @returns {Array} 类型信息卡数组
 */
function buildTypes(farm, facilities)
{
  const out = []
  SCALE_TYPES.forEach(function (def)
  {
    const declaredCount = toNum(farm[def.countCol])
    const totalArea = toNum(farm[def.areaCol])
    const rows = facilities.filter(function (f) { return toText(f.facility_type) === def.name })
    // 无申报且无设施记录则不展示该类型卡片
    if (declaredCount <= 0 && totalArea <= 0 && !rows.length) return
    let occupied = 0
    let free = 0
    rows.forEach(function (f)
    {
      const st = toNum(f.use_status)
      if (st === 1) occupied++ // 使用中
      else if (st === 0) free++ // 空闲
    })
    out.push({
      type: def.name,
      declaredCount: declaredCount,
      stdArea: declaredCount > 0 ? round2(totalArea / declaredCount) : 0,
      spec: toText(pickRep(rows, 'spec_size')),
      material: toText(pickRep(rows, 'material')),
      loadCapacity: toNum(pickRep(rows, 'load_capacity')),
      totalArea: totalArea,
      occupied: occupied,
      free: free
    })
  })
  return out
}

/**
 * 养殖场状态字典（business_status, disptype=2）
 */
const STATUS_DICT = { 0: '正常', 1: '暂停', 2: '注销' }

/**
 * 状态标签配色映射
 */
const STATUS_TAGS = {
  '正常': 'green',
  '暂停': 'blue',
  '注销': 'gray'
}

/**
 * 解析业务状态文本（优先取 zhpub 字典 business_status 的 dispc，未命中回退数字字典）
 * @param {*} v - business_status 值
 * @returns {String} 状态文本
 */
function statusText(v)
{
  if (v === null || v === undefined || v === '') return '正常'
  const t = uni.cxapp.fldvalue.queryFldValueDispc('aqu_farm', 'business_status', v)
  if (t) return t
  if (typeof v === 'number' || /^\d+$/.test(String(v)))
  {
    return STATUS_DICT[v] || String(v)
  }
  return String(v)
}

/**
 * 将 aqu_farm 行映射为规模展示对象（camelCase）
 * @param {Object} r - aqu_farm 查询返回的行
 * @returns {Object} 规模对象
 */
function mapFarm(r)
{
  const year = (r.register_time || '') ? String(r.register_time).slice(0, 4) : ''
  return {
    id: r.id,
    farmId: r.id,
    year,
    status: statusText(r.business_status),
    floatArea: Number(r.float_area) || 0,
    floatCount: Number(r.float_count) || 0,
    raftArea: Number(r.raft_area) || 0,
    raftCount: Number(r.raft_count) || 0,
    // aqu_farm 未细分“已分配/可用”，统一展示总量（不虚构分配数据）
    allottedFloatArea: Number(r.float_area) || 0,
    allottedFloatCount: Number(r.float_count) || 0,
    availableFloatArea: 0,
    availableFloatCount: 0,
    allottedRaftArea: Number(r.raft_area) || 0,
    allottedRaftCount: Number(r.raft_count) || 0,
    availableRaftArea: 0,
    availableRaftCount: 0,
    updateTime: (r.update_time || r.create_time || '')
  }
}

/**
 * 查询养殖场列表（全部）
 * @returns {Promise<Array>} 养殖场数组
 */
function queryFarms()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '>', 0, null]] })
    .then(function (ret) { return Array.isArray(ret) ? ret : (ret.data || []) })
}

/**
 * 异步取得养殖场列表（顶部筛选）
 * @returns {Promise<Array>} 养殖场列表
 */
function getScaleFarms()
{
  return queryFarms().then(function (list)
  {
    return list.map(function (r)
    {
      return {
        id: r.id,
        name: r.farm_name,
        species: r.variety || '',
        density: String(r.density || '')
      }
    })
  })
}

/**
 * 异步取得年度筛选选项（取养殖场登记年份去重降序）
 * @returns {Promise<Array>} 年度列表
 */
function getScaleYears()
{
  return queryFarms().then(function (list)
  {
    const years = []
    list.forEach(function (r)
    {
      const y = (r.register_time || '') ? String(r.register_time).slice(0, 4) : ''
      if (y && years.indexOf(y) < 0) years.push(y)
    })
    years.sort(function (a, b) { return b - a })
    return years
  })
}

/**
 * 异步取得规模信息记录列表
 * @returns {Promise<Array>} 规模信息记录列表
 */
function getScaleList()
{
  return queryFarms().then(function (list) { return list.map(mapFarm) })
}

/**
 * 按养殖场ID异步取得规模详情（基本信息 + 各类型信息卡）
 * 数据来源：aqu_farm（按 id 查询）+ aqu_facility_structure（按 farm_id 查询），均只查当前养殖场
 * @param {Number} id - 养殖场ID
 * @returns {Promise<Object|null>} 规模详情对象，未找到返回 null
 */
function getScaleDetail(id)
{
  const fid = Number(id)
  return Promise.all([queryFarmById(fid), queryFacilitiesByFarm(fid)]).then(function (res)
  {
    const farm = res[0]
    if (!farm) return null
    const myFacilities = res[1]
    const types = buildTypes(farm, myFacilities)
    const facilityArea = round2(myFacilities.reduce(function (s, f) { return s + toNum(f.area) }, 0))
    const occupiedArea = round2(myFacilities.filter(function (f) { return toNum(f.use_status) === 1 })
      .reduce(function (s, f) { return s + toNum(f.area) }, 0))
    const seaArea = toNum(farm.sea_area)
    return {
      id: farm.id,
      farmName: toText(farm.farm_name),
      breed: toText(farm.variety),
      density: toText(farm.density),
      seaArea: seaArea,
      facilityArea: facilityArea,
      occupiedArea: occupiedArea,
      remainArea: round2(seaArea - occupiedArea),
      declaredTotal: types.reduce(function (s, t) { return s + t.declaredCount }, 0),
      occupied: types.reduce(function (s, t) { return s + t.occupied }, 0),
      free: types.reduce(function (s, t) { return s + t.free }, 0),
      types: types,
      updateTime: formatTime(farm.update_time || farm.create_time)
    }
  })
}

/**
 * 按养殖场ID/年度过滤规模信息记录
 * @param {Number} farmId - 养殖场ID
 * @param {String} year - 年度（可为空表示全部）
 * @returns {Promise<Array>} 过滤后的规模信息记录列表
 */
function filterData(farmId, year)
{
  const args = [['id', '=', Number(farmId), null]]
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: args })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      let filtered = list
      if (year)
      {
        filtered = list.filter(function (r)
        {
          return String(r.register_time || '').slice(0, 4) === String(year)
        })
      }
      return filtered.map(mapFarm)
    })
}

/**
 * 异步删除指定规模的规模信息记录
 * @param {Number} id - 规模记录ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
function deleteScale(id)
{
  return uni.cxapp.DataSvr.del(MAJOR, MINOR_FARM, Number(id))
    .then(function (ret) { return !!(ret && ret.ret === 0) })
    .catch(function () { return false })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getScaleFarms: getScaleFarms,
  getScaleYears: getScaleYears,
  getScaleList: getScaleList,
  getScaleDetail: getScaleDetail,
  filterData: filterData,
  deleteScale: deleteScale,
  getScaleStatusTag: function (status) { return STATUS_TAGS[status] || 'gray' }
})