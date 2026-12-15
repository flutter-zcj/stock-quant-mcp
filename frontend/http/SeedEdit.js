/**
 * SeedEdit.js - 种苗投放编辑（新增/修改共用）数据接口（对接 aqu_culture_batch 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「种苗投放编辑」页提供品种/养殖阶段下拉选项、
 *           按批次号查询投放记录、新增与更新投放记录等数据，数据源为底层 aqu_culture_batch
 *           实体（major=201, minor=6）；下拉选项来自 cx_fldvalue 字典（复用 zhpub fldvalue 管理器），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getStageOptions - 异步取得养殖阶段下拉选项（cx_fldvalue 字典 current_stage）
 * @method getSeedFacilityOptions - 异步取得「当前养殖场」的养殖设施下拉选项（可补充指定设施名）
 * @method getSeedById - 按批次号异步查询单条投放记录（编辑回填，返回库中原始行）
 * @method addSeed - 异步新增种苗投放记录（并联动占用关联养殖设施）
 * @method updateSeed - 按批次号异步更新种苗投放记录（并联动设施占用关系）
 * @method releaseSeedFacility - 删除投放后释放其占用的养殖设施（供列表页删除流程调用）
 *
 * 字段配置说明：编辑表单有哪些字段、字段怎么格式化，一律由页面按 cx_fld（99/5）决定
 *   （见 utils/DbFields.js）；本文件只负责按「键即库列名」的口径读写 aqu_culture_batch。
 *
 * 设施联动说明（aqu_facility_structure，major=201 / minor=4）：
 *   投放记录通过 facility_name（cx_fld 中文名「养殖设施」）指定设施，**该字段是多选**
 *   （库中 cx_fld.params 为 {"com":"FacilityMultiInput","idFld":"facility_id","plug":"SelTableMulti"}），
 *   因此 facility_name / facility_id 在库里都是**逗号分隔的多个值**。
 *   保存时按逗号拆分，逐个用「设施编号 facility_no」或「设施名称 facility_name」在当前养殖场内解析，命中后：
 *     - 批次侧：回写 facility_id（命中设施 id 逗号拼接）与 facility_name（设施规范名逗号拼接）
 *     - 设施侧：use_status 置为 1（使用中）、current_batch_id 置为本批次 id、variety 同步品种
 *   编辑时未再选中的原设施会被释放（use_status 回到 0 空闲、清空 current_batch_id）。
 *   未匹配到任何设施时不做联动，返回结果里 facilityLinked 为 false，由页面提示。
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_culture_batch）
 * 26-10-12     毛健康      品种/阶段下拉改为 cx_fldvalue 字典驱动（复用 zhpub fldvalue 管理器），去掉硬编码选项与文本↔编码转换
 * 26-10-13     毛健康      投放保存联动养殖设施：占用（使用中 + 关联批次）；编辑换设施时释放原设施
 * 26-10-13     毛健康      toForm 的字段名 'stage' 对齐库列 'current_stage'（配合下拉改由底层按 tabname 自动取字典）
 * 26-10-13     毛健康      读写一律使用 aqu_culture_batch 真实列名（batch_no/variety/current_stage/
 *                       seedling_time/seedling_qty/total_strings/seedling_source/quarantine_no/
 *                       facility_name），去掉 batch/date/qty/strings/rafts 等别名映射；
 *                       顺带修正 toCols 原先误读 d.stage 导致 current_stage 恒为 0 的问题
 * 26-10-14     毛健康      养殖设施改为多选语义：facility_name/facility_id 支持逗号分隔多值，
 *                       resolveFacility→resolveFacilities、syncFacilityLink 支持多设施占用/释放；
 *                       getSeedFacilityOptions 支持 ensureNames，把记录里已存但不在当前养殖场的设施补进选项；
 *                       queryBatches 与列表页统一按投苗时间倒序
 * 26-10-14     毛健康      字段配置改由页面按 cx_fld 决定：getSeedById 直接返回库中原始行（删掉写死 9 列的
 *                       toForm），toCols 改为浅拷贝（页面侧已按字段配置产出「键即库列名」的对象）；
 *                       删掉已无引用的 getVarietyOptions（品种下拉改由 cx2-fld 按真实表名取字典）
 */

const MAJOR = 201        // 业务主类型（养殖）
const MINOR_BATCH = 6    // 养殖批次实体 aqu_culture_batch
const MINOR_FACILITY = 4 // 养殖设施实体 aqu_facility_structure

const TABNAME = 'aqu_culture_batch'

/** 设施使用状态：空闲 */
const FACILITY_FREE = 0
/** 设施使用状态：使用中 */
const FACILITY_IN_USE = 1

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
 * 读取 cx_fldvalue 字典项 → 下拉选项（复用 zhpub fldvalue 管理器）
 * @param {String} colname - 字段名
 * @returns {Promise<Array<{value:*,text:String}>>} 选项数组
 */
function dictOptions(colname)
{
  return uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: TABNAME, colname: colname, order: true })
    .then(function (list)
    {
      return (list || [])
        .filter(function (r) { return r.dbvalue !== null && r.dbvalue !== undefined && r.dbvalue !== '' })
        .map(function (r) { return { value: r.dbvalue, text: r.dispc || String(r.dbvalue) } })
    })
    .catch(function (e) { console.error('读取字典失败:', TABNAME + '.' + colname, e); return [] })
}

/**
 * 将编辑表单对象映射为 aqu_culture_batch 列（保存用）
 * 页面侧已按字段配置（cx_fld）产出「键即库列名」的对象，这里只做浅拷贝；
 * 注：density（密度）库里无对应列，本就只在页面展示，不会出现在这里的键里
 * @param {Object} d - 编辑表单对象
 * @returns {Object} 列属性对象
 */
function toCols(d)
{
  return Object.assign({}, d || {})
}

/**
 * 查询投放批次记录（按投苗时间倒序，与列表页口径一致）
 * @returns {Promise<Array>} 批次数组
 */
function queryBatches()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, {
    args: [['id', '>', 0, null]],
    orderby: 'seedling_time DESC, id DESC'
  })
    .then(toList)
}

/**
 * 把「逗号分隔的多值串」拆成去空的字符串数组
 * 养殖设施是多选字段，facility_name / facility_id 在库里都存成逗号分隔的多个值
 * @param {*} v - 原始值（字符串 / 数字 / null）
 * @returns {Array<String>} 拆分后的字符串数组
 */
function splitKeys(v)
{
  if (v === null || v === undefined || v === '') return []
  return String(v).split(',').map(function (s) { return s.trim() }).filter(function (s) { return s !== '' })
}

/* ==================== 设施联动（投放占用设施） ==================== */

/**
 * 取首页选中的当前养殖场（投放记录与设施同属该场）
 * @returns {Object} { id, name }，未选择养殖场时返回空对象
 */
function currentFarm()
{
  const saved = uni.getStorageSync('currentFarm')
  return (saved && saved.id) ? { id: saved.id, name: saved.name || '' } : {}
}

/**
 * 查询养殖设施（aqu_facility_structure）
 * @param {Number} [farmId] - 养殖场ID，传值则只查该场
 * @returns {Promise<Array>} 设施数组
 */
function queryFacilities(farmId)
{
  const args = farmId
    ? [['farm_id', '=', Number(farmId), 'and']]
    : [['id', '>', 0, null]]
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, { args: args }).then(toList)
}

/**
 * 按「设施编号」或「设施名称」解析设施集合；先在当前养殖场内找，未命中的再全局兜底
 * @param {String} key - 用户选择的养殖设施（可为逗号分隔的多个名称/编号）
 * @param {Number} [farmId] - 当前养殖场ID
 * @returns {Promise<Array>} 命中的设施行数组（按输入顺序，未命中的项被丢弃）
 */
function resolveFacilities(key, farmId)
{
  const keys = splitKeys(key)
  if (!keys.length) return Promise.resolve([])
  const pick = function (list, k)
  {
    return list.find(function (r)
    {
      return String(r.facility_no || '') === k || String(r.facility_name || '') === k
    }) || null
  }
  return queryFacilities(farmId).then(function (list)
  {
    const found = keys.map(function (k) { return pick(list, k) })
    if (found.every(Boolean) || !farmId) return found.filter(Boolean)
    // 当前养殖场内没匹配到的，再全库找一次（兼容历史数据未写 farm_id 的情况）
    return queryFacilities(null).then(function (all)
    {
      return found.map(function (f, i) { return f || pick(all, keys[i]) }).filter(Boolean)
    })
  })
}

/**
 * 占用设施：置为「使用中」并回写当前关联批次与品种
 * @param {Object} f - 设施行（需含 id）
 * @param {Number|String} batchId - 养殖批次ID
 * @param {String} variety - 养殖品种
 * @returns {Promise<Boolean>} 是否更新成功
 */
function occupyFacility(f, batchId, variety)
{
  if (!f || f.id == null || batchId == null) return Promise.resolve(false)
  const att = Object.assign({}, f, {
    use_status: FACILITY_IN_USE,
    current_batch_id: Number(batchId),
    variety: variety || f.variety || null
  })
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_FACILITY, att)
    .then(function () { return true })
    .catch(function (e) { console.error('联动占用设施失败:', e); return false })
}

/**
 * 释放设施：仅当设施当前关联的正是该批次时，置回「空闲」并清空关联批次
 * @param {Object} f - 设施行（需含 id）
 * @param {Number|String} batchId - 养殖批次ID
 * @returns {Promise<Boolean>} 是否更新成功
 */
function releaseFacility(f, batchId)
{
  if (!f || f.id == null) return Promise.resolve(false)
  if (f.current_batch_id != null && batchId != null && Number(f.current_batch_id) !== Number(batchId))
  {
    // 设施已被其它批次占用，不动它
    return Promise.resolve(false)
  }
  const att = Object.assign({}, f, { use_status: FACILITY_FREE, current_batch_id: null })
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_FACILITY, att)
    .then(function () { return true })
    .catch(function (e) { console.error('联动释放设施失败:', e); return false })
}

/**
 * 保存投放后同步设施占用关系（支持多设施）
 * 新增（oldFacilityIds 为空）只占用；编辑时「释放不再选中的原设施 + 占用本次选中的设施」
 * 注：oldFacilityIds 需在批次更新**之前**取好并传入，避免批次行被更新后取到新值
 * @param {Number|String} batchId - 养殖批次ID
 * @param {String} oldFacilityIds - 更新前批次关联的设施 id（逗号分隔，无则传空）
 * @param {Array|null} nextList - 本次命中的设施行数组；传 null 表示「不改变设施关联」（未解析到任何设施时）
 * @param {String} variety - 养殖品种
 * @returns {Promise<Boolean>} 是否完成了设施占用
 */
function syncFacilityLink(batchId, oldFacilityIds, nextList, variety)
{
  if (batchId == null || nextList === null) return Promise.resolve(false)
  const next = nextList || []
  const nextKeys = next.map(function (f) { return String(f.id) })
  const jobs = []
  // 本次未再选中的原设施 → 释放
  const toRelease = splitKeys(oldFacilityIds).filter(function (k) { return nextKeys.indexOf(k) < 0 })
  if (toRelease.length)
  {
    jobs.push(queryFacilities(null).then(function (list)
    {
      return Promise.all(toRelease.map(function (k)
      {
        const oldF = list.find(function (r) { return String(r.id) === k })
        return releaseFacility(oldF, batchId)
      }))
    }))
  }
  if (next.length)
  {
    jobs.push(Promise.all(next.map(function (f) { return occupyFacility(f, batchId, variety) })))
  }
  return Promise.all(jobs).then(function () { return next.length > 0 })
}

/**
 * 异步取得养殖阶段下拉选项（cx_fldvalue 字典 current_stage）
 * @returns {Promise<Array>} 养殖阶段选项（{value, text}）
 */
function getStageOptions()
{
  return dictOptions('current_stage')
}

/**
 * 按批次号异步查询单条投放记录（编辑回填）
 * 返回**库中的原始行**：回填哪些列、怎么格式化由页面按字段配置（cx_fld）决定
 * @param {String} batch - 批次号
 * @returns {Promise<Object|null>} 匹配的投放记录行，未找到返回 null
 */
function getSeedById(batch)
{
  return queryBatches().then(function (list)
  {
    const it = list.find(function (r) { return String(r.batch_no) === String(batch) })
    return it || null
  })
}

/**
 * 异步新增种苗投放记录（真实库插入，并联动占用关联设施）
 * @param {Object} data - 新增的投放数据（键为 aqu_culture_batch 真实列名）
 * @returns {Promise<Object|null>} 新增后的记录（含 facilityLinked 是否已联动设施），失败返回 null
 */
function addSeed(data)
{
  const d = data || {}
  const farm = currentFarm()
  const cols = toCols(d)
  // 归属当前首页选中的养殖场（未选择养殖场时留空，与原行为一致）
  if (farm.id) cols.farm_id = Number(farm.id)
  if (farm.name) cols.farm_name = farm.name

  return resolveFacilities(d.facility_name, farm.id).then(function (fs)
  {
    // 命中设施时，批次侧也回写设施引用（多选 → 逗号拼接），保证双向关联
    if (fs.length)
    {
      cols.facility_id = fs.map(function (f) { return String(f.id) }).join(',')
      cols.facility_name = fs.map(function (f) { return f.facility_name || f.facility_no }).join(',')
    }
    return uni.cxapp.DataSvr.add(MAJOR, MINOR_BATCH, cols).then(function (ret)
    {
      const id = ret && ret.id
      // 联动：投放后这些设施被占用（使用中 + 关联本批次）；新增无「原设施」，只占用
      return syncFacilityLink(id, null, fs, d.variety).then(function (linked)
      {
        return Object.assign({}, d, {
          id: id,
          facilityIds: fs.map(function (f) { return f.id }),
          facilityLinked: linked
        })
      })
    })
  }).catch(function (e)
  {
    console.error('新增种苗投放失败:', e)
    return null
  })
}

/**
 * 按批次号异步更新指定种苗投放记录（真实库更新，并联动设施占用关系）
 * @param {String} batch - 批次号
 * @param {Object} data - 更新的投放数据
 * @returns {Promise<Object|null>} 更新后的记录（含 facilityLinked 是否已联动设施），未找到返回 null
 */
function updateSeed(batch, data)
{
  const d = data || {}
  const farm = currentFarm()
  const keys = splitKeys(d.facility_name)
  return queryBatches().then(function (list)
  {
    const it = list.find(function (r) { return String(r.batch_no) === String(batch) })
    if (!it) return null
    // 合并到原行，避免更新部分字段时清空其它列
    const merged = Object.assign({}, it, toCols(Object.assign({}, d, { batch: batch })))
    // 先记下更新前关联的设施（可能逗号多个），批次更新后再同步设施占用关系
    const oldFacilityIds = it.facility_id
    return resolveFacilities(d.facility_name, farm.id).then(function (fs)
    {
      if (fs.length)
      {
        merged.facility_id = fs.map(function (f) { return String(f.id) }).join(',')
        merged.facility_name = fs.map(function (f) { return f.facility_name || f.facility_no }).join(',')
      }
      // 设施联动：
      //   fs 有值        → 释放未再选中的原设施 + 占用新选中的设施
      //   选了但没解析到 → 传 null，不动设施关联（避免误释放）
      //   清空了选择     → 传 []，释放全部原设施
      const nextForLink = fs.length ? fs : (keys.length ? null : [])
      return uni.cxapp.DataSvr.update(MAJOR, MINOR_BATCH, merged)
        .then(function () { return syncFacilityLink(it.id, oldFacilityIds, nextForLink, d.variety) })
        .then(function (linked)
        {
          return Object.assign({}, d, {
            batch: batch,
            facilityIds: fs.map(function (f) { return f.id }),
            facilityLinked: linked
          })
        })
        .catch(function (e)
        {
          console.error('更新种苗投放失败:', e)
          return null
        })
    })
  })
}

/**
 * 删除投放记录后释放其占用的养殖设施（供列表页删除流程调用）
 * @param {Object} row - 删除前的批次行（需含 id / facility_id，facility_id 可为逗号分隔多个）
 * @returns {Promise<Boolean>} 是否释放了设施
 */
function releaseSeedFacility(row)
{
  const batchId = row && row.id
  const ids = splitKeys(row && row.facility_id)
  if (batchId == null || !ids.length) return Promise.resolve(false)
  return queryFacilities(null).then(function (list)
  {
    const fs = ids.map(function (k)
    {
      return list.find(function (r) { return String(r.id) === k })
    }).filter(Boolean)
    if (!fs.length) return false
    return Promise.all(fs.map(function (f) { return releaseFacility(f, batchId) }))
      .then(function (rs) { return rs.some(Boolean) })
  })
}

/**
 * 异步取得「当前养殖场」的养殖设施下拉选项（供「养殖设施」字段多选）
 * 值取设施名称（与 aqu_culture_batch.facility_name 一致），文案带编号与使用状态便于辨识
 * @param {String} [ensureNames] - 记录里已选中的设施名（逗号分隔）：若不在当前养殖场列表内也补进选项，
 *                                否则编辑页多选框无法回显历史/跨场数据
 * @returns {Promise<Array<{value:String,text:String,name:String,sub:String}>>} 设施选项
 *          value/text 供字典注册用；name/sub 供弹窗多选列表分行展示（名称 + 编号·状态）
 */
function getSeedFacilityOptions(ensureNames)
{
  const farm = currentFarm()
  return queryFacilities(farm.id).then(function (list)
  {
    const options = list
      .filter(function (r) { return r.facility_name || r.facility_no })
      .map(function (r)
      {
        const name = r.facility_name || r.facility_no
        const status = statusText(r.use_status)
        const suffix = [r.facility_no, status].filter(Boolean).join(' · ')
        return {
          value: name,
          text: suffix ? name + '（' + suffix + '）' : name,
          name: name,
          sub: suffix
        }
      })
    const exist = {}
    options.forEach(function (o) { exist[String(o.value)] = true })
    splitKeys(ensureNames).forEach(function (n)
    {
      if (!exist[n])
      {
        options.push({ value: n, text: n + '（不在当前养殖场）', name: n, sub: '不在当前养殖场' })
        exist[n] = true
      }
    })
    return options
  }).catch(function (e)
  {
    console.error('读取养殖设施选项失败:', e)
    return []
  })
}

/**
 * 设施使用状态文本（优先取 zhpub 字典 use_status）
 * @param {*} v - use_status 值
 * @returns {String} 状态文本
 */
function statusText(v)
{
  if (v === null || v === undefined || v === '') return ''
  const t = uni.cxapp.fldvalue.queryFldValueDispc('aqu_facility_structure', 'use_status', v)
  if (t) return t
  const dict = { 0: '空闲', 1: '使用中', 2: '维修中', 3: '已报废' }
  return dict[v] || String(v)
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getStageOptions: getStageOptions,
  getSeedFacilityOptions: getSeedFacilityOptions,
  getSeedById: getSeedById,
  addSeed: addSeed,
  updateSeed: updateSeed,
  releaseSeedFacility: releaseSeedFacility
})