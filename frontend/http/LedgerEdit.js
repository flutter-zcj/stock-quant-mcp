/**
 * LedgerEdit.js - 生产台账编辑（新增/修改共用）数据接口（对接 proc_production_ledger 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「生产台账编辑」页提供可关联加工批次下拉选项、
 *           按ID查询生产台账、新增与更新生产台账记录等数据，数据源为底层 proc_production_ledger
 *           实体（major=301, minor=10）；下拉选项（产品类型/生产状态/质检状态）由底层 cx2-fld 按
 *           字段 tabname + colname 自动取 cx_fldvalue 字典，加工批次为运行时列表需页面注册。
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getLedgerBatchOptions - 异步取得可关联的加工批次下拉选项（proc_processing_record）
 * @method getLedgerMaterialBatchOptions - 异步取得可关联的原料批次下拉选项（proc_raw_material_ledger）
 * @method getLedgerById - 按ID异步查询单条生产台账（编辑回填）
 * @method addLedger - 异步新增生产台账记录
 * @method updateLedger - 按ID异步更新生产台账记录
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-13     毛健康      改为真实实体：字段与 proc_production_ledger 列一一对应，去掉 mock 选项与内存数据
 * 26-10-13     毛健康      新增 getLedgerMaterialBatchOptions：原料批次号由文本框改为多选（该列可存多个批次）
 * 26-10-14     毛健康      getLedgerById 改为返回数据库原始行（不再做字段映射与格式化）；
 *                       字段集合、必填与日期格式化统一由页面按 cx_fld 配置（utils/DbFields.js）处理；
 *                       toCols 改为浅拷贝（列白名单/转型由页面 DbFields.toCols 完成）
 */

const MAJOR = 301            // 业务主类型（加工）
const MINOR_LEDGER = 10      // 生产台账实体 proc_production_ledger
const MINOR_PROC = 2         // 加工批次主表 proc_processing_record
const MINOR_RAW = 1          // 原料台账表 proc_raw_material_ledger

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
 * 将编辑表单对象映射为 proc_production_ledger 列（保存用）
 * 列白名单与按库配置转型由页面 utils/DbFields.js 的 toCols 完成，此处仅浅拷贝
 * @param {Object} d - 编辑表单对象（键为库列名）
 * @returns {Object} 列属性对象
 */
function toCols(d)
{
  return Object.assign({}, d || {})
}

/**
 * 异步取得可关联的加工批次下拉选项（proc_processing_record 的 batch_id）
 * @returns {Promise<Array<{value:String,text:String}>>} 加工批次选项
 */
function getLedgerBatchOptions()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_PROC, { args: [['id', '>', 0, null]], orderby: 'id desc' })
    .then(toList)
    .then(function (rows)
    {
      return rows
        .filter(function (r) { return r.batch_id })
        .map(function (r)
        {
          return { value: r.batch_id, text: r.batch_id + (r.product_type ? ' · ' + r.product_type : '') }
        })
    })
    .catch(function (e) { console.error('读取加工批次失败:', e); return [] })
}

/**
 * 异步取得可关联的原料批次下拉选项（proc_raw_material_ledger 的 material_batch_id）
 * 注：proc_production_ledger.material_batch_id 可存多个批次（逗号分隔，如
 *     'RM-20260820-GX-5819,RM-20260821-GX-5388'），故表单侧用多选。
 * @returns {Promise<Array<{value:String,text:String}>>} 原料批次选项
 */
function getLedgerMaterialBatchOptions()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RAW, { args: [['id', '>', 0, null]], orderby: 'id desc' })
    .then(toList)
    .then(function (rows)
    {
      return rows
        .filter(function (r) { return r.material_batch_id })
        .map(function (r)
        {
          const extra = [r.product_type, r.variety].filter(Boolean).join(' · ')
          return { value: r.material_batch_id, text: extra ? r.material_batch_id + '（' + extra + '）' : r.material_batch_id }
        })
    })
    .catch(function (e) { console.error('读取原料批次失败:', e); return [] })
}

/**
 * 按ID异步查询单条生产台账（编辑回填）
 * 返回数据库**原始行**（键即 proc_production_ledger 真实列名），字段映射与格式化由页面按 cx_fld 配置处理。
 * @param {Number|String} id - 生产台账ID
 * @returns {Promise<Object|null>} 生产台账原始行，未找到返回 null
 */
function getLedgerById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_LEDGER, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows) { return rows.length ? Object.assign({}, rows[0]) : null })
    .catch(function (e) { console.error('查询生产台账失败:', e); return null })
}

/**
 * 异步新增生产台账记录（真实库插入）
 * @param {Object} data - 新增的生产台账数据（batch_no/processing_batch_id/material_batch_id/
 *                        production_date/product_type/status/qc_status/spec）
 * @returns {Promise<Object|null>} 新增后的记录，失败返回 null
 */
function addLedger(data)
{
  const cols = toCols(data || {})
  return uni.cxapp.DataSvr.add(MAJOR, MINOR_LEDGER, cols)
    .then(function (ret) { return Object.assign({}, data, { id: ret && ret.id }) })
    .catch(function (e) { console.error('新增生产台账失败:', e); return null })
}

/**
 * 按ID异步更新指定生产台账记录（真实库更新）
 * @param {Number|String} id - 生产台账ID
 * @param {Object} data - 更新的生产台账数据
 * @returns {Promise<Object|null>} 更新后的记录，失败返回 null
 */
function updateLedger(id, data)
{
  const cols = Object.assign(toCols(data || {}), { id: id })
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_LEDGER, cols)
    .then(function () { return Object.assign({}, data, { id: id }) })
    .catch(function (e) { console.error('更新生产台账失败:', e); return null })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getLedgerBatchOptions: getLedgerBatchOptions,
  getLedgerMaterialBatchOptions: getLedgerMaterialBatchOptions,
  getLedgerById: getLedgerById,
  addLedger: addLedger,
  updateLedger: updateLedger
})
