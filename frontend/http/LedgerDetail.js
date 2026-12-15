/**
 * LedgerDetail.js - 生产台账详情数据接口（对接 proc_production_ledger 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「生产台账详情」页提供详情查询，
 *           数据源为底层 proc_production_ledger 实体（major=301, minor=10）；
 *           表头基础信息取台账行，关联养殖场取加工批次主表 proc_processing_record（301/2）；
 *           工序卡片按 7 张环节表（proc_step_washing/shelling/disinfection/purification/
 *           freezing/sterilization/packaging）按 batch_id 关联真实数据生成，
 *           卡片内字段的中文名与顺序来自 cx_fld 配置（99/5）。
 *           「养殖场与原料信息」卡片：原料取自原料台账表 proc_raw_material_ledger（301/1），
 *           按台账 material_batch_id 关联（该列可能是逗号分隔的多个批次，逐条展开）；
 *           养殖场档案取自 aqu_farm（major=201, minor=2），按原料供应商 / 加工批次的养殖场名称反查；
 *           两部分字段的中文名、顺序、日期形态（disptype=3 只到天）与字典值（grade 等）
 *           全部来自 cx_fld（99/5）与 cx_fldvalue（99/6）的库配置，前端不臆造字段。
 *           通过 utils/ApiRegistry.js 的 registerApi 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getLedgerDetailById - 按ID异步查询生产台账详情（含养殖场与原料信息、各工序卡片）
 * @method getProcessTag - 取得工序状态（已完成/进行中/待录入）对应的 .ds-tag 修饰类
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-13     毛健康      改为真实实体：表头取台账+加工批次，工序卡片由 7 张环节表按 batch_id 动态生成
 * 26-10-13     毛健康      新增「养殖场与原料信息」：原料按 material_batch_id（多批次）取原料台账表、
 *                       养殖场按名称反查 aqu_farm 档案；字段中文名/顺序/日期/字典全部走 cx_fld、cx_fldvalue；
 *                       注册改为 registerApi（防同名覆盖）
 */

import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR = 301        // 业务主类型（加工）
const MINOR_LEDGER = 10  // 生产台账实体 proc_production_ledger
const MINOR_PROC = 2     // 加工批次主表 proc_processing_record
const MINOR_RAW = 1      // 原料台账表 proc_raw_material_ledger
const MAJOR_AQU = 201    // 业务主类型（养殖）
const MINOR_FARM = 2     // 养殖场档案 aqu_farm

/**
 * 工序顺序与对应环节表（minor 为 cx_entity 中的实体子类型）
 * @type {Array<{name:String, tabname:String, minor:Number}>}
 */
const STEP_CONF = [
  { name: '清洗', tabname: 'proc_step_washing', minor: 3 },
  { name: '开壳', tabname: 'proc_step_shelling', minor: 4 },
  { name: '消毒', tabname: 'proc_step_disinfection', minor: 5 },
  { name: '净化', tabname: 'proc_step_purification', minor: 6 },
  { name: '速冻', tabname: 'proc_step_freezing', minor: 7 },
  { name: '杀菌', tabname: 'proc_step_sterilization', minor: 8 },
  { name: '包装', tabname: 'proc_step_packaging', minor: 9 }
]

/** 工序状态对应的标签样式 class */
const PROCESS_TAG = {
  '已完成': 'green',
  '进行中': 'org',
  '待录入': 'gray'
}

/** 卡片内不展示的系统列（工序卡片） */
const SKIP_COLS = ['id', 'batch_id', 'material_batch_id', 'created_at', 'updated_at', 'update_time', 'create_time']

/** 质检状态对应的标签样式 class（字典值：合格 / 待检 / 温度异常） */
const QC_TAG = {
  '合格': 'green',
  '待检': 'org',
  '温度异常': 'red'
}

/** 原料合规性状态对应的标签样式 class（字典值：合规 / 非合规） */
const COMPLIANCE_TAG = {
  '合规': 'green',
  '非合规': 'red'
}

/** 原料台账表名（字段配置、字典以表名为主键） */
const TAB_RAW = 'proc_raw_material_ledger'
/** 养殖场档案表名 */
const TAB_FARM = 'aqu_farm'

/**
 * 原料信息块内不重复展示的列：
 * id/时间戳为系统列；material_batch_id 用作块标题；compliance_status 用作块标题右侧标签
 */
const RAW_SKIP_COLS = ['id', 'material_batch_id', 'compliance_status', 'created_at', 'updated_at', 'create_time', 'update_time']

/**
 * 养殖场信息块展示的真实列（顺序即展示顺序）
 * 说明：aqu_farm 在 cx_fld 里多数列 disporder=0（PC 端表单不出现），
 *       这里按「养殖场档案摘要」挑出下列**真实列**展示，中文名仍取库配置 namec，
 *       库里没配中文名的列直接跳过（不臆造字段）。
 */
const FARM_COLS = ['farm_code', 'sea_area_name', 'culture_type', 'variety', 'principal', 'contact_phone', 'address', 'longitude', 'latitude']

/** 日期展示形态（cx_fld.disptype，与 CxConst.DISP_DATE 一致） */
const DISP_DATE = 3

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
 * 时间取值（YYYY-MM-DD HH:mm）
 * @param {*} v - 时间值
 * @returns {String} YYYY-MM-DD HH:mm
 */
function timeText(v)
{
  return normTime(v)
}

/**
 * 单元格取值文本
 * @param {*} v - 原始值
 * @returns {String} 展示文本
 */
function cellText(v)
{
  if (v === null || v === undefined || v === '') return '—'
  // 时间戳/日期统一裁剪到分钟
  if (v instanceof Date || /^\d{4}-\d{2}-\d{2}T/.test(String(v))) return timeText(v)
  return String(v)
}

/**
 * 取得工序状态对应的 .ds-tag 修饰类
 * @param {String} state - 工序状态（已完成/进行中/待录入）
 * @returns {String} 对应的 .ds-tag 修饰类
 */
function getProcessTag(state)
{
  return PROCESS_TAG[state] || 'gray'
}

/**
 * 读取某张表在 cx_fld 中的字段配置（中文名 + 顺序来自库）
 * @param {String} tabname - 表名
 * @returns {Promise<Array>} 字段配置数组（按 disporder 升序）
 */
function queryTblFields(tabname)
{
  // 字段配置由登录后的 init 一次性载入，直接读 fld 管理器缓存，不再单独查 cx_fld
  return uni.cxapp.fld.queryFldListAuto({ tabname: tabname, order: true, removeOrder0: false })
    .then(function (list) { return list || [] })
    .catch(function () { return [] })
}

/**
 * 读取某张表在 cx_fldvalue 中的字典（colname + dbvalue → 展示文本）
 * @param {String} tabname - 表名
 * @returns {Promise<Object>} 字典映射
 */
function queryDict(tabname)
{
  // 字典同样由 init 载入，直接读 fldvalue 管理器缓存
  return Promise.resolve(uni.cxapp.fldvalue.queryFldValueList(tabname) || [])
    .then(function (rows)
    {
      const map = {}
      rows.forEach(function (x)
      {
        const k = String(x.colname) + '|' + String(x.dbvalue)
        if (!(k in map)) map[k] = x.dispc
      })
      return map
    })
    .catch(function () { return {} })
}

/**
 * 字典值翻译（库里没配字典的原样返回）
 * @param {Object} dict - 字典映射
 * @param {String} colname - 列名
 * @param {*} v - 原始值
 * @returns {*} 展示值
 */
function dictText(dict, colname, v)
{
  if (v === null || v === undefined || v === '') return v
  const k = colname + '|' + String(v)
  return (dict && Object.prototype.hasOwnProperty.call(dict, k)) ? dict[k] : v
}

/**
 * 按字段配置取值：字典翻译 + 日期字段（disptype=3）只到天
 * @param {Object} fld - cx_fld 字段配置行
 * @param {Object} row - 数据行
 * @param {Object} dict - 字典映射
 * @returns {String} 展示文本
 */
function fldText(fld, row, dict)
{
  const v = dictText(dict, fld.colname, row[fld.colname])
  if (Number(fld.disptype) === DISP_DATE) return dateText(v)
  return cellText(v)
}

/**
 * 数组去重追加（空值忽略）
 * @param {Array<String>} arr - 目标数组
 * @param {*} v - 待追加值
 */
function pushUnique(arr, v)
{
  const s = String(v === null || v === undefined ? '' : v).trim()
  if (!s) return
  if (arr.indexOf(s) === -1) arr.push(s)
}

/**
 * 组装单个工序卡片
 * @param {Object} step - 工序配置（name/tabname/minor）
 * @param {String} batchId - 加工批次号（环节表 batch_id）
 * @returns {Promise<Object|null>} 工序卡片，无数据返回 null
 */
function buildProcessCard(step, batchId)
{
  return Promise.all([
    uni.cxapp.DataSvr.query(MAJOR, step.minor, {
      args: [['batch_id', '=', batchId, 'and']]
    }).then(toList).catch(function () { return [] }),
    queryTblFields(step.tabname)
  ]).then(function (res)
  {
    const row = res[0][0]
    if (!row) return null
    const flds = res[1]
    const state = row.completion_status || '待录入'
    // 字段中文名/顺序来自 cx_fld；未配置的列不展示
    const items = flds
      .filter(function (f) { return SKIP_COLS.indexOf(f.colname) === -1 })
      .map(function (f)
      {
        return { k: f.namec || f.colname, v: cellText(row[f.colname]) }
      })
    return {
      name: step.name,
      tabname: step.tabname,
      time: timeText(row.start_time || row.operation_time || row.pack_time || row.created_at),
      state: state,
      tag: getProcessTag(state),
      open: false,
      items: items
    }
  })
}

/**
 * 组装单个原料信息块（一个原料批次）
 * @param {Object} row - proc_raw_material_ledger 数据行
 * @param {Array} flds - 该表的 cx_fld 字段配置
 * @param {Object} dict - 该表的 cx_fldvalue 字典
 * @returns {Object} 原料信息块（批次号 + 合规标签 + 键值项）
 */
function buildMaterialBlock(row, flds, dict)
{
  const items = flds
    .filter(function (f) { return RAW_SKIP_COLS.indexOf(f.colname) === -1 })
    .map(function (f)
    {
      return {
        k: f.namec || f.colname,
        v: fldText(f, row, dict),
        // 备注等长句字段独占整行（避免两列布局把长文本挤成窄条）
        wide: f.colname === 'remark'
      }
    })
  const cs = dictText(dict, 'compliance_status', row.compliance_status)
  return {
    no: row.material_batch_id || '',
    supplier: row.supplier || '',
    compliance: cs || '',
    complianceTag: COMPLIANCE_TAG[cs] || 'gray',
    items: items
  }
}

/**
 * 组装单个养殖场信息块（按名称反查 aqu_farm 档案）
 * @param {String} name - 养殖场名称
 * @param {Array} farmRows - aqu_farm 数据行
 * @param {Array} farmFlds - aqu_farm 的 cx_fld 字段配置
 * @returns {Object} 养殖场信息块（名称 + 键值项）
 */
function buildFarmBlock(name, farmRows, farmFlds)
{
  const map = {}
  farmFlds.forEach(function (f) { map[f.colname] = f })
  const row = farmRows.find(function (x) { return String(x.farm_name) === String(name) }) || null
  const items = []
  if (row)
  {
    FARM_COLS.forEach(function (col)
    {
      const f = map[col]
      // 库里没有配置中文名的列不展示
      if (!f || !f.namec) return
      items.push({ k: f.namec, v: fldText(f, row, {}) })
    })
  }
  return { name: name, items: items }
}

/**
 * 查询原料台账全表（原料批次为逗号分隔取值，统一取回后按需匹配）
 * @returns {Promise<Array>} 原料台账行数组
 */
function queryRawRows()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RAW, { args: [['id', '>', 0, null]] })
    .then(toList)
    .catch(function () { return [] })
}

/**
 * 查询养殖场档案全表（按名称匹配）
 * @returns {Promise<Array>} aqu_farm 行数组
 */
function queryFarmRows()
{
  return uni.cxapp.DataSvr.query(MAJOR_AQU, MINOR_FARM, { args: [['id', '>', 0, null]] })
    .then(toList)
    .catch(function () { return [] })
}

/**
 * 按ID异步查询生产台账详情（含养殖场与原料信息、各工序卡片）
 * @param {Number|String} id - 生产台账ID
 * @returns {Promise<Object|null>} 生产台账详情，未找到返回 null
 */
function getLedgerDetailById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_LEDGER, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows)
    {
      const r = rows[0]
      if (!r) return null
      const batchId = r.processing_batch_id || ''
      return Promise.all([
        uni.cxapp.DataSvr.query(MAJOR, MINOR_PROC, { args: [['batch_id', '=', batchId, 'and']] })
          .then(toList).catch(function () { return [] }),
        Promise.all(STEP_CONF.map(function (s) { return buildProcessCard(s, batchId) })),
        queryRawRows(),
        queryTblFields(TAB_RAW),
        queryDict(TAB_RAW),
        queryFarmRows(),
        queryTblFields(TAB_FARM)
      ]).then(function (res)
      {
        const proc = res[0][0] || {}
        const processes = res[1].filter(function (p) { return !!p })
        const rawRows = res[2]
        const rawFlds = res[3]
        const rawDict = res[4]
        const farmRows = res[5]
        const farmFlds = res[6]

        // 原料批次号在台账里可能是逗号分隔的多个批次，按顺序逐条展开
        const rawNos = String(r.material_batch_id || '')
          .split(',')
          .map(function (s) { return s.trim() })
          .filter(function (s) { return !!s })
        const materials = rawNos
          .map(function (no)
          {
            return rawRows.find(function (x) { return String(x.material_batch_id) === no })
          })
          .filter(function (x) { return !!x })
          .map(function (row) { return buildMaterialBlock(row, rawFlds, rawDict) })

        // 养殖场：优先取原料台账的供应商，其次取加工批次主表的养殖场名称（可能用「、」分隔多个）
        const farmNames = []
        materials.forEach(function (m) { pushUnique(farmNames, m.supplier) })
        String(proc.farm_name || '').split(/[、,，]/).forEach(function (n) { pushUnique(farmNames, n) })
        const farms = farmNames.map(function (n) { return buildFarmBlock(n, farmRows, farmFlds) })

        const qc = r.qc_status || ''
        return {
          id: r.id,
          no: batchId,                              // 加工批次号
          rawNo: r.material_batch_id || '',         // 原料批次号
          product: r.product_type || '',            // 产品名称（产品类型）
          batchNo: r.batch_no || '',                // 产品批次号
          spec: r.spec || '',                       // 规格
          farm: proc.farm_name || '',               // 关联养殖场（取自加工批次主表）
          produceDate: dateText(r.production_date), // 生产日期
          quality: qc,                              // 质检状态
          qualityTag: QC_TAG[qc] || 'gray',
          farms: farms,                             // 养殖场与原料信息卡：养殖场信息
          materials: materials,                     // 养殖场与原料信息卡：原料信息
          processes: processes
        }
      })
    })
    .catch(function (e) { console.error('查询生产台账详情失败:', e); return null })
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖） */
registerApi('LedgerDetail', {
  getLedgerDetailById: getLedgerDetailById,
  getProcessTag: getProcessTag
})
