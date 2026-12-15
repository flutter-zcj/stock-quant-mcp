/**
 * SeedDetail.js - 种苗投放详情数据接口（对接 aqu_culture_batch 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「种苗投放详情」页提供按批次号查询的详情数据，
 *           数据源为底层 aqu_culture_batch 实体（major=201, minor=6），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getSeedDetailByBatch - 按批次号异步查询种苗投放详情
 * @method removeSeedByBatch - 删除指定批次种苗投放记录
 */

const MAJOR = 201     // 业务主类型（养殖）
const MINOR_BATCH = 6 // 养殖批次实体 aqu_culture_batch

/**
 * 养殖阶段字典（current_stage）
 */
const STAGE_DICT = { 0: '保苗期', 1: '中培期', 2: '成蚝期', 3: '育肥期' }

/**
 * 批次状态字典（batch_status）
 * 0=投苗中 1=养殖中 2=已采收 3=已废弃
 */
const BATCH_STATUS_DICT = { 0: '投苗中', 1: '养殖中', 2: '已采收', 3: '已废弃' }

/**
 * 解析养殖阶段文本
 * @param {*} v - current_stage 值
 * @returns {String} 阶段文本
 */
function stageText(v)
{
  if (v === null || v === undefined || v === '') return '保苗期'
  if (typeof v === 'number' || /^\d+$/.test(String(v)))
  {
    return STAGE_DICT[v] || '保苗期'
  }
  return String(v)
}

/**
 * 解析批次状态文本
 * @param {*} v - batch_status 值
 * @returns {String} 状态文本
 */
function batchStatusText(v)
{
  if (v === null || v === undefined || v === '') return '养殖中'
  if (typeof v === 'number' || /^\d+$/.test(String(v)))
  {
    return BATCH_STATUS_DICT[v] || '养殖中'
  }
  return String(v)
}

/**
 * 将 aqu_culture_batch 行映射为投放详情对象（camelCase）
 * @param {Object} r - aqu_culture_batch 行
 * @returns {Object} 投放详情对象
 */
function mapDetail(r)
{
  return {
    id: r.id,
    batch: r.batch_no || '',
    farm: r.farm_name || '',
    variety: r.variety || '',
    stage: stageText(r.current_stage),
    status: batchStatusText(r.batch_status),
    date: r.seedling_time ? String(r.seedling_time).slice(0, 10) : '',
    qty: Number(r.seedling_qty) || 0,
    strings: Number(r.total_strings) || 0,
    density: '',
    source: r.seedling_source || '',
    quarantine: r.quarantine_no || '',
    rafts: r.facility_name || '',
    user: r.create_by || '',
    expectedHarvest: r.expected_harvest_time ? String(r.expected_harvest_time).slice(0, 10) : '',
    batchType: r.batch_type || ''
  }
}

/**
 * 按批次号异步查询种苗投放详情
 * @param {String} batch - 批次号
 * @returns {Promise<Object|null>} 投放详情对象，不存在返回 null
 */
function getSeedDetailByBatch(batch)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      const found = list.find(function (r) { return String(r.batch_no) === String(batch) })
      return found ? mapDetail(found) : null
    })
}

/**
 * 删除指定批次种苗投放记录
 * @param {String} batch - 批次号
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removeSeedByBatch(batch)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      const found = list.find(function (r) { return String(r.batch_no) === String(batch) })
      if (!found) return false
      return uni.cxapp.DataSvr.del(MAJOR, MINOR_BATCH, found.id)
        .then(function (r2) { return !!(r2 && r2.ret === 0) })
        .catch(function () { return false })
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getSeedDetailByBatch,
  removeSeedByBatch,
  getSeedStageText: stageText
})