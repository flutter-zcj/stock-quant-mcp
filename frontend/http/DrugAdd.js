/**
 * DrugAdd.js - 新增用药记录（录入表单）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「新增用药记录」页提供批次下拉选项与新增用药记录能力，
 *           数据源为底层真实实体：
 *             - aqu_culture_batch      (major=201, minor=6)  养殖批次（批次下拉）
 *             - aqu_medication_record  (major=201, minor=10) 用药记录（新增）
 *           批次阶段文本复用 zhpub 字典（uni.cxapp.fldvalue.queryFldValueDispc），
 *           操作人取自登录态（uni.cxapp.UserMethod.getUser），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 *
 *           ⚠️ 本文件是「新增用药记录」的唯一提供方：addDrug 只在此处定义
 *           （DrugEdit.js 不再重复定义，避免 uni.$g.api 同名互相覆盖）。
 *           drugEdit.vue 需要新增时额外 import 本文件即可。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getDrugBatchOptions - 异步取得批次下拉选项（批次号 · 品种（阶段））
 * @method addDrug             - 异步新增一条用药记录（写入 aqu_medication_record）
 *
 * 字段配置说明：表单有哪些字段、字段怎么渲染/校验，一律由页面按 cx_fld（99/5）决定
 *   （见 utils/DbFields.js）；本文件只负责按「键即库列名」的口径读写 aqu_medication_record。
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体：批次/药品下拉取库、新增写入 aqu_medication_record(201/10)
 * 26-10-13     毛健康      改为按数据库真实列名读写；getBatchOptions 改名 getDrugBatchOptions
 *                       （加业务前缀，避免与其他模块的同名方法在 uni.$g.api 上互相覆盖）；
 *                       成为 addDrug 的唯一提供方（DrugEdit.js 不再重复注册）
 * 26-10-14     毛健康      字段配置改由页面按 cx_fld 决定：toCols 改为浅拷贝（页面侧已产出「键即库列名」
 *                       的对象），只额外补 operator（兜底登录态）与 batch_id（按批次号反查）；
 *                       删掉已无引用的 getDrugOptions / getDiseaseOptions（药品名称库配为文本、
 *                       病害类型由 cx2-fld 按真实表名取字典）
 */

const MAJOR = 201            // 业务主类型（养殖）
const MINOR_BATCH = 6        // 养殖批次实体 aqu_culture_batch
const MINOR_MEDICATION = 10  // 用药记录实体 aqu_medication_record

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
 * 当前登录用户名（留痕）
 * @returns {String} 用户名
 */
function currentUserName()
{
  const u = (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
  return u.name || u.namec || u.username || ''
}

/**
 * 批次阶段文本（复用 zhpub 字典 current_stage）
 * @param {*} v - current_stage 值
 * @returns {String} 阶段文本
 */
function stageText(v)
{
  return uni.cxapp.fldvalue.queryFldValueDispc('aqu_culture_batch', 'current_stage', v) || ''
}

/**
 * 查询养殖批次（aqu_culture_batch）
 * @returns {Promise<Array>} 批次行数组
 */
function queryBatches()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['id', '>', 0, null]] })
    .then(toList)
}

/**
 * 异步取得批次下拉选项（批次号 · 品种（阶段））
 * @returns {Promise<Array<{value:String,text:String}>>} 批次选项
 */
function getDrugBatchOptions()
{
  return queryBatches().then(function (list)
  {
    return list.map(function (r)
    {
      const stage = stageText(r.current_stage)
      const suffix = (r.variety || '') + (stage ? '（' + stage + '）' : '')
      const text = suffix ? (r.batch_no || '') + ' · ' + suffix : (r.batch_no || '')
      return { value: r.batch_no || '', text: text }
    }).filter(function (o) { return o.value !== '' })
  })
}

/**
 * 表单对象 → aqu_medication_record 列
 * 页面侧已按字段配置（cx_fld）产出「键即库列名」的对象，这里只做浅拷贝 + 补两类非表单列：
 *   - operator（录入人）：库里有默认值 {_userId}，表单未填时兜底取登录态；
 *   - batch_id：关联批次由「关联批次号」反查批次行得到（列名即库列名）。
 * @param {Object} d - 表单数据（键为 aqu_medication_record 真实列名）
 * @param {Object} batchRow - 选中批次行（可为空）
 * @returns {Object} 列属性对象
 */
function toCols(d, batchRow)
{
  const cols = Object.assign({}, d || {})
  if (!cols.operator)
  {
    cols.operator = currentUserName()
  }
  if (batchRow && batchRow.id != null)
  {
    cols.batch_id = batchRow.id
  }
  return cols
}

/**
 * 异步新增一条用药记录（写入 aqu_medication_record）
 * @param {Object} data - 用药记录数据（键为库列名）
 * @returns {Promise<Object|null>} 新增后的记录（含 id），失败返回 null
 */
function addDrug(data)
{
  const d = data || {}
  return queryBatches().then(function (list)
  {
    const batchRow = list.find(function (r) { return String(r.batch_no) === String(d.batch_no_disp) })
    return uni.cxapp.DataSvr.add(MAJOR, MINOR_MEDICATION, toCols(d, batchRow))
      .then(function (ret) { return Object.assign({}, d, { id: ret && ret.id }) })
      .catch(function (e) { console.error('提交用药记录失败:', e); return null })
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getDrugBatchOptions: getDrugBatchOptions,
  addDrug: addDrug
})
