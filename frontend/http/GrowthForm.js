/**
 * GrowthForm.js - 生产数据采集表单数据接口（对接真实实体表）
 * 功能说明：为大蚝产业基础信息平台移动端「生产数据采集」页（culture/growthCollect）提供
 *           批次级联下拉（海域 › 养殖场 › 批次）、养殖设施下拉（按所选批次过滤）、
 *           用药记录查询（按所选批次）与生长数据提交等接口，
 *           全部通过 uni.cxapp.DataSvr 读写底层真实实体表：
 *             - aqu_sea_area          (major=201, minor=1)  海域
 *             - aqu_farm              (major=201, minor=2)  养殖场
 *             - aqu_facility_structure (major=201, minor=4)  养殖设施（浮排/浮筏）
 *             - aqu_culture_batch      (major=201, minor=6)  养殖批次
 *             - aqu_growth_data        (major=201, minor=9)  生长数据
 *             - aqu_medication_record  (major=201, minor=10) 用药记录
 *          通过 registerApi 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getBatchCascade      - 异步取得关联批次三级级联选项（海域 › 养殖场 › 批次）
 * @method getFacilityOptions   - 异步取得养殖设施下拉选项（按所选批次过滤）
 * @method queryMedications     - 按「所选批次」+ 关键字查询用药记录
 * @method submitGrowthForm     - 提交生长数据（真实库插入 aqu_growth_data）
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接真实实体）
 * 26-10-12     毛健康      阶段文本改由 zhpub 字典 current_stage 解析；操作人去 '李大海' 硬编码，改取登录态
 * 26-10-13     毛健康      批次下拉由「平铺批次号」改为三级级联（海域 › 养殖场 › 批次，getBatchCascade）；
 *                       用药记录只查所选批次（batch_id 外键，历史行 batch_id 为空时用批次号兜底），
 *                       修正列名映射（pond_area / disease_type / withdrawal_period，原写 pond/disease/withdraw 取不到值）；
 *                       日期列改用 DateText.toDateText 统一格式化；注册改走 registerApi（防同名覆盖）；
 *                       批次级联的「批次」列补 short（批次号）与 varietyText（品种（阶段））
 * 26-10-13     毛健康      养殖设施下拉改为按所选批次过滤（getFacilityOptions(batchId, farmId)：
 *                       优先 current_batch_id = 批次，无则退回该批次所属养殖场的设施）。
 *                       原实现无参、返回全库 622 条设施。批次节点补 farm_id 供过滤使用。
 * 26-11-01     毛健康      禅道 #78349「生产数据采集提交失败」：toCols 不再用 `Number(x) || 0` 兜底，
 *                       留空的列整列不提交。aqu_growth_data 的 sample_count / avg_shell_length /
 *                       avg_weight / meat_weight 都带 CHECK (xxx > 0)，没填写成 0 会直接
 *                       checkViolation；日期列留空也会被服务端当日期解析而报错。
 */

import { toDateText } from '../utils/DateText.js'
import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR = 201           // 业务主类型（养殖）
const MINOR_SEA = 1         // 海域实体 aqu_sea_area
const MINOR_FARM = 2        // 养殖场实体 aqu_farm
const MINOR_FACILITY = 4    // 养殖设施实体 aqu_facility_structure
const MINOR_BATCH = 6       // 养殖批次实体 aqu_culture_batch
const MINOR_GROWTH = 9      // 生长数据实体 aqu_growth_data
const MINOR_MEDICATION = 10 // 用药记录实体 aqu_medication_record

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
 * 通用查询实体记录
 * @param {Number} minor - 实体子类型
 * @returns {Promise<Array>} 记录数组
 */
function queryEnt(minor, args)
{
  const cond = args || [['id', '>', 0, null]]
  return uni.cxapp.DataSvr.query(MAJOR, minor, { args: cond })
    .then(function (ret) { return Array.isArray(ret) ? ret : (ret.data || []) })
}

/**
 * 批量加载批次 + 设施原始行（供页面同时构建下拉与选项回填）
 * @returns {Promise<{batches:Array, facilities:Array}>} 原始行集合
 */
function loadOptions()
{
  return Promise.all([queryEnt(MINOR_BATCH), queryEnt(MINOR_FACILITY)])
    .then(function (res)
    {
      return { batches: res[0], facilities: res[1] }
    })
}

/**
 * 批次选项文本（对齐原型：批次号 · 品种（阶段），如 QZ-AQ-2026-0001 · 近江牡蛎（成蚝期））
 * @param {Object} r - 批次行
 * @returns {String} 展示文本
 */
function batchText(r)
{
  const stage = stageText(r.current_stage)
  return (r.batch_no || '') + ' · ' + (r.variety || '蚝苗') + '（' + stage + '）'
}

/**
 * 构建「海域 › 养殖场 › 批次」三级级联树
 * - 海域归属以养殖场的 sea_area_id 为准（批次上的 sea_area_name 是冗余列，可能为空/过期），
 *   养殖场缺失时回退批次自身的冗余列；
 * - 只保留能选到批次的层级（空海域/空养殖场不下发，避免出现选不到批次的死路）；
 * - 顺序稳定：逐条遍历批次（按 id 升序）按需建节点。
 * @param {Array} seaRows   - 海域行
 * @param {Array} farmRows  - 养殖场行
 * @param {Array} batchRows - 批次行
 * @returns {Array} 海域节点数组
 */
function buildCascade(seaRows, farmRows, batchRows)
{
  const seaById = {}
  const farmById = {}
  seaRows.forEach(function (r) { seaById[r.id] = r })
  farmRows.forEach(function (r) { farmById[r.id] = r })

  const seas = []
  const seaIndex = {}
  const farmIndex = {}

  batchRows
    .slice()
    .sort(function (a, b) { return Number(a.id) - Number(b.id) })
    .forEach(function (b)
    {
      const farm = farmById[b.farm_id]
      const seaRow = farm ? seaById[farm.sea_area_id] : null
      const seaName = (seaRow && seaRow.area_name) || (farm && farm.sea_area_name) || b.sea_area_name || '未知海域'
      const farmName = (farm && farm.farm_name) || b.farm_name || '未关联养殖场'

      const seaKey = 'sea:' + seaName
      let sea = seaIndex[seaKey]
      if (!sea)
      {
        sea = { key: seaKey, text: seaName, farms: [] }
        seaIndex[seaKey] = sea
        seas.push(sea)
      }
      const farmKey = seaKey + '|farm:' + farmName
      let farmNode = farmIndex[farmKey]
      if (!farmNode)
      {
        farmNode = { key: farmKey, text: farmName, batches: [] }
        farmIndex[farmKey] = farmNode
        sea.farms.push(farmNode)
      }
      farmNode.batches.push({
        id: b.id,
        batch_no: b.batch_no || '',
        // text：完整展示文本（选中后在批次行展示）
        text: batchText(b),
        // short：批次号（唯一标识），选择面板里独占一行展示，长串也不会被截断
        short: b.batch_no || ('#' + b.id),
        // varietyText：「品种（阶段）」，选择面板里作为批次行的副标题
        varietyText: (b.variety || '蚝苗') + '（' + stageText(b.current_stage) + '）',
        // farm_id：所选批次所属养殖场（养殖设施下拉据此过滤）
        farm_id: (farm && farm.id != null) ? farm.id : (b.farm_id != null ? b.farm_id : null),
        farm_name: farmName,
        sea_area_name: seaName
      })
    })
  return seas
}

/**
 * 异步取得「关联批次」三级级联选项（海域 › 养殖场 › 批次）
 * 海域取 aqu_sea_area（201/1）、养殖场取 aqu_farm（201/2）、批次取 aqu_culture_batch（201/6）
 * @returns {Promise<{seas:Array}>} { seas: [{ key, text, farms: [{ key, text, batches: [{id, batch_no, text, short}] }] }] }
 *          batches[].text 为完整展示文本；batches[].short 为级联「批次」列用的短标签（批次号）
 */
function getBatchCascade()
{
  return Promise.all([queryEnt(MINOR_SEA), queryEnt(MINOR_FARM), queryEnt(MINOR_BATCH)])
    .then(function (res)
    {
      return { seas: buildCascade(res[0], res[1], res[2]) }
    })
    .catch(function (e)
    {
      console.error('加载批次级联选项失败:', e)
      return { seas: [] }
    })
}

/**
 * 数值化（空值/非数字 → null）
 * @param {*} v - 待转换值
 * @returns {Number|null} 数值或 null
 */
function toNum(v)
{
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return isNaN(n) ? null : n
}

/**
 * 设施行 → 下拉选项（value/text 均为设施编号，页面按编号回填与提交）
 * @param {Array} list - aqu_facility_structure 行集合
 * @returns {Array<{value:String,text:String,id:Number}>} 设施选项
 */
function toFacilityOptions(list)
{
  return (list || []).map(function (r)
  {
    const no = r.facility_no || ('FP-' + r.id)
    return { value: no, text: no, id: r.id, farm_id: r.farm_id }
  })
}

/**
 * 异步取得养殖设施下拉选项（按「所选批次」过滤）
 * - 优先取「本批次在用设施」：aqu_facility_structure.current_batch_id = 所选批次 id；
 * - 该批次尚未绑定设施（历史数据多为空）时，退回其所属养殖场 farm_id 下的全部设施；
 * - 既无批次也无养殖场范围时返回空数组（不再下发全库设施，避免下拉里出现一堆无关设施）。
 * @param {Number|String} batchId - 所选批次 id（aqu_culture_batch.id）
 * @param {Number|String} farmId  - 所选批次所属养殖场 id（兜底范围）
 * @returns {Promise<Array<{value:String,text:String}>>} 设施选项
 */
function getFacilityOptions(batchId, farmId)
{
  const bid = toNum(batchId)
  const fid = toNum(farmId)
  if (bid !== null)
  {
    return queryEnt(MINOR_FACILITY, [['current_batch_id', '=', bid, 'and']]).then(function (list)
    {
      if (list && list.length) return toFacilityOptions(list)
      return fid !== null
        ? queryEnt(MINOR_FACILITY, [['farm_id', '=', fid, 'and']]).then(toFacilityOptions)
        : []
    })
  }
  if (fid !== null)
  {
    return queryEnt(MINOR_FACILITY, [['farm_id', '=', fid, 'and']]).then(toFacilityOptions)
  }
  return Promise.resolve([])
}

/**
 * 用药记录行 → 页面展示对象（键名与页面模板一致）
 * @param {Object} r - aqu_medication_record 行
 * @returns {Object} 展示对象
 */
function toMedRow(r)
{
  return {
    id: String(r.id),
    drug: r.drug_name || '',
    time: toDateText(r.medication_time),
    pond: r.pond_area || r.facility_name || '',
    dose: r.dose || '',
    disease: r.disease_type || '',
    prescriber: r.prescriber || r.operator || '',
    withdraw: Number(r.withdrawal_period) || 0
  }
}

/**
 * 查询「所选批次」的用药记录（来源：aqu_medication_record）
 * 只查当前批次：以 batch_id（外键）为准；历史数据 batch_id 为空时用批次号兜底匹配，
 * 避免把全库用药记录都展示出来。可在结果上再按关键字（药品名称 / 区域）过滤，并按用药时间倒序。
 * @param {Number|String} batchId - 所选批次 id（aqu_culture_batch.id）
 * @param {String} batchNo        - 所选批次号（batch_id 为空的历史记录兜底用），可为空
 * @param {String} keyword        - 搜索关键字（药品名称/区域），可为空
 * @returns {Promise<Array>} 用药记录数组（未选批次时返回空数组）
 */
function queryMedications(batchId, batchNo, keyword)
{
  const idNum = batchId === null || batchId === undefined || batchId === '' ? null : Number(batchId)
  const no = (batchNo || '').trim()
  const kw = (keyword || '').trim().toLowerCase()

  // 未选批次 → 不展示任何用药记录
  if (idNum === null && !no)
  {
    return Promise.resolve([])
  }

  const jobs = []
  if (idNum !== null && !isNaN(idNum))
  {
    jobs.push(queryEnt(MINOR_MEDICATION, [['batch_id', '=', idNum, 'and']]))
  }
  // 兜底：batch_id 为空但批次号匹配的历史记录
  if (no)
  {
    jobs.push(queryEnt(MINOR_MEDICATION, [['batch_no_disp', '=', no, 'and']]))
  }

  return Promise.all(jobs.length ? jobs : [Promise.resolve([])]).then(function (groups)
  {
    const seen = {}
    const rows = []
    groups.forEach(function (list)
    {
      (list || []).forEach(function (r)
      {
        const key = String(r.id)
        if (seen[key])
        {
          return
        }
        seen[key] = 1
        rows.push(r)
      })
    })
    return rows
      .filter(function (r)
      {
        if (!kw)
        {
          return true
        }
        return (r.drug_name || '').toLowerCase().indexOf(kw) > -1
          || (r.pond_area || '').toLowerCase().indexOf(kw) > -1
          || (r.facility_name || '').toLowerCase().indexOf(kw) > -1
      })
      .map(toMedRow)
      .sort(function (a, b) { return a.time < b.time ? 1 : -1 })
  })
}

/**
 * 数值列取值：留空返回 null（表示该列不提交），不做 `|| 0` 兜底
 * @param {*} value - 输入值
 * @returns {Number|null} 数值；未填或非数字返回 null
 */
function numOrNull(value)
{
  const raw = value === null || value === undefined ? '' : String(value).trim()
  if (!raw) return null
  const n = Number(raw)
  return isNaN(n) ? null : n
}

/**
 * 日期列取值：只接受 YYYY-MM-DD（可带时间），其余返回 null
 * @param {*} value - 输入值
 * @returns {String|null} 日期串；无效返回 null
 */
function dateOrNull(value)
{
  const text = value === null || value === undefined ? '' : String(value).trim().replace('T', ' ')
  if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return null
  return text.slice(0, 10)
}

/**
 * 将生长采集表单对象映射为 aqu_growth_data 列（保存用）
 * @param {Object} d        - 表单对象
 * @param {Object} batchRow - 选中批次行（可为空）
 * @param {Object} facRow   - 选中设施行（可为空）
 * @param {String} operator - 操作人（留痕）
 * @param {Number} rate     - 自动计算的出肉率（%）
 * @returns {Object} 列属性对象
 */
function toCols(d, batchRow, facRow, operator, rate)
{
  const cols = {}

  /**
   * 写入一列：空值整列不写
   * 原实现用 `Number(x) || 0` 兜底，没填的指标会被写成 0 —— aqu_growth_data 的
   * sample_count / avg_shell_length / avg_weight / meat_weight 都带 CHECK (xxx > 0)，
   * 一旦某列留空就会写 0 并撞约束，提交直接失败（禅道 #78349「点击提交后显示提交失败」）。
   * 日期列留空同理：空串会被服务端当日期解析而报错。
   * @param {String} key   - 列名
   * @param {*} value      - 值，null / undefined / 空串表示不提交
   */
  function put(key, value)
  {
    if (value === null || value === undefined) return
    if (typeof value === 'string' && value.trim() === '') return
    cols[key] = value
  }

  put('batch_no_disp', d.batch)
  put('collect_time', dateOrNull(d.date))
  put('weather', d.weather)
  put('water_temp', numOrNull(d.temp))
  put('dissolved_oxygen', numOrNull(d.do))
  put('ph_value', numOrNull(d.ph))
  put('ammonia', numOrNull(d.nh))
  put('sample_count', numOrNull(d.sample))
  put('avg_shell_length', numOrNull(d.avgLength))
  put('avg_weight', numOrNull(d.avgWeight))
  put('meat_weight', numOrNull(d.meatWeight))
  put('ploidy', d.ploidy === 'triploid' ? '三倍体' : '二倍体')
  put('meat_rate', numOrNull(rate))
  put('collector', operator || currentUserName())
  if (batchRow && batchRow.id != null)
  {
    cols.batch_id = batchRow.id
  }
  else if (d.batchId !== null && d.batchId !== undefined && d.batchId !== '' && !isNaN(Number(d.batchId)))
  {
    // 级联选择时页面已带出批次 id，直接用，避免再按批次号反查
    cols.batch_id = Number(d.batchId)
  }
  if (facRow)
  {
    // facility_id 是 text 列，统一按字符串提交（门户端历史数据存的是 id 逗号串）
    const fid = facRow.id != null ? facRow.id : (facRow.facility_no || d.facility)
    cols.facility_id = fid === null || fid === undefined ? '' : String(fid)
    cols.facility_name = facRow.facility_no || d.facility || ''
  }
  return cols
}

/**
 * 提交生长数据（真实库插入 aqu_growth_data）
 * 说明：批次/设施行只用来补 batch_id 与 facility_id，**选项查询失败不能连累提交**
 *      （原实现 loadOptions 无 catch，任一选项查询报错就整笔提交失败，页面只提示「提交失败」）。
 *      失败时抛出带服务端消息的 Error，由页面提示具体原因，便于定位。
 * @param {Object} d        - 生长采集表单对象（batch 批次展示文本 / batchId 批次 id / facility 设施号）
 * @param {String} operator - 操作人（留痕）
 * @param {Number} rate     - 出肉率（%）
 * @returns {Promise<Object>} 新增后的记录
 */
function submitGrowthForm(d, operator, rate)
{
  const batchKey = (d.batch || '').split(' · ')[0]
  const facNo = d.facility || ''
  return loadOptions()
    .catch(function (e)
    {
      console.error('生长数据提交前读取批次/设施失败，按空选项继续:', e)
      return { batches: [], facilities: [] }
    })
    .then(function (opt)
    {
      const batchRow = opt.batches.find(function (b)
      {
        return (d.batchId !== null && d.batchId !== undefined && d.batchId !== '' && Number(b.id) === Number(d.batchId))
          || b.batch_no === batchKey
      })
      const facRow = opt.facilities.find(function (f)
      {
        return (f.facility_no === facNo) || (f.facility_no && facNo.indexOf(f.facility_no) > -1)
      })
      return uni.cxapp.DataSvr.add(MAJOR, MINOR_GROWTH, toCols(d, batchRow, facRow, operator, rate))
    })
    .then(function (ret)
    {
      return Object.assign({}, d, { id: ret && ret.id })
    })
    .catch(function (e)
    {
      console.error('提交生长数据失败:', e)
      throw new Error((e && (e.msg || e.message)) || '接口无返回')
    })
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖），供页面统一调用 */
registerApi('GrowthForm', {
  getBatchCascade: getBatchCascade,
  getFacilityOptions: getFacilityOptions,
  queryMedications: queryMedications,
  submitGrowthForm: submitGrowthForm
})