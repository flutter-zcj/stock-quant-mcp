/**
 * LedgerList.js - 生产台账列表数据接口（对接 proc_production_ledger 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「生产台账」列表页提供台账列表、类别/关键词筛选与删除，
 *           数据源为底层 proc_production_ledger 实体（major=301, minor=10）；
 *           关联养殖场与「加工环节」取自加工批次主表 proc_processing_record（301/2，
 *           按 batch_id = processing_batch_id 关联）。通过 Object.assign 注册到 uni.$g.api。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getLedgerList - 异步取得生产台账列表（附带状态标签样式，**只查一次**）
 * @method getLedgerCategories - 异步取得「类别」筛选项（取自 cx_fldvalue 字典 product_type）
 * @method filterLedger - 按类别/关键词**本地**筛选已加载的台账列表（不再重复查库）
 * @method removeLedger - 按加工批次号异步删除生产台账
 * @method getLedgerStateTag - 取得生产状态对应的 .ds-tag 修饰类
 * @method getLedgerStatusTag - 取得质检状态对应的 .ds-tag 修饰类
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-13     毛健康      改为真实实体：proc_production_ledger + proc_processing_record（取养殖场/环节）
 * 26-10-14     毛健康      去掉重复全量查询：filterLedger 改为对已加载列表做本地筛选（原来每次切类别/搜索
 *                       都要把台账与加工批次两张表整个查一遍）；新增 getLedgerCategories 从字典取类别，
 *                       去掉页面写死的「半壳蚝」（库中 product_type 只有 速冻蚝/即食蚝）
 */

const MAJOR = 301        // 业务主类型（加工）
const MINOR_LEDGER = 10  // 生产台账实体 proc_production_ledger
const MINOR_PROC = 2     // 加工批次主表 proc_processing_record

/** 生产台账表名（字典、字段配置以它为主键） */
const TABNAME = 'proc_production_ledger'

/**
 * 生产状态（status）对应的标签样式 class
 * 字典值：生产中 / 待质检 / 已入库 / 已锁定
 */
const STATE_TAG = {
  '生产中': 'blue',
  '待质检': 'org',
  '已入库': 'green',
  '已锁定': 'gray'
}

/**
 * 质检状态（qc_status）对应的标签样式 class
 * 字典值：合格 / 待检 / 温度异常
 */
const STATUS_TAG = {
  '合格': 'teal',
  '待检': 'org',
  '温度异常': 'red'
}

/**
 * 将服务返回结果规范化成数组
 * @param {Object|Array} ret - 服务返回数据
 * @returns {Array} 数组
 */
function toList(ret)
{
  return Array.isArray(ret) ? ret : ((ret && ret.data) || [])
}

/**
 * 归一化时间值：兼容 Date 对象与 ISO 字符串
 * @param {*} v - 时间值
 * @returns {String} YYYY-MM-DD HH:mm，空值返回空串
 */
function normTime(v)
{
  if (!v) return ''
  if (v instanceof Date)
  {
    const p = function (n) { return String(n).padStart(2, '0') }
    return v.getFullYear() + '-' + p(v.getMonth() + 1) + '-' + p(v.getDate())
      + ' ' + p(v.getHours()) + ':' + p(v.getMinutes())
  }
  return String(v).slice(0, 16).replace('T', ' ')
}

/**
 * 日期取值（YYYY-MM-DD）
 * @param {*} v - 日期值
 * @returns {String} YYYY-MM-DD
 */
function dateText(v)
{
  return normTime(v).slice(0, 10)
}

/**
 * 取得生产状态对应的 .ds-tag 修饰类
 * @param {String} state - 生产状态（生产中/待质检/已入库/已锁定）
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function getLedgerStateTag(state)
{
  return STATE_TAG[state] || 'gray'
}

/**
 * 取得质检状态对应的 .ds-tag 修饰类
 * @param {String} status - 质检状态（合格/待检/温度异常）
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function getLedgerStatusTag(status)
{
  return STATUS_TAG[status] || 'gray'
}

/**
 * 查询生产台账（proc_production_ledger）
 * @returns {Promise<Array>} 台账行数组
 */
function queryLedgers()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_LEDGER, { args: [['id', '>', 0, null]] }).then(toList)
}

/**
 * 查询加工批次主表（proc_processing_record），用于取养殖场与已完成环节
 * @returns {Promise<Object>} batch_id → 加工批次行 的映射
 */
function queryProcessMap()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_PROC, { args: [['id', '>', 0, null]] })
    .then(toList)
    .then(function (rows)
    {
      const map = {}
      rows.forEach(function (r) { map[String(r.batch_id)] = r })
      return map
    })
    .catch(function () { return {} })
}

/**
 * 将 proc_production_ledger 行映射为台账展示对象
 * @param {Object} r - 生产台账行
 * @param {Object} procMap - 加工批次映射（batch_id → 行）
 * @returns {Object} 台账展示对象
 */
function mapRow(r, procMap)
{
  const proc = procMap[String(r.processing_batch_id)] || {}
  const state = r.status || ''
  const qc = r.qc_status || ''
  return {
    id: r.id,
    no: r.processing_batch_id || '',            // 卡片标题：加工批次号
    product: r.product_type || '',              // 卡片标题：「产品类型」
    category: r.product_type || '',             // 类别筛选依据（产品类型）
    date: dateText(r.production_date),
    spec: r.spec || '',
    ylbatch: r.material_batch_id || '',
    batchNo: r.batch_no || '',
    factory: proc.farm_name || '',
    steps: proc.latest_step ? ('已完成' + proc.latest_step) : '',
    state: state,
    status: qc,                                 // 卡片「合规状态」列展示质检状态
    tag: getLedgerStateTag(state),
    stTag: getLedgerStatusTag(qc)
  }
}

/**
 * 异步取得生产台账列表（附带状态标签样式）
 * 只查一次：台账表 + 加工批次表各查一遍，后续筛选一律在内存里做
 * @returns {Promise<Array>} 台账数组
 */
function getLedgerList()
{
  return Promise.all([queryLedgers(), queryProcessMap()]).then(function (res)
  {
    return res[0].map(function (r) { return mapRow(r, res[1]) })
  })
}

/**
 * 异步取得「类别」筛选项（取自 cx_fldvalue 字典 product_type）
 * 从字典取而不是页面写死：页面曾多出一个库里不存在的「半壳蚝」
 * @returns {Promise<Array<String>>} ['全部', ...字典 dispc]
 */
function getLedgerCategories()
{
  return uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: TABNAME, colname: 'product_type', order: true })
    .then(function (list)
    {
      const vals = (list || [])
        .filter(function (r) { return r.dispc })
        .map(function (r) { return String(r.dispc) })
      return vals.length ? ['全部'].concat(vals) : ['全部']
    })
    .catch(function (e)
    {
      console.error('读取生产台账类别字典失败:', e)
      return ['全部']
    })
}

/**
 * 按类别（产品类型）与关键词筛选生产台账
 * **本地筛选**：直接过滤 getLedgerList() 已加载的数组，不再重复查库
 * @param {Array} list - 已加载的台账数组
 * @param {String} category - 类别（全部/速冻蚝/即食蚝，对应 product_type 字典）
 * @param {String} keyword - 搜索关键词（匹配加工批次号/产品类型/原料批次号）
 * @returns {Array} 筛选后的台账数组
 */
function filterLedger(list, category, keyword)
{
  const kw = (keyword || '').trim().toLowerCase()
  return (list || []).filter(function (r)
  {
    if (category && category !== '全部' && r.category !== category) return false
    if (!kw) return true
    return String(r.no).toLowerCase().indexOf(kw) > -1
      || String(r.product).toLowerCase().indexOf(kw) > -1
      || String(r.ylbatch).toLowerCase().indexOf(kw) > -1
  })
}

/**
 * 按加工批次号异步删除生产台账（真实库删除）
 * @param {String} no - 加工批次号（processing_batch_id）
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removeLedger(no)
{
  return queryLedgers().then(function (rows)
  {
    const it = rows.find(function (r) { return String(r.processing_batch_id) === String(no) })
    if (!it) return false
    return uni.cxapp.DataSvr.del(MAJOR, MINOR_LEDGER, it.id)
      .then(function (ret) { return !!(ret && ret.ret === 0) })
      .catch(function () { return false })
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getLedgerList: getLedgerList,
  getLedgerCategories: getLedgerCategories,
  filterLedger: filterLedger,
  removeLedger: removeLedger,
  getLedgerStateTag: getLedgerStateTag,
  getLedgerStatusTag: getLedgerStatusTag
})
