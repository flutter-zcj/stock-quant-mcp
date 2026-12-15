/**
 * PurifyEdit.js - 净化记录编辑（新增/修改共用）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「净化记录编辑」页提供单条净化记录查询、
 *           新增与更新，以及可关联的加工批次下拉。
 *           数据来源：proc_step_purification（_major=301 / _minor=6 净化环节表）；
 *           加工批次下拉取 proc_processing_record（301/2 加工批次主表）。
 *           **按环节过滤**：传入环节名（如「净化」）时只返回「本环节」的批次
 *           （本环节记录表内已列入 + 前置环节已完成）；不传则返回全部（编辑页下拉需要
 *           显示记录已关联的历史批次）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getPurifyById     - 按ID异步查询单条净化记录（编辑回填）
 * @method addPurify         - 异步新增净化记录
 * @method updatePurify      - 按ID异步更新净化记录
 * @method getPurifyBatches  - 异步取得可关联的加工批次下拉选项（可传环节名按本环节清单过滤）
 * @method getPurifyBatchInfo- 按加工批次号取批次主表基本信息（原料批次号自动带入）
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 proc_step_purification / proc_processing_record
 * 26-10-13     毛健康      表单字段一律使用数据库真实列名（batch_id/material_batch_id/
 *                       purification_method/start_time/end_time/water_temp/salinity/ph_value/
 *                       operator/remark/completion_status），不再做 batch/method/temp 等别名映射
 * 26-10-13     毛健康      getPurifyBatches 支持传入环节名，按「上一环节已完成」过滤批次
 * 26-10-13     毛健康      过滤口径改为「本环节表有记录 + 前置已完成」（清单以本环节记录表为准）
 * 26-10-14     毛健康      getPurifyById 改为返回数据库原始行（不再做别名/格式化映射）；
 *                       字段集合与格式化交给页面按 cx_fld 配置处理（utils/DbFields.js）
 * 26-11-05     毛健康      新增 getPurifyBatchInfo，净化表单选定关联批次后自动带入原料批次号
 */

import { filterStepBatches } from '../utils/ProcessStep.js'
import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR = 301           // 业务主类型（加工）
const MINOR_PURIFY = 6      // 净化环节表 proc_step_purification
const MINOR_RECORD = 2      // 加工批次主表 proc_processing_record

/** 可写列（与 proc_step_purification 真实列名一致） */
const WRITE_COLS = ['batch_id', 'material_batch_id', 'purification_method', 'start_time', 'end_time',
  'water_temp', 'salinity', 'ph_value', 'operator', 'remark', 'completion_status']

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
 * 按ID异步查询单条净化记录（编辑回填）
 * 返回数据库**原始行**（键即 proc_step_purification 真实列名），不做字段映射与格式化——
 * 字段集合、必填与日期格式化统一由页面按 cx_fld 配置（utils/DbFields.js）处理。
 * @param {Number|String} id - 净化记录ID
 * @returns {Promise<Object|null>} 净化记录原始行，未找到返回 null
 */
function getPurifyById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_PURIFY, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows) { return rows.length ? Object.assign({}, rows[0]) : null })
    .catch(function (e)
    {
      console.error('查询净化记录失败:', e)
      return null
    })
}

/**
 * 表单数据 → 净化表列（键即库列名，只取表单里出现过的键，避免清空其它列）
 * @param {Object} d - 表单数据（键为库列名）
 * @returns {Object} 列名 → 值
 */
function toCols(d)
{
  const att = {}
  WRITE_COLS.forEach(function (k)
  {
    if (d && d[k] !== undefined && d[k] !== '') att[k] = d[k]
  })
  return att
}

/**
 * 按加工批次号取批次主表的基本信息（净化表单「原料批次号」随关联批次自动带入）
 * @param {String} batchId - 加工批次号（PR-*）
 * @returns {Promise<Object|null>} { batch_id, material_batch_id }，未找到返回 null
 */
function getPurifyBatchInfo(batchId)
{
  const no = String(batchId || '').trim()
  if (!no)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, {
    args: [['batch_id', '=', no, 'and']]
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
        batch_id: r.batch_id || no,
        material_batch_id: r.material_batch_id || ''
      }
    })
    .catch(function (e)
    {
      console.error('查询加工批次基本信息失败:', no, e)
      return null
    })
}

/**
 * 异步新增净化记录
 * @param {Object} data - 净化表单数据
 * @returns {Promise<Object>} 写入结果
 */
function addPurify(data)
{
  return uni.cxapp.DataSvr.add(MAJOR, MINOR_PURIFY, toCols(data), 1)
}

/**
 * 按ID异步更新净化记录
 * @param {Number|String} id - 净化记录ID
 * @param {Object} data - 净化表单数据
 * @returns {Promise<Object>} 更新结果
 */
function updatePurify(id, data)
{
  const att = Object.assign({ id: id }, toCols(data))
  const cols = Object.keys(att).filter(function (k) { return k !== 'id' }).join(',')
  if (!cols)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_PURIFY, att, cols, 1)
}

/**
 * 异步取得可关联的加工批次下拉选项（proc_processing_record 301/2）
 * @param {String} link - 当前环节名（如「净化」）；传入时只返回本环节的批次
 *                        （本环节记录表内已列入 + 前置环节已完成），不传则返回全部
 * @returns {Promise<Array<{value:String,text:String}>>} 加工批次选项
 */
function getPurifyBatches(link)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, {
    args: [['id', '>', 0, 'and']],
    orderby: 'id DESC'
  })
    .then(toList)
    .then(function (rows) { return filterStepBatches(rows, link) })
    .then(function (rows)
    {
      return rows
        .filter(function (r) { return r.batch_id })
        .map(function (r)
        {
          return { value: r.batch_id, text: r.batch_id + (r.product_type ? ' · ' + r.product_type : '') }
        })
    })
    .catch(function (e)
    {
      console.error('查询加工批次失败:', e)
      return []
    })
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖） */
registerApi('PurifyEdit', {
  getPurifyById: getPurifyById,
  addPurify: addPurify,
  updatePurify: updatePurify,
  getPurifyBatches: getPurifyBatches,
  getPurifyBatchInfo: getPurifyBatchInfo
})
