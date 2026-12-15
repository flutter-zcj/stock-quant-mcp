/**
 * RawReceiveReg.js - 原料来源登记（原料接收.html 三步骤向导）数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「原料来源登记」（processing/rawReceiveReg）提供
 *          养殖批次下拉（对接真实 aqu_culture_batch）与原料批次生成（落库到模拟原料接收容器）
 *          等接口，通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getBreedBatches    - 异步取得可关联的养殖批次列表（来源：真实 aqu_culture_batch）
 * @method getRawBookingOptions - 异步取得可关联的原料预订订单下拉（proc_raw_booking，status=2）
 * @method getEnterpriseOptions - 异步取得加工企业名称下拉（来源：真实 proc_enterprise）
 * @method createRawBatch     - 生成原料批次并落库（新增原料接收记录）
 *
 * 修改记录:
 * 2026/11/05     毛健康      加工企业下拉选项带出企业 id（提交时落 enterprise_id）；
 *                          原料批次号后缀改时间戳、系统来源不再复用养殖批次号，
 *                          避免 material_batch_id 唯一约束冲突（uniqueViolation）。
 */

const MAJOR = 201       // 业务主类型（养殖）
const MINOR_BATCH = 6    // 养殖批次实体 aqu_culture_batch
const MAJOR_PROC = 301   // 业务主类型（加工）
const MINOR_RAW_BOOKING = 14 // 原料预订实体 proc_raw_booking
const MINOR_ENTERPRISE = 15  // 加工企业实体 proc_enterprise

/**
 * 养殖批次兜底数据（对齐原型 原料接收.html 的 farmBatches，供批次表为空时演示交互）
 * @type {Array<{id:String,farm:String,variety:String,qty:String,date:String}>}
 */
const FALLBACK_BATCHES = [
  { id: 'GZ-20260715-001', farm: '梁场养殖', variety: '近江牡蛎', qty: '2,000kg', date: '2026-07-15' },
  { id: 'GZ-20260720-003', farm: '陈场养殖', variety: '香港牡蛎', qty: '1,500kg', date: '2026-07-20' },
  { id: 'GZ-20260725-002', farm: '梁场养殖', variety: '近江牡蛎', qty: '3,000kg', date: '2026-07-25' },
  { id: 'GZ-20260718-005', farm: '陈场养殖', variety: '香港牡蛎', qty: '2,200kg', date: '2026-07-18' }
]

/**
 * 查询养殖批次并映射为向导可用结构
 * @returns {Promise<Array<{id:String,farm:String,variety:String,qty:String,date:String}>>}
 */
function getBreedBatches()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      const mapped = list
        .filter(function (r) { return r.batch_no })
        .map(function (r)
        {
          return {
            id: r.batch_no,
            farm: r.farm_name || '',
            variety: r.variety || '近江牡蛎',
            qty: (r.seedling_qty != null ? r.seedling_qty : '') + 'kg',
            date: r.seedling_time ? String(r.seedling_time).slice(0, 10) : ''
          }
        })
      return mapped.length ? mapped : FALLBACK_BATCHES
    })
    .catch(function () { return FALLBACK_BATCHES })
}

/**
 * 异步取得可关联的原料预订订单下拉选项（proc_raw_booking，仅 status='2'）
 * @returns {Promise<Array<{value:String,text:String}>>} 订单号下拉选项
 */
function getRawBookingOptions()
{
  return uni.cxapp.DataSvr.query(MAJOR_PROC, MINOR_RAW_BOOKING, { args: [['status', '=', '2', null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      return list
        .map(function (r) { return { value: r.booking_no, text: r.booking_no } })
        .filter(function (o) { return o.value })
    })
    .catch(function () { return [] })
}

/**
 * 异步取得「加工企业名称」下拉选项（来源：proc_enterprise，301/15）
 * 说明：proc_raw_material_ledger.enterprise_name 在 cx_fld 里配成下拉（disptype=2），
 *      但 cx_fldvalue 中没有该列字典，选项必须来自加工企业表，否则下拉为空、必填项无法通过。
 *      台账同时有 enterprise_id 列，故选项额外带 id，提交时由页面按企业名映射后一并落库。
 * @returns {Promise<Array<{value:String,text:String,id:String}>>} 企业名称下拉选项
 */
function getEnterpriseOptions()
{
  return uni.cxapp.DataSvr.query(MAJOR_PROC, MINOR_ENTERPRISE, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      return list
        .map(function (r) { return { id: r.id, name: String(r.enterprise_name || '').trim() } })
        .filter(function (e) { return !!e.name })
        .map(function (e) { return { value: e.name, text: e.name, id: e.id == null ? '' : String(e.id) } })
    })
    .catch(function (e)
    {
      console.error('读取加工企业列表失败:', e)
      return []
    })
}

/**
 * 生成原料批次号（对齐原型：前缀按来源区分 GX=系统 / SH=非系统）
 * ⚠️ 后缀取时间戳而非 1~9 的随机数：material_batch_id 有唯一约束，
 *    原随机后缀在同一天重复提交时极易撞号，报 uniqueViolation。
 * @param {Boolean} fromSystem - 是否养殖系统关联
 * @returns {String} 原料批次号，如 RM-20260807-GX-58392017
 */
function newRawBatchNo(fromSystem)
{
  const d = new Date()
  const ymd = d.getFullYear() +
    ('0' + (d.getMonth() + 1)).slice(-2) +
    ('0' + d.getDate()).slice(-2)
  const prefix = fromSystem ? 'GX' : 'SH'
  const seq = String(Date.now()).slice(-8)
  return 'RM-' + ymd + '-' + prefix + '-' + seq
}

/**
 * 取得当前登录用户名（原料台账的录入人）
 * @returns {String} 用户名，未登录返回空串
 */
function currentUserName()
{
  try {
    const u = (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
    return u.name || u.username || ''
  }
  catch (e)
  {
    return ''
  }
}

/**
 * 生成原料批次并落库（新增原料台账记录 proc_raw_material_ledger）
 * 入参键即 proc_raw_material_ledger 的真实列名（另加向导自身的 sourceType）
 * @param {Object} d - 向导完整数据（sourceType + 原料台账各列）
 * @returns {Promise<Object|null>} 生成的批次记录，失败返回 null
 */
function createRawBatch(d)
{
  const fromSystem = d.sourceType === 'system'
  const record = {
    // 原料批次号：台账业务编号（RM-*）统一自动生成，全表唯一；
    // 系统内来源的养殖批次号单独写 farm_batch_id，不能复用为 material_batch_id（会重复撞唯一约束）
    material_batch_id: d.material_batch_id || newRawBatchNo(fromSystem),
    // 关联的养殖批次号（仅系统内来源有）
    farm_batch_id: fromSystem ? (d.farm_batch_id || '') : '',
    supplier: d.supplier || '',
    variety: d.variety || '',
    product_type: d.product_type || '',
    // grade 为 NOT NULL 且不可编辑，默认「1 良好」
    grade: '1',
    quantity_kg: Number(d.quantity_kg) || 0,
    transport_method: d.transport_method || '冷藏车运输',
    storage_date: d.storage_date || new Date().toISOString().slice(0, 10),
    operator: currentUserName(),
    compliance_status: fromSystem ? '合规' : '非合规',
    booking_no: d.booking_no || '',
    enterprise_name: d.enterprise_name || '',
    remark: d.remark || ''
  }
  // 加工企业 id：企业名从 proc_enterprise 下拉选中时一并落库，未匹配到企业时不提交该列
  if (d.enterprise_id !== undefined && d.enterprise_id !== null && String(d.enterprise_id) !== '')
  {
    record.enterprise_id = d.enterprise_id
  }
  if (!uni.$g.api || typeof uni.$g.api.addRawReceive !== 'function')
  {
    return Promise.reject(new Error('addRawReceive 未注册'))
  }
  return uni.$g.api.addRawReceive(record).then(function (saved)
  {
    return Object.assign(record, saved || {})
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getBreedBatches: getBreedBatches,
  getRawBookingOptions: getRawBookingOptions,
  getEnterpriseOptions: getEnterpriseOptions,
  createRawBatch: createRawBatch
})