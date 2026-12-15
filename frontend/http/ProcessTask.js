/**
 * ProcessTask.js - 加工批次列表真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「选择加工批次」页与相关入口提供加工批次记录。
 *           数据来源：proc_processing_record（_major=301 / _minor=2 加工批次主表），
 *           一行即一个加工批次（batch_id 形如 PR-20260821-4916），记录原料批次、养殖场、
 *           品种、产品类型、最新完成环节与加工状态。
 *           **按环节过滤**：传入环节名（link）时，返回「本环节」的批次 —— 即本环节记录表
 *           （proc_step_*）里已列入该批次、且前置环节已完成流转的批次；
 *           首环节（清洗）无前置，清单即本环节表内的批次。环节与前置映射见
 *           utils/ProcessStep.js（口径与门户端 StageEntry.vue 一致）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getProcessTaskList     - 异步取得加工批次记录列表（可传环节名按本环节清单过滤）
 * @method getProcBatchFields     - 异步取得加工批次基本信息表单字段（来自 cx_fld 配置）
 * @method getProcBatchById       - 按主键 ID 异步查询加工批次记录（表单回填）
 * @method updateProcBatch        - 按主键 ID 异步更新加工批次记录
 * @method addProcBatch           - 新增加工批次（加工入库）
 * @method procBatchExists        - 加工批次号查重（新增/修改批次号前调用，避免唯一约束报错）
 * @method filterProcessTask      - 按产品类型/关键字过滤加工批次记录
 * @method removeProcessTask      - 异步删除指定加工批次记录
 * @method getProcessTaskStatusTag   - 取得加工状态对应的 ds-tag 配色类
 * @method getProcessStepStatusTag   - 取得本环节完成状态（待录入/已完成）对应的 ds-tag 配色类
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 proc_processing_record（301/2）
 * 26-10-13     毛健康      getProcessTaskList 支持传入环节名，按「上一环节已完成」过滤批次
 * 26-10-13     毛健康      过滤口径改为「可录入本环节」：本环节未完成 + 前置已完成
 *                       （首环节清洗同样过滤：已完成清洗的批次不再展示）
 * 26-10-13     毛健康      过滤口径改为「本环节表有记录 + 前置已完成」（清单以本环节记录表为准，
 *                       与真实库核对：清洗3/开壳3/消毒3/净化3/速冻1/杀菌1/包装2）；
 *                       新增加工批次基本信息表单能力（字段取 cx_fld、按 ID 查询与更新），
 *                       供「总览 → 批次基本信息」页使用
 * 26-10-30     Marvin      新增加工入库 addProcBatch，写入 proc_processing_record
 * 26-11-05     毛健康      新增 procBatchExists，加工入库/批次信息修改前先查重 batch_id，
 *                          避免重复批次号触发数据库唯一约束（uniqueViolation）
 */

import { filterStepBatches, queryStepBatchStatus, getStepTabname } from '../utils/ProcessStep.js'
import { toDateText } from '../utils/DateText.js'
import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR = 301           // 业务主类型（加工）
const MINOR_RECORD = 2      // 加工批次主表 proc_processing_record

/** 加工批次主表表名（字段配置、字典都以该表名为主键） */
const TAB_RECORD = 'proc_processing_record'

/**
 * 加工批次基本信息表单：特殊处理字段（移动端展示形态/可空性覆盖，其余一律按 cx_fld 配置）
 * 说明：必填默认按 cx_fld 的 nullable=0 判定；但该表里 latest_step / compliance_status 两列
 *       在库中为可空（is_nullable=YES）且存在空值批次，若沿用库配置的「必填」会导致这些批次
 *       无法保存，故按真实列的可空性置为非必填。
 */
const FIELD_OVERRIDE = {
  // 原料批次号：库配置为「多选（逗号分隔）」且不可编辑，移动端无字典选项 → 只读文本展示
  material_batch_id: { disptype: 1, editable: 0 },
  // 养殖场名称：库配置为「多选（逗号分隔）」，门户端 component_type 即普通输入框（el_input）
  // 且移动端无该字典选项 → 可编辑文本，保留「、」分隔的多场原值
  farm_name: { disptype: 1, editable: 1 },
  // 最新完成环节：库列可空，多数批次为空 → 非必填
  latest_step: { nullable: 1 },
  // 原料合规性：库列可空，部分批次为空 → 非必填
  compliance_status: { nullable: 1 }
}

/**
 * 加工状态（status）对应的 ds-tag 配色
 */
const STATUS_TAGS = {
  '加工中': 'blue',
  '已完成': 'green',
  '异常': 'red'
}

/**
 * 本环节完成状态（proc_step_*.completion_status）对应的 ds-tag 配色
 */
const STEP_STATUS_TAGS = {
  '已完成': 'green',
  '待录入': 'org'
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
 * 加工批次行 → 页面可用结构
 * @param {Object} r - proc_processing_record 行
 * @param {String} [stepStatus] - 本环节的完成状态（待录入/已完成，仅按环节查询时提供）
 * @returns {Object} 加工批次记录
 */
function mapRow(r, stepStatus)
{
  return {
    id: r.id,
    no: r.batch_id || '',
    batch: r.batch_id || '',
    product: r.product_type || '',
    ylbatch: r.material_batch_id || '',
    farm: r.farm_name || '',
    variety: r.variety || '',
    latestStep: r.latest_step || '',
    latestOpTime: toDateText(r.latest_op_time),
    anomaly: r.anomaly_alert || '',
    compliance: r.compliance_status || '',
    status: r.status || '',
    stepStatus: stepStatus || '',
    remark: r.remark || ''
  }
}

/**
 * 拉取全部加工批次记录（原始行）
 * @returns {Promise<Array>} proc_processing_record 数据行
 */
function loadRows()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, {
    args: [['id', '>', 0, 'and']],
    orderby: 'id DESC'
  })
    .then(toList)
    .catch(function (e)
    {
      console.error('查询加工批次失败:', e)
      return []
    })
}

/**
 * 拉取全部加工批次记录（已映射为页面结构）
 * @returns {Promise<Array>} 加工批次记录列表
 */
function loadAll()
{
  return loadRows().then(function (rows) { return rows.map(mapRow) })
}

/**
 * 异步取得加工批次记录列表
 * @param {String} link - 当前加工环节名（清洗/开壳/消毒/净化/速冻/杀菌/包装）；
 *                        传入时只返回本环节的批次（本环节记录表内已列入 + 前置环节已完成），
 *                        不传则返回全部（「总览」页用）
 * @returns {Promise<Array>} 加工批次记录列表（按环节查询时含 stepStatus 本环节完成状态）
 */
function getProcessTaskList(link)
{
  return loadRows().then(function (rows)
  {
    if (!link || !getStepTabname(link))
    {
      return rows.map(function (r) { return mapRow(r) })
    }
    return queryStepBatchStatus(link).then(function (statusMap)
    {
      // 状态表顺带传给 filterStepBatches，避免重复查询本环节表
      return filterStepBatches(rows, link, statusMap).then(function (list)
      {
        return list.map(function (r)
        {
          return mapRow(r, statusMap.get(String(r.batch_id || '')) || '')
        })
      })
    })
  })
}

/**
 * 按产品类型/关键字过滤加工批次记录
 * @param {Object} cond - 过滤条件（productType 产品类型，可为空表示全部；keyword 搜索关键字匹配批次号/产品/养殖场/品种，可为空）
 * @returns {Promise<Array>} 过滤后的加工批次记录列表
 */
function filterProcessTask(cond)
{
  cond = cond || {}
  const type = (cond.productType || '').trim()
  const kw = (cond.keyword || '').trim().toLowerCase()
  return loadAll().then(function (list)
  {
    return list.filter(function (it)
    {
      const hitType = !type || it.product === type
      const hitKw = !kw ||
        it.no.toLowerCase().indexOf(kw) > -1 ||
        it.product.toLowerCase().indexOf(kw) > -1 ||
        it.farm.toLowerCase().indexOf(kw) > -1 ||
        it.variety.toLowerCase().indexOf(kw) > -1
      return hitType && hitKw
    })
  })
}

/**
 * 异步删除指定加工批次记录
 * @param {Number} id - 加工批次记录ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removeProcessTask(id)
{
  return uni.cxapp.DataSvr.del(MAJOR, MINOR_RECORD, id)
    .then(function () { return true })
    .catch(function (e)
    {
      console.error('删除加工批次失败:', e)
      return false
    })
}

/**
 * 异步取得加工批次「基本信息」表单字段（来自 cx_fld 配置）
 * 仅供「总览 → 批次基本信息」属性表单使用：列名/中文名/展示类型/顺序/必填全部按库配置，
 * 只对 FIELD_OVERRIDE 里声明的少数字段覆盖移动端展示形态。
 * @returns {Promise<Array>} cx2-form 字段配置数组（disporder 升序）
 */
function getProcBatchFields()
{
  // 字段配置由登录后的 init 一次性载入，直接读 fld 管理器缓存，不再单独查 cx_fld
  return uni.cxapp.fld.queryFldListAuto({ tabname: TAB_RECORD, order: true, removeOrder0: false })
    .then(function (rows)
    {
      // disporder>0：库中配置为表单可见字段（created_at/updated_at 为 0，排除在外）
      return rows
        .filter(function (r) { return Number(r.disporder) > 0 && Number(r.disptype) !== 0 })
        .map(function (r)
        {
          const ov = FIELD_OVERRIDE[r.colname] || {}
          const nullable = ov.nullable === undefined
            ? (Number(r.nullable) === 0 ? 0 : 1)
            : ov.nullable
          return {
            colname: r.colname,
            tabname: r.tabname || TAB_RECORD,
            namec: r.namec || r.colname,
            disptype: ov.disptype === undefined ? Number(r.disptype) : ov.disptype,
            disporder: r.disporder,
            editable: ov.editable === undefined ? (r.editable ? 1 : 0) : ov.editable,
            nullable: nullable
          }
        })
    })
    .catch(function (e)
    {
      console.error('读取加工批次字段配置失败:', e)
      return []
    })
}

/**
 * 按主键 ID 异步查询单条加工批次记录（表单回填）
 * @param {Number|String} id - 加工批次记录 ID
 * @returns {Promise<Object|null>} 加工批次原始行，未找到返回 null
 */
function getProcBatchById(id)
{
  if (id === undefined || id === null || id === '')
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, {
    args: [['id', '=', id, 'and']]
  })
    .then(toList)
    .then(function (rows) { return rows.length ? Object.assign({}, rows[0]) : null })
    .catch(function (e)
    {
      console.error('查询加工批次失败:', id, e)
      return null
    })
}

/**
 * 按主键 ID 异步更新加工批次记录
 * @param {Number|String} id - 加工批次记录 ID
 * @param {Object} data - 待更新字段（列名 → 值）
 * @returns {Promise<Object>} 更新结果
 */
function updateProcBatch(id, data)
{
  if (id === undefined || id === null || id === '')
  {
    return Promise.reject(new Error('缺少加工批次ID'))
  }
  const att = Object.assign({ id: id }, data || {})
  const cols = Object.keys(data || {}).join(',')
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_RECORD, att, cols, 1)
}

/**
 * 判断加工批次号是否已被其它记录占用（加工批次号具有唯一约束）
 * 用途：加工入库新增、批次基本信息修改批次号时先查重，避免直接抛出 uniqueViolation
 * @param {String} batchId - 加工批次号（PR-*）
 * @param {Number|String} [excludeId] - 需要排除的记录 ID（编辑时排除自身）
 * @returns {Promise<Boolean>} 是否已被占用
 */
function procBatchExists(batchId, excludeId)
{
  const no = String(batchId || '').trim()
  if (!no)
  {
    return Promise.resolve(false)
  }
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, {
    cols: 'id,batch_id',
    args: [['batch_id', '=', no, 'and']]
  })
    .then(toList)
    .then(function (rows)
    {
      const hasExclude = excludeId !== undefined && excludeId !== null && excludeId !== ''
      return rows.some(function (r)
      {
        return !hasExclude || String(r.id) !== String(excludeId)
      })
    })
    // 查询失败不阻塞保存，最终仍由数据库唯一约束兜底
    .catch(function () { return false })
}

/**
 * 新增加工批次（加工入库）
 * @param {Object} data - 待写入字段（列名 → 值）
 * @returns {Promise<Object>} 新增结果
 */
function addProcBatch(data)
{
  return uni.cxapp.DataSvr.add(MAJOR, MINOR_RECORD, data || {}, 1)
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖）
   注：方法名统一加 Process/Proc 前缀，避免与其它模块的同名方法互相覆盖。 */
registerApi('ProcessTask', {
  getProcessTaskList: getProcessTaskList,
  getProcBatchFields: getProcBatchFields,
  getProcBatchById: getProcBatchById,
  updateProcBatch: updateProcBatch,
  addProcBatch: addProcBatch,
  procBatchExists: procBatchExists,
  filterProcessTask: filterProcessTask,
  removeProcessTask: removeProcessTask,
  getProcessTaskStatusTag: function (status) { return STATUS_TAGS[status] || 'gray' },
  getProcessStepStatusTag: function (status) { return STEP_STATUS_TAGS[status] || 'gray' }
})
