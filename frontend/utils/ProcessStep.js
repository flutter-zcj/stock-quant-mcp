/**
 * ProcessStep.js - 加工环节（工序）顺序与环节批次清单工具
 * 功能说明：
 *   加工数据按环节录入。**批次清单直接以本环节记录表为准**（proc_step_*：门户端为进入该
 *   环节的批次预置记录行），本工具集中维护环节顺序与「上一环节表」映射，供加工批次列表
 *   （ProcessTask.js）、净化批次下拉（PurifyEdit.js）等复用，避免各页面各写一份、口径不一致。
 *
 *   「可录入批次」口径（已用真实库数据核对：清洗3 / 开壳3 / 消毒3 / 净化3 / 速冻1 / 杀菌1 / 包装2）：
 *     ① 本环节记录表里存在该批次的记录 —— 清单来自本环节表本身，未列入本环节的批次不出现；
 *     ② 本环节有前置环节时，前置环节必须「已完成」（任一前置已完成即视为已流转到本环节）。
 *     首环节（清洗）没有前置，只受 ① 约束。
 *
 *   环节顺序（与门户端 apps/admin/src/plugins/processing/ledger/StageEntry.vue 一致）：
 *     清洗 → 开壳 → 消毒 → 净化 → 速冻 / 杀菌 → 包装
 *     即食蚝：… → 净化 → 杀菌 → 包装；冷冻蚝：… → 净化 → 速冻 → 包装
 *     包装的前置为 杀菌 或 速冻（任一「已完成」即可）
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getStepTabname         - 取环节对应的环节表名
 * @method getStepMinor           - 取环节对应的实体子类型（minor）
 * @method getPrevStepNames       - 取环节的上一环节名数组（用于提示文案）
 * @method queryStepBatchStatus   - 查询本环节表内的加工批次及其本环节完成状态
 * @method queryCompletedBatchIds - 查询上一环节「已完成」的加工批次号集合（null 表示无需过滤）
 * @method filterStepBatches      - 过滤出本环节的加工批次行（本环节表有记录 + 前置已完成）
 */

const MAJOR_PROC = 301        // 业务主类型（加工）

/** 环节 → 环节表名 */
export const STEP_TABLES = {
  '清洗': 'proc_step_washing',
  '开壳': 'proc_step_shelling',
  '消毒': 'proc_step_disinfection',
  '净化': 'proc_step_purification',
  '速冻': 'proc_step_freezing',
  '杀菌': 'proc_step_sterilization',
  '包装': 'proc_step_packaging'
}

/** 环节 → 实体子类型 minor（cx_entity 子类型，DataSvr 查询用） */
export const STEP_MINORS = {
  '清洗': 3,
  '开壳': 4,
  '消毒': 5,
  '净化': 6,
  '速冻': 7,
  '杀菌': 8,
  '包装': 9
}

/**
 * 环节 → 上一环节名数组（单一事实来源，环节表名由 STEP_TABLES 反查）
 * 空数组：首环节（无前置，仅受「本环节表内是否有该批次」约束）；
 * 数组含多个值时，任一环节「已完成」即视为已流转到当前环节。
 */
export const PREV_STEP_NAMES = {
  '清洗': [],
  '开壳': ['清洗'],
  '消毒': ['开壳'],
  '净化': ['消毒'],
  '速冻': ['净化'],
  '杀菌': ['净化'],
  '包装': ['杀菌', '速冻']
}

/**
 * 环节 → 上一环节表名数组（由 PREV_STEP_NAMES 反查得到）
 * null：首环节；数组含多个值时任一「已完成」即视为已流转到当前环节。
 */
export const PREV_STEP_TABLES = (function ()
{
  const map = {}
  Object.keys(PREV_STEP_NAMES).forEach(function (name)
  {
    const prevNames = PREV_STEP_NAMES[name]
    map[name] = prevNames.length
      ? prevNames.map(function (n) { return STEP_TABLES[n] })
      : null
  })
  return map
})()

/** 环节完成状态字典值（cx_fldvalue: 待录入 / 已完成） */
export const STATUS_DONE = '已完成'
export const STATUS_PENDING = '待录入'

/** 环节表名 → minor（由上两个常量反查，避免手工维护两份） */
const TAB_MINORS = (function ()
{
  const map = {}
  Object.keys(STEP_TABLES).forEach(function (name)
  {
    map[STEP_TABLES[name]] = STEP_MINORS[name]
  })
  return map
})()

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
 * 查询某环节表内出现的加工批次号及其完成状态
 * 同一批次在该环节表内可能存在多条记录：任一条为「已完成」即视为已完成，否则取首条状态。
 * @param {String} tabname - 环节表名
 * @returns {Promise<Map<String, String>>} batch_id → 本环节完成状态（异常返回空 Map）
 */
function queryTableBatchStatus(tabname)
{
  const minor = TAB_MINORS[tabname]
  if (!minor)
  {
    return Promise.resolve(new Map())
  }
  return uni.cxapp.DataSvr.query(MAJOR_PROC, minor, {
    args: [['id', '>', 0, 'and']]
  })
    .then(toList)
    .then(function (rows)
    {
      const map = new Map()
      rows.forEach(function (r)
      {
        if (!r || !r.batch_id)
        {
          return
        }
        const id = String(r.batch_id)
        const st = r.completion_status == null ? '' : String(r.completion_status)
        if (!map.has(id) || st === STATUS_DONE)
        {
          map.set(id, st)
        }
      })
      return map
    })
    .catch(function (e)
    {
      console.error('查询环节表批次失败:', tabname, e)
      return new Map()
    })
}

/**
 * 取环节对应的环节表名
 * @param {String} link - 环节名（清洗/开壳/消毒/净化/速冻/杀菌/包装）
 * @returns {String} 环节表名，未知环节返回空串
 */
export function getStepTabname(link)
{
  return STEP_TABLES[link] || ''
}

/**
 * 取环节对应的实体子类型
 * @param {String} link - 环节名
 * @returns {Number} minor，未知环节返回 0
 */
export function getStepMinor(link)
{
  return STEP_MINORS[link] || 0
}

/**
 * 取环节的上一环节名数组
 * @param {String} link - 环节名
 * @returns {Array<String>} 上一环节名数组，首环节/未知环节返回空数组
 */
export function getPrevStepNames(link)
{
  return (PREV_STEP_NAMES[link] || []).slice()
}

/**
 * 查询本环节表内的加工批次及其本环节完成状态
 * 清单来源：门户端进入该环节时会为批次预置记录行，故「本环节表内有记录」= 已列入本环节。
 * @param {String} link - 环节名
 * @returns {Promise<Map<String, String>>} batch_id → 本环节完成状态（未知环节返回空 Map）
 */
export function queryStepBatchStatus(link)
{
  const tabname = STEP_TABLES[link]
  if (!tabname)
  {
    return Promise.resolve(new Map())
  }
  return queryTableBatchStatus(tabname)
}

/**
 * 查询上一环节「已完成」的加工批次号集合
 * @param {String} link - 当前环节名
 * @returns {Promise<Set<String>|null>} 已完成批次号集合；首环节/未知环节返回 null（表示无需过滤）
 */
export function queryCompletedBatchIds(link)
{
  const tabs = PREV_STEP_TABLES[link]
  if (!tabs || !tabs.length)
  {
    return Promise.resolve(null)
  }
  return Promise.all(tabs.map(function (tabname)
  {
    const minor = TAB_MINORS[tabname]
    if (!minor)
    {
      return Promise.resolve([])
    }
    return uni.cxapp.DataSvr.query(MAJOR_PROC, minor, {
      args: [['completion_status', '=', STATUS_DONE, 'and']]
    })
      .then(toList)
      .catch(function (e)
      {
        console.error('查询上一环节已完成批次失败:', tabname, e)
        return []
      })
  }))
    .then(function (lists)
    {
      const done = new Set()
      lists.forEach(function (rows)
      {
        rows.forEach(function (r)
        {
          if (r && r.batch_id)
          {
            done.add(String(r.batch_id))
          }
        })
      })
      return done
    })
}

/**
 * 过滤出本环节的加工批次行
 * 规则（见文件头「可录入批次」口径）：
 *   ① 本环节记录表里存在该批次的记录；
 *   ② 本环节有前置环节时，前置环节已完成（任一前置完成即可）。
 * 首环节（清洗）无前置，仅受 ① 约束。
 * @param {Array} rows - 加工批次主表（proc_processing_record）数据行（须含 batch_id）
 * @param {String} link - 当前环节名；不传或为未知环节时原样返回
 * @param {Map} [stepStatusMap] - 预先取到的本环节批次状态表（可选，避免重复查询）
 * @returns {Promise<Array>} 本环节的批次行
 */
export function filterStepBatches(rows, link, stepStatusMap)
{
  const list = rows || []
  if (!link || !STEP_TABLES[link])
  {
    return Promise.resolve(list)
  }
  return Promise.all([
    stepStatusMap ? Promise.resolve(stepStatusMap) : queryStepBatchStatus(link),
    queryCompletedBatchIds(link)
  ])
    .then(function (res)
    {
      const stepStatus = res[0]  // 本环节表内有记录的批次 → 本环节完成状态
      const prevDone = res[1]    // null 表示无前置环节
      return list.filter(function (r)
      {
        const id = String(r.batch_id || '')
        if (!stepStatus.has(id))
        {
          // 本环节表里没有该批次 → 尚未列入本环节
          return false
        }
        if (prevDone && !prevDone.has(id))
        {
          // 有前置环节但未完成 → 尚未流转到本环节
          return false
        }
        return true
      })
    })
}
