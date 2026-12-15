/**
 * SeedList.js - 种苗投放列表数据接口（对接 aqu_culture_batch 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「种苗投放」列表页（culture/seedList）提供
 *           投放批次记录数据，以及关键字过滤、单条删除等操作接口，
 *           数据源为底层 aqu_culture_batch 实体（major=201, minor=6），
 *           通过 Object.assign(uni.$g.api, mocks) 挂载到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_culture_batch）
 * 26-10-13     毛健康      删除投放记录时联动释放其占用的养殖设施
 * 26-10-14     毛健康      查询按投苗时间倒序（seedling_time DESC, id DESC），最新投放排在最前；
 *                       mapBatch 增加 stageCode（current_stage 原始编码），供编辑页下拉正确回显
 * 26-10-14     毛健康      去掉重复全量查询：filterSeed 改为对已加载列表做本地筛选
 *                       （原来进页面 getSeedList + filterSeed 会把同一张表整个查两遍，
 *                       且每敲一次搜索键又要查一遍）
 *
 * 方法说明：
 * @method getSeedList - 异步取得全部种苗投放批次记录（**只查一次**，按投苗时间倒序）
 * @method filterSeed  - 按关键字**本地**过滤已加载的投放记录（批次号 / 品种 / 关联设施，不再查库）
 * @method removeSeed  - 删除单条投放记录（并联动释放其占用的养殖设施）
 *
 * 设施联动说明：
 *   删除投放记录后，若该记录关联了养殖设施（facility_id），会调用
 *   SeedEdit.js 注册的 releaseSeedFacility 把设施释放回「空闲」，避免设施一直卡在「使用中」。
 *   因此使用本模块的列表页需同时引入 ../../http/SeedEdit.js。
 */

const MAJOR = 201     // 业务主类型（养殖）
const MINOR_BATCH = 6 // 养殖批次实体 aqu_culture_batch

/**
 * 养殖阶段字典（current_stage）
 * 0=保苗期 1=中培期 2=成蚝期 3=育肥期
 */
const STAGE_DICT = { 0: '保苗期', 1: '中培期', 2: '成蚝期', 3: '育肥期' }

/**
 * 养殖阶段 → 标签样式映射（对齐原型 stageTag）
 */
const STAGE_TAG = {
  '保苗期': 'red',
  '中培期': 'org',
  '成蚝期': 'blue',
  '育肥期': 'teal'
}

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
 * 将 aqu_culture_batch 行映射为投放记录对象（camelCase）
 * @param {Object} r - aqu_culture_batch 行
 * @returns {Object} 投放记录对象
 */
function mapBatch(r)
{
  return {
    id: r.id,
    batch: r.batch_no || '',
    variety: r.variety || '',
    stage: stageText(r.current_stage),
    // 养殖阶段原始编码（0~3）：列表展示用文本，跳转编辑页回填下拉必须用编码
    stageCode: (r.current_stage === null || r.current_stage === undefined || r.current_stage === '') ? '' : r.current_stage,
    date: r.seedling_time ? String(r.seedling_time).slice(0, 10) : '',
    qty: Number(r.seedling_qty) || 0,
    strings: Number(r.total_strings) || 0,
    density: '',
    source: r.seedling_source || '',
    quarantine: r.quarantine_no || '',
    rafts: r.facility_name || '',
    farm: r.farm_name || ''
  }
}

/**
 * 查询投放批次记录
 * 排序：按投苗时间倒序（同一天再按 id 倒序），最新的投放排在最前面
 * @returns {Promise<Array>} 批次数组
 */
function queryBatches()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, {
    args: [['id', '>', 0, null]],
    orderby: 'seedling_time DESC, id DESC'
  })
    .then(function (ret) { return Array.isArray(ret) ? ret : (ret.data || []) })
}

/**
 * 异步取得全部种苗投放批次记录
 * @returns {Promise<Array>} 投放记录数组
 */
function getSeedList()
{
  return queryBatches().then(function (raw) { return raw.map(mapBatch) })
}

/**
 * 按关键字过滤投放记录（匹配批次号 / 品种 / 关联设施）
 * **本地筛选**：直接过滤 getSeedList() 已加载的数组，不再重复查库
 * @param {Array} list - 已加载的投放记录数组
 * @param {String} keyword - 搜索关键字
 * @returns {Array} 过滤后的投放记录数组
 */
function filterSeed(list, keyword)
{
  const kw = (keyword || '').trim().toLowerCase()
  return (list || []).filter(function (r)
  {
    if (!kw) return true
    return String(r.batch || '').toLowerCase().indexOf(kw) > -1
      || String(r.variety || '').toLowerCase().indexOf(kw) > -1
      || String(r.rafts || '').toLowerCase().indexOf(kw) > -1
  })
}

/**
 * 删除单条投放记录（真实库删除，并联动释放其占用的养殖设施）
 * @param {String} batch - 批次号
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removeSeed(batch)
{
  return queryBatches().then(function (raw)
  {
    const found = raw.find(function (r) { return String(r.batch_no) === String(batch) })
    if (!found) return false
    return uni.cxapp.DataSvr.del(MAJOR, MINOR_BATCH, found.id)
      .then(function (ret)
      {
        const ok = !!(ret && ret.ret === 0)
        // 联动：投放记录删除后，其占用的养殖设施释放回「空闲」
        // （releaseSeedFacility 由 SeedEdit.js 注册，页面需同时引入该模块）
        if (ok && uni.$g.api && typeof uni.$g.api.releaseSeedFacility === 'function')
        {
          return uni.$g.api.releaseSeedFacility(found).then(function () { return true })
        }
        return ok
      })
      .catch(function () { return false })
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getSeedList,
  filterSeed,
  removeSeed,
  getStockStageTag: function (s)
  {
    return STAGE_TAG[s] || 'gray'
  }
})