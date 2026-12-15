/**
 * ProcessLinkAdd.js - 加工环节录入（新增/修改共用）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「加工环节录入」页提供加工环节、质检结果下拉选项，
 *           按加工批次号查询/新增/更新加工环节记录。**数据与表单字段全部来自数据库**：
 *   - 环节选项   → cx_fldvalue（99/6）的 proc_processing_record.latest_step 字典
 *   - 质检结果   → cx_fldvalue（99/6）的 proc_production_ledger.qc_status 字典
 *   - 环节表单字段 → cx_fld（99/5）中该环节表的字段配置（中文名/类型/顺序/必填）
 *   - 环节数据   → 各环节表（proc_step_*，_major=301）
 *
 * 实体说明（schema: zgis，major=301 加工）：
 *   proc_step_washing       (301/3) 清洗环节
 *   proc_step_shelling      (301/4) 开壳环节
 *   proc_step_disinfection  (301/5) 消毒环节
 *   proc_step_purification  (301/6) 净化环节
 *   proc_step_freezing      (301/7) 速冻环节
 *   proc_step_sterilization (301/8) 杀菌环节
 *   proc_step_packaging     (301/9) 包装环节
 *   每个环节表以 batch_id（加工批次号 PR-*）+ material_batch_id（原料批次号 RM-*）关联加工批次。
 *
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getLinkOptions     - 异步取得加工环节下拉选项（来自 cx_fldvalue 字典）
 * @method getQcResultOptions - 异步取得质检结果下拉选项（来自 cx_fldvalue 字典）
 * @method getStepFields      - 按环节异步取得该环节的表单字段分组（来自 cx_fld 配置）
 * @method getStepBatchInfo   - 按加工批次号取「基本信息」（加工批次号 + 原料批次号，表单带入用）
 * @method getProcLinkById    - 按环节 + 加工批次号异步查询环节记录（编辑回填）
 * @method addProcLink        - 异步新增环节记录（写入对应环节表）
 * @method updateProcLink     - 按加工批次号异步更新环节记录
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体：选项取字典、字段取 cx_fld、数据读写各环节表
 * 26-10-12     毛健康      字典读取复用 zhpub fldvalue 管理器（queryFldValueListAuto），去掉自定义 DataSvr 查询
 * 26-10-13     毛健康      getStepFields 生成的字段补 tabname（下拉改由底层 cx2-fld 按 tabname+colname 自动取字典），
 *                       去掉页面侧 options 预取与 completion_status 兜底常量
 * 26-10-13     毛健康      「基本信息」字段（加工批次号/原料批次号）改为只读带入：editable=0；
 *                       新增 getStepBatchInfo 取加工批次主表的批次信息供表单带入；
 *                       注册改为 registerApi（防同名覆盖）
 */

import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR_PROC = 301         // 业务主类型（加工）
const MINOR_RECORD = 2         // 加工批次主表 proc_processing_record

/** 环节 → 环节表配置（minor 为实体子类型，tabname 用于查字段配置） */
const STEP_CONF =
{
  '清洗': { minor: 3, tabname: 'proc_step_washing' },
  '开壳': { minor: 4, tabname: 'proc_step_shelling' },
  '消毒': { minor: 5, tabname: 'proc_step_disinfection' },
  '净化': { minor: 6, tabname: 'proc_step_purification' },
  '速冻': { minor: 7, tabname: 'proc_step_freezing' },
  '杀菌': { minor: 8, tabname: 'proc_step_sterilization' },
  '包装': { minor: 9, tabname: 'proc_step_packaging' }
}

/** 环节表单中归入「基本信息」组的字段（由所选加工批次带入，只读不可改，与门户端 KEY_FIELDS 一致） */
const BASE_COLS = ['batch_id', 'material_batch_id']
/** 环节表单中归入「完成情况」组的字段 */
const STATUS_COLS = ['completion_status']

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
 * 读取某表的某字段字典（复用 zhpub fldvalue 管理器：cx_fldvalue 99/6）
 * @param {String} tabname - 表名
 * @param {String} colname - 字段名
 * @returns {Promise<Array<{value:String,text:String}>>} 选项数组
 */
function queryDict(tabname, colname)
{
  return uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: tabname, colname: colname, order: true })
    .then(function (list)
    {
      return (list || [])
        .map(function (r)
        {
          const v = r.dbvalue == null ? '' : String(r.dbvalue)
          return { value: v, text: r.dispc || v }
        })
        .filter(function (o) { return o.value !== '' })
    })
    .catch(function (e)
    {
      console.error('读取字典失败:', tabname + '.' + colname, e)
      return []
    })
}

/**
 * 异步取得加工环节下拉选项（来自 cx_fldvalue 字典）
 * @returns {Promise<Array<{value:String,text:String}>>} 环节选项
 */
function getLinkOptions()
{
  return queryDict('proc_processing_record', 'latest_step').then(function (list)
  {
    return list.length ? list : Object.keys(STEP_CONF).map(function (k) { return { value: k, text: k } })
  })
}

/**
 * 异步取得质检结果下拉选项（来自 cx_fldvalue 字典）
 * @returns {Promise<Array<{value:String,text:String}>>} 质检结果选项
 */
function getQcResultOptions()
{
  return queryDict('proc_production_ledger', 'qc_status')
}

/**
 * 按环节异步取得该环节的表单字段分组（来自 cx_fld 配置）
 * @param {String} link - 环节名（清洗/开壳/消毒/净化/速冻/杀菌/包装）
 * @returns {Promise<Object>} { base: 基本信息字段, params: 环节参数字段, status: 完成情况字段 }
 */
function getStepFields(link)
{
  const conf = STEP_CONF[link]
  if (!conf)
  {
    return Promise.resolve({ base: [], params: [], status: [] })
  }

  // 字段配置由登录后的 init 一次性载入，直接读 fld 管理器缓存，不再单独查 cx_fld
  return uni.cxapp.fld.queryFldListAuto({ tabname: conf.tabname, order: true, removeOrder0: false })
    .then(function (rows)
    {
      // 仅取可编辑字段（排除 created_at 等只读列）
      const editable = rows.filter(function (r) { return r.editable && r.disptype !== 0 })

      // 字段直接带 tabname：底层 cx2-fld 对下拉类字段会按 (tabname, colname) 自动查 cx_fldvalue 字典，
      // 页面传的 options 会被组件重置为空，故这里不再预取选项。
      // 「基本信息」（加工批次号/原料批次号）由所选加工批次带入，一律只读（editable=0）：
      // cx2-fld 的 readonly 判定为「新增/编辑模式下取 !editable」，故置 0 即不可编辑。
      const fields = editable.map(function (r)
      {
        const isBase = BASE_COLS.indexOf(r.colname) > -1
        return {
          colname: r.colname,
          tabname: r.tabname || conf.tabname,
          namec: r.namec || r.colname,
          disptype: Number(r.disptype),
          disporder: r.disporder,
          editable: isBase ? 0 : 1,
          nullable: Number(r.nullable) === 0 ? 0 : 1
        }
      })

      const pick = function (cols)
      {
        return fields.filter(function (f) { return cols.indexOf(f.colname) > -1 })
      }
      const base = pick(BASE_COLS)
      const status = pick(STATUS_COLS)
      const params = fields.filter(function (f)
      {
        return BASE_COLS.indexOf(f.colname) === -1 && STATUS_COLS.indexOf(f.colname) === -1
      })
      return { base: base, params: params, status: status }
    })
    .catch(function (e)
    {
      console.error('读取环节字段配置失败:', link, e)
      return { base: [], params: [], status: [] }
    })
}

/**
 * 按加工批次号取「基本信息」（加工批次号 + 原料批次号）
 * 用于环节录入页：批次由批次选择页带入后，基本信息随批次带入且不可编辑。
 * @param {String} batchId - 加工批次号（PR-*）
 * @returns {Promise<Object|null>} { batch_id, material_batch_id }，未找到返回 null
 */
function getStepBatchInfo(batchId)
{
  if (!batchId)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR_PROC, MINOR_RECORD, {
    args: [['batch_id', '=', batchId, 'and']]
  })
    .then(toList)
    .then(function (rows)
    {
      const r = rows[0]
      if (!r)
      {
        return null
      }
      return {
        batch_id: r.batch_id || batchId,
        material_batch_id: r.material_batch_id || ''
      }
    })
    .catch(function (e)
    {
      console.error('查询加工批次基本信息失败:', batchId, e)
      return null
    })
}

/**
 * 按环节 + 加工批次号异步查询环节记录（编辑回填）
 * @param {String} link - 环节名
 * @param {String} batchId - 加工批次号（PR-*）
 * @returns {Promise<Object|null>} 环节记录（含 id 与各字段原始值），未找到返回 null
 */
function getProcLinkById(link, batchId)
{
  const conf = STEP_CONF[link]
  if (!conf || !batchId)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR_PROC, conf.minor, {
    args: [['batch_id', '=', batchId, 'and']]
  })
    .then(toList)
    .then(function (rows) { return rows.length ? Object.assign({}, rows[0]) : null })
    .catch(function (e)
    {
      console.error('查询环节记录失败:', link, batchId, e)
      return null
    })
}

/**
 * 异步新增环节记录（写入对应环节表）
 * @param {String} link - 环节名
 * @param {Object} data - 环节字段（列名 → 值）
 * @returns {Promise<Object>} 写入结果
 */
function addProcLink(link, data)
{
  const conf = STEP_CONF[link]
  if (!conf)
  {
    return Promise.reject(new Error('未知环节：' + link))
  }
  return uni.cxapp.DataSvr.add(MAJOR_PROC, conf.minor, data || {}, 1)
}

/**
 * 按环节 + 加工批次号异步更新环节记录
 * @param {String} link - 环节名
 * @param {String} batchId - 加工批次号
 * @param {Object} data - 待更新字段（列名 → 值）
 * @returns {Promise<Object|null>} 更新结果，未找到记录返回 null
 */
function updateProcLink(link, batchId, data)
{
  const conf = STEP_CONF[link]
  if (!conf)
  {
    return Promise.reject(new Error('未知环节：' + link))
  }
  return getProcLinkById(link, batchId).then(function (row)
  {
    if (!row)
    {
      return null
    }
    const att = Object.assign({ id: row.id }, data || {})
    const cols = Object.keys(data || {}).join(',')
    return uni.cxapp.DataSvr.update(MAJOR_PROC, conf.minor, att, cols, 1)
  })
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖） */
registerApi('ProcessLinkAdd', {
  getLinkOptions: getLinkOptions,
  getQcResultOptions: getQcResultOptions,
  getStepFields: getStepFields,
  getStepBatchInfo: getStepBatchInfo,
  getProcLinkById: getProcLinkById,
  addProcLink: addProcLink,
  updateProcLink: updateProcLink
})
