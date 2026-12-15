/**
 * RawReceiveEdit.js - 原料接收编辑（新增/修改共用）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「原料来源登记」页提供接收方式、合规状态下拉选项，
 *           按原料批次号查询单条原料接收记录、新增与更新原料接收记录。
 *           数据来源：proc_raw_material_ledger（_major=301 / _minor=1 原料台账表）；
 *           下拉选项来自 cx_fldvalue（99/6）的该表字典配置。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getReceiveModeOptions - 异步取得运输方式下拉选项（来自字典 transport_method）
 * @method getAcceptOptions      - 异步取得合规性状态下拉选项（来自字典 compliance_status）
 * @method getRawReceiveById     - 按原料批次号异步查询单条原料接收记录（编辑回填）
 * @method addRawReceive         - 异步新增原料接收记录
 * @method updateRawReceive      - 按原料批次号异步更新原料接收记录
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 proc_raw_material_ledger（301/1），选项取字典
 * 26-10-12     毛健康      字典读取复用 zhpub fldvalue 管理器（queryFldValueListAuto），去掉自定义 DataSvr 查询
 * 26-10-13     毛健康      读写一律使用数据库真实列名（booking_no/farm_batch_id/material_batch_id/
 *                       product_type/supplier/variety/grade/quantity_kg/transport_method/
 *                       storage_date/compliance_status/operator/remark），去掉 camelCase 别名映射
 * 26-11-05     毛健康      可写列补 enterprise_id / enterprise_name，修复加工企业字段被白名单丢弃
 */

const MAJOR_PROC = 301          // 业务主类型（加工）
const MINOR_RAW_LEDGER = 1      // 原料台账表 proc_raw_material_ledger

const TABNAME = 'proc_raw_material_ledger'

/** 可写列（与 proc_raw_material_ledger 真实列名一致） */
const WRITE_COLS = ['material_batch_id', 'farm_batch_id', 'supplier', 'variety', 'product_type',
  'grade', 'quantity_kg', 'transport_method', 'storage_date', 'operator', 'compliance_status',
  'booking_no', 'enterprise_id', 'enterprise_name', 'remark']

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
 * 时间格式化：输出 YYYY-MM-DD HH:mm
 * @param {Date|String} v - 时间值
 * @returns {String} 格式化结果
 */
function fmt(v)
{
  if (!v) return ''
  const d = v instanceof Date ? v : new Date(v)
  if (isNaN(d.getTime())) return String(v)
  const p = function (n) { return ('0' + n).padStart(2, '0') }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}

/**
 * 读取某字段字典（复用 zhpub fldvalue 管理器：cx_fldvalue 99/6）
 * @param {String} colname - 字段名
 * @returns {Promise<Array<{value:String,text:String}>>} 选项数组
 */
function queryDict(colname)
{
  return uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: TABNAME, colname: colname, order: true })
    .then(function (list)
    {
      return (list || []).map(function (r)
      {
        const v = r.dbvalue == null ? '' : String(r.dbvalue)
        return { value: v, text: r.dispc || v }
      }).filter(function (o) { return o.value !== '' })
    })
    .catch(function (e)
    {
      console.error('读取字典失败:', colname, e)
      return []
    })
}

/**
 * 原料台账行 → 页面可用结构（键即库列名）
 * @param {Object} r - proc_raw_material_ledger 行
 * @returns {Object} 原料接收记录
 */
function mapRow(r)
{
  return {
    id: r.id,
    material_batch_id: r.material_batch_id || '',
    farm_batch_id: r.farm_batch_id || '',
    supplier: r.supplier || '',
    variety: r.variety || '',
    product_type: r.product_type || '',
    grade: r.grade == null ? '' : String(r.grade),
    quantity_kg: r.quantity_kg == null ? '' : String(r.quantity_kg),
    transport_method: r.transport_method || '',
    storage_date: fmt(r.storage_date),
    operator: r.operator || '',
    compliance_status: r.compliance_status || '',
    booking_no: r.booking_no || '',
    enterprise_id: r.enterprise_id == null ? '' : String(r.enterprise_id),
    enterprise_name: r.enterprise_name || '',
    remark: r.remark || ''
  }
}

/**
 * 异步取得运输方式下拉选项（来自字典 transport_method）
 * @returns {Promise<Array>} 选项（{value, text}）
 */
function getReceiveModeOptions()
{
  return queryDict('transport_method')
}

/**
 * 异步取得合规性状态下拉选项（来自字典 compliance_status）
 * @returns {Promise<Array>} 选项（{value, text}）
 */
function getAcceptOptions()
{
  return queryDict('compliance_status')
}

/**
 * 按原料批次号异步查询单条原料接收记录（编辑回填）
 * @param {String} id - 原料批次号（material_batch_id）
 * @returns {Promise<Object|null>} 匹配的记录，未找到返回 null
 */
function getRawReceiveById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR_PROC, MINOR_RAW_LEDGER, {
    args: [['material_batch_id', '=', id, 'and']]
  })
    .then(toList)
    .then(function (rows) { return rows.length ? mapRow(rows[0]) : null })
    .catch(function (e)
    {
      console.error('查询原料接收记录失败:', e)
      return null
    })
}

/**
 * 页面数据 → 原料台账列（键即库列名，只取表单里出现过的键，避免清空其它列）
 * @param {Object} d - 页面数据（键为库列名）
 * @returns {Object} 列名 → 值
 */
function toCols(d)
{
  const att = {}
  WRITE_COLS.forEach(function (k)
  {
    if (!d || d[k] === undefined) return
    att[k] = (k === 'quantity_kg') ? (Number(d[k]) || 0) : d[k]
  })
  return att
}

/**
 * 异步新增原料接收记录
 * @param {Object} data - 新增的接收数据
 * @returns {Promise<Object>} 写入结果
 */
function addRawReceive(data)
{
  return uni.cxapp.DataSvr.add(MAJOR_PROC, MINOR_RAW_LEDGER, toCols(data || {}), 1)
}

/**
 * 按原料批次号异步更新指定原料接收记录
 * @param {String} id   - 原料批次号（material_batch_id）
 * @param {Object} data - 更新的接收数据
 * @returns {Promise<Object|null>} 更新结果，未找到返回 null
 */
function updateRawReceive(id, data)
{
  return getRawReceiveById(id).then(function (row)
  {
    if (!row)
    {
      return null
    }
    const att = Object.assign({ id: row.id }, toCols(data || {}))
    const cols = Object.keys(att).filter(function (k) { return k !== 'id' }).join(',')
    if (!cols)
    {
      return null
    }
    return uni.cxapp.DataSvr.update(MAJOR_PROC, MINOR_RAW_LEDGER, att, cols, 1)
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getReceiveModeOptions: getReceiveModeOptions,
  getAcceptOptions: getAcceptOptions,
  getRawReceiveById: getRawReceiveById,
  addRawReceive: addRawReceive,
  updateRawReceive: updateRawReceive
})
