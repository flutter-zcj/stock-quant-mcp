/**
 * ArchiveDetail.js - 养殖档案详情（阶段/批次记录详情）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「养殖档案详情」页提供某批次档案的只读详情数据，
 *           包括【批次基本信息】（批次号/当前阶段/批次状态）与【批次详细信息】字段列表。
 *           数据来源：aqu_culture_batch（_major=201 / _minor=6 养殖批次实体），
 *           阶段/状态文本复用 zhpub 字典（uni.cxapp.fldvalue.queryFldValueDispc），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getArchiveDetail - 按养殖场编号 + 批次号异步取得该批次档案详情
 * @method getRecordDetail  - 按模块类型异步取得某批次的记录明细（真实库聚合，7 个变体页共用）
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      批次详情改真实实体 aqu_culture_batch(201/6)，删除硬编码批次/样例数据
 * 26-10-12     毛健康      修复「查看档案各模块查不到数据」：记录表以 batch_id 关联批次，
 *                       改为先按批次号解析出 batch.id、再按 batch_id 服务端过滤；
 *                       原实现拿批次号与记录时间字段做字符串匹配，非放苗模块必然为空。
 */

/**
 * 批次状态对应的标签样式 class
 * @type {Object}
 */
const STATUS_TAG = {
  '养殖中': 'green',
  '已完成': 'gray',
  '待投苗': 'org'
}

/**
 * 阶段（current_stage）/ 批次状态（batch_status）字典文本，
 * 与 zgis.cx_fldvalue 配置一致，作为 fldvalue 管理器不可用时的兜底。
 * @type {Object}
 */
const STAGE_DICT = { 0: '保苗期', 1: '中培期', 2: '成蚝期', 3: '育肥期' }
const BATCH_STATUS_DICT = { 0: '投苗中', 1: '养殖中', 2: '已采收', 3: '已废弃' }

/**
 * 实体号常量
 */
const MAJOR = 201       // 业务主类型（养殖）
const MINOR_FARM = 2    // 养殖场实体 aqu_farm
const MINOR_BATCH = 6   // 养殖批次实体 aqu_culture_batch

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
 * 日期文本（YYYY-MM-DD）
 * @param {*} v - 时间值
 * @returns {String} 日期文本
 */
function dateText(v)
{
  return v ? String(v).slice(0, 10) : ''
}

/**
 * 字典文本（复用 zhpub fldvalue 管理器，取不到时返回空串由调用方兜底）
 * @param {String} tabname - 实体表名
 * @param {String} colname - 字段名
 * @param {*} v - 原始值
 * @returns {String} 字典显示文本
 */
function dictText(tabname, colname, v)
{
  if (v === null || v === undefined || v === '') return ''
  try
  {
    return uni.cxapp.fldvalue.queryFldValueDispc(tabname, colname, v) || ''
  }
  catch (e)
  {
    return ''
  }
}

/**
 * 异步取得某批次养殖档案详情（真实库 aqu_culture_batch）
 * @param {String} farmNo - 养殖场编号（未命中时透传展示）
 * @param {String} batch - 批次号
 * @returns {Promise<Object>} { farm: 养殖场编号, detail: 批次档案详情（batch/stage/status/statusTag/rows） }
 */
function getArchiveDetail(farmNo, batch)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['batch_no', '=', batch, 'and']] })
    .then(toList)
    .then(function (rows)
    {
      const r = rows[0]
      if (!r)
      {
        // 未命中：返回空 detail，由页面渲染空状态
        return { farm: farmNo || '', detail: {} }
      }
      const stage = dictText('aqu_culture_batch', 'current_stage', r.current_stage) || STAGE_DICT[r.current_stage] || '—'
      const status = dictText('aqu_culture_batch', 'batch_status', r.batch_status) || BATCH_STATUS_DICT[r.batch_status] || '养殖中'
      const detailRows = [
        { label: '所属养殖场', value: r.farm_name || '—' },
        { label: '所属海域', value: r.sea_area_name || '—' },
        { label: '养殖设施', value: r.facility_name || '—' },
        { label: '批次类型', value: r.batch_type || '—' },
        { label: '养殖品种', value: r.variety || '—' },
        { label: '投苗时间', value: dateText(r.seedling_time) || '—' },
        { label: '苗种来源', value: r.seedling_source || '—' },
        { label: '苗种类型', value: r.seedling_type || '—' },
        { label: '投苗数量（万尾）', value: r.seedling_qty == null ? '—' : String(r.seedling_qty) },
        { label: '总串数', value: r.total_strings == null ? '—' : String(r.total_strings) },
        { label: '阶段切换时间', value: dateText(r.stage_switch_time) || '—' },
        { label: '预计出苗时间', value: dateText(r.expected_harvest_time) || '—' },
        { label: '建议采收开始日期', value: dateText(r.suggest_start_date) || '—' },
        { label: '建议采收结束日期', value: dateText(r.suggest_end_date) || '—' },
        { label: '综合采收建议', value: r.harvest_advice || '—' },
        { label: '检疫编号', value: r.quarantine_no || '—' }
      ]
      return {
        farm: farmNo || (r.farm_id != null ? String(r.farm_id) : ''),
        detail: {
          batch: r.batch_no || '',
          stage: stage,
          status: status,
          statusTag: STATUS_TAG[status] || 'gray',
          rows: detailRows
        }
      }
    })
    .catch(function (e)
    {
      console.error('查询养殖档案详情失败:', e)
      return { farm: farmNo || '', detail: {} }
    })
}

/**
 * ============================================================
 * 下方为「档案详情变体页」共享的记录明细接口（按模块类型，真实库聚合）
 * 供 src/pages/archive/detailSeeding/Growth/Water/Health/Weather/Drug/Harvest.vue 调用。
 * @since 2026/09/14
 * ============================================================
 */

/**
 * 7 类档案记录明细的字段模板（label 显示名 / key 取值键）
 * 每个数组元素为一条 kv 字段定义，页面按序渲染为两列 kv-grid。
 * 注意：field.key 必须与下方各 mapXxx() 的返回键一一对应，
 *       且对应的列必须在实体表中真实存在（否则该格永远是空白）。
 * @type {Object}
 */
const RECORD_FIELDS = {
  inception: [ // 放苗登记 <- aqu_culture_batch
    { label: '批次号', key: 'batchNo' },
    { label: '品种', key: 'species' },
    { label: '投放日期', key: 'date' },
    { label: '数量（万）', key: 'qtyW' },
    { label: '串数', key: 'stringN' },
    { label: '来源', key: 'src' },
    { label: '检疫号', key: 'jy' }
  ],
  growth: [ // 生长测量 <- aqu_growth_data
    { label: '采集时间', key: 'time' },
    { label: '壳长（cm）', key: 'len' },
    { label: '体重（g）', key: 'w' },
    { label: '肉重（g）', key: 'meat' },
    { label: '出肉率（%）', key: 'rate' },
    { label: '取样数', key: 'smp' },
    { label: '测量人', key: 'op' }
  ],
  water: [ // 水质监测 <- aqu_water_quality
    { label: '监测时间', key: 'time' },
    { label: '水温（℃）', key: 't' },
    { label: '盐度', key: 'salt' },
    { label: '溶解氧', key: 'do' },
    { label: 'pH', key: 'ph' },
    { label: '氨氮', key: 'nh3' },
    { label: '亚硝酸盐', key: 'no2' },
    { label: '浊度（NTU）', key: 'vis' }
  ],
  health: [ // 健康评估 <- aqu_health_assessment
    { label: '评估时间', key: 'time' },
    { label: '综合得分', key: 'score' },
    { label: '得分等级', key: 'level' },
    { label: '健康状态', key: 'status' },
    { label: '下次评估日期', key: 'next' },
    { label: '评估建议', key: 'advice', wide: true } // 长句，独占整行
  ],
  weather: [ // 气象监测 <- aqu_weather_data
    { label: '监测时间', key: 'time' },
    { label: '气温（℃）', key: 'temp' },
    { label: '风速', key: 'wind' },
    { label: '风向', key: 'dir' },
    { label: '降水量（mm）', key: 'rain' },
    { label: '气压（hPa）', key: 'press' },
    { label: '湿度（%）', key: 'hum' },
    { label: '备注', key: 'remark', wide: true } // 长句，独占整行
  ],
  drug: [ // 用药记录 <- aqu_medication_record
    { label: '用药时间', key: 'time' },
    { label: '药品名称', key: 'drug' },
    { label: '用药量', key: 'dose' },
    { label: '病害类型', key: 'disease' },
    { label: '处方医师', key: 'prescriber' },
    { label: '施药人员', key: 'op' },
    { label: '休药期（天）', key: 'wd' }
  ],
  harvest: [ // 采收记录 <- aqu_harvest_record
    { label: '采收日期', key: 'date' },
    { label: '采收串数', key: 'strandN' },
    { label: '平均体重（g）', key: 'w' },
    { label: '平均壳长（cm）', key: 'len' },
    { label: '出肉率（%）', key: 'rate' },
    { label: '产品等级', key: 'grade' },
    { label: '采收人', key: 'op' }
  ]
}

/**
 * 7 类记录明细的模块展示配置（标题 / 标签文案 / 标签 class / 图标 / 搜索占位）
 * tag 为「有数据」时展示的文案；无数据时由 getRecordDetail 统一改为「无数据」。
 * @type {Object}
 */
const RECORD_MODULE = {
  inception: { title: '放苗登记', tag: '已登记', tagClass: 'green', icon: '🐚', hint: '搜索批次号 / 品种 / 来源' },
  growth:    { title: '生长测量', tag: '已记录', tagClass: 'blue',  icon: '📏', hint: '搜索采集时间 / 测量人' },
  water:     { title: '水质监测', tag: '已记录', tagClass: 'blue',  icon: '💧', hint: '搜索监测时间' },
  health:    { title: '健康评估', tag: '已评估', tagClass: 'blue',  icon: '❤️', hint: '搜索评估时间' },
  weather:   { title: '气象监测', tag: '已记录', tagClass: 'blue',  icon: '☁️', hint: '搜索监测时间 / 风向' },
  drug:      { title: '用药记录', tag: '已记录', tagClass: 'blue',  icon: '💊', hint: '搜索药品名 / 施药人员' },
  harvest:   { title: '采收记录', tag: '已采收', tagClass: 'green', icon: '🦪', hint: '搜索采收日期 / 等级' }
}

/**
 * 7 类档案记录明细的实体子类型 → 行映射函数（作为运行时查询的数据源）
 * 供 getRecordDetail 按模块聚合真实库记录。
 */
const RECORD_MAP = {
  inception: { minor: 6, map: mapInception },  // 放苗登记 <- 养殖批次
  growth:    { minor: 9, map: mapGrowth },     // 生长测量 <- 生长数据
  water:     { minor: 7, map: mapWater },      // 水质监测 <- 水质数据
  health:    { minor: 11, map: mapHealth },    // 健康评估 <- 健康评估
  weather:   { minor: 8, map: mapWeather },    // 气象监测 <- 气象数据
  drug:      { minor: 10, map: mapDrug },      // 用药记录 <- 用药记录
  harvest:   { minor: 12, map: mapHarvest }    // 采收记录 <- 采收记录
}

/**
 * 放苗记录行 → 展示对象
 * @param {Object} r - aqu_culture_batch 行
 * @returns {Object} 放苗登记展示对象
 */
function mapInception(r)
{
  return {
    batchNo: r.batch_no || '',
    species: r.variety || '',
    date: dateText(r.seedling_time),
    qtyW: num(r.seedling_qty),
    stringN: num(r.total_strings),
    src: r.seedling_source || '',
    jy: r.quarantine_no || ''
  }
}

/**
 * 小数值 → 展示文本
 * @param {*} v - 数值
 * @returns {String} 数值文本
 */
function num(v)
{
  return v === null || v === undefined || v === '' ? '' : String(Math.round(Number(v) * 100) / 100)
}

/**
 * 生长记录行 → 展示对象
 * @param {Object} r - aqu_growth_data 行
 * @returns {Object} 生长测量展示对象
 */
function mapGrowth(r)
{
  return {
    time: dateText(r.collect_time),
    len: num(r.avg_shell_length),
    w: num(r.avg_weight),
    meat: num(r.meat_weight),
    rate: num(r.meat_rate),
    smp: num(r.sample_count),
    op: r.collector || ''
  }
}

/**
 * 水质记录行 → 展示对象
 * @param {Object} r - aqu_water_quality 行
 * @returns {Object} 水质监测展示对象
 */
function mapWater(r)
{
  return {
    time: dateText(r.monitor_time),
    t: num(r.water_temp),
    salt: num(r.salinity),
    do: num(r.dissolved_oxygen),
    ph: num(r.ph_value),
    nh3: num(r.ammonia_nitrogen),
    no2: num(r.nitrite),
    vis: num(r.turbidity)
  }
}

/**
 * 健康评估字典兜底（与 zgis.cx_fldvalue 配置一致）
 * @type {Object}
 */
const HEALTH_STATUS_DICT = { 0: '正常', 1: '预警', 2: '异常' }
const SCORE_LEVEL_DICT = { 0: '优秀', 1: '良好', 2: '中等', 3: '差' }

/**
 * 健康记录行 → 展示对象
 * @param {Object} r - aqu_health_assessment 行
 * @returns {Object} 健康评估展示对象
 */
function mapHealth(r)
{
  return {
    time: dateText(r.assess_time),
    score: num(r.overall_score),
    level: dictText('aqu_health_assessment', 'score_level', r.score_level) || SCORE_LEVEL_DICT[r.score_level] || '',
    status: dictText('aqu_health_assessment', 'health_status', r.health_status) || HEALTH_STATUS_DICT[r.health_status] || '',
    next: dateText(r.next_assess_date),
    advice: r.recommendations || ''
  }
}

/**
 * 气象记录行 → 展示对象
 * @param {Object} r - aqu_weather_data 行
 * @returns {Object} 气象监测展示对象
 */
function mapWeather(r)
{
  return {
    time: dateText(r.monitor_time),
    temp: num(r.air_temp),
    wind: num(r.wind_speed),
    dir: r.wind_direction || '',
    rain: num(r.precipitation),
    press: num(r.air_pressure),
    hum: num(r.humidity),
    remark: r.remark || ''
  }
}

/**
 * 用药记录行 → 展示对象
 * @param {Object} r - aqu_medication_record 行
 * @returns {Object} 用药记录展示对象
 */
function mapDrug(r)
{
  return {
    time: dateText(r.medication_time),
    drug: r.drug_name || '',
    dose: r.dose || '',
    disease: r.disease_type || '',
    prescriber: r.prescriber || '',
    op: r.operator || '',
    wd: r.withdrawal_period === null || r.withdrawal_period === undefined ? '' : String(r.withdrawal_period)
  }
}

/**
 * 采收记录字典兜底（与 zgis.cx_fldvalue 配置一致）
 * @type {Object}
 */
const PRODUCT_GRADE_DICT = { 0: '普通', 1: '一级', 2: '特级' }

/**
 * 采收记录行 → 展示对象
 * @param {Object} r - aqu_harvest_record 行
 * @returns {Object} 采收记录展示对象
 */
function mapHarvest(r)
{
  return {
    date: dateText(r.harvest_date),
    strandN: num(r.strands),
    w: num(r.avg_weight),
    len: num(r.avg_shell_length),
    rate: num(r.meat_yield_rate),
    grade: dictText('aqu_harvest_record', 'product_grade', r.product_grade) || PRODUCT_GRADE_DICT[r.product_grade] || '',
    op: r.harvester || ''
  }
}

/**
 * 按批次号查询批次（用于取 batch.id —— 各环节记录表统一以 batch_id 关联批次）
 * @param {String} batch - 批次号（为空则返回全部批次）
 * @returns {Promise<Array>} 批次行数组
 */
function queryBatchesByNo(batch)
{
  const kw = (batch || '').trim()
  const args = kw ? [['batch_no', '=', kw, 'and']] : [['id', '>', 0, null]]
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: args })
    .then(toList)
    .catch(function (e) { console.error('查询养殖批次失败:', e); return [] })
}

/**
 * 按模块类型异步取得某批次的记录明细（真实库聚合）
 * 供 7 个档案详情变体页统一调用。
 *
 * 关联方式：各环节记录表（生长/水质/气象/用药/健康/采收）都是通过 `batch_id` 外键关联
 * aqu_culture_batch.id，**表中没有批次号字段**（仅部分表带 batch_no_disp 展示串）。
 * 因此必须先把入参批次号解析成 batch.id，再用 batch_id 做服务端过滤；
 * 不能拿批次号去和记录里的时间字段做字符串匹配（那样永远匹配不上，页面必然为空）。
 *
 * @param {String} module - 模块 key（inception/growth/water/health/weather/drug/harvest，未命中回退成长记录 growth）
 * @param {String} farmNo - 养殖场编号（展示用，命中真实库则显示名称）
 * @param {String} batch - 批次号（用于定位批次并过滤该批次的记录）
 * @returns {Promise<Object>} { module, title, tag, tagClass, icon, hint, farm, batch, fields, records }
 */
function getRecordDetail(module, farmNo, batch)
{
  const key = RECORD_MODULE[module] ? module : 'growth'
  const cfg = RECORD_MODULE[key]
  const conf = RECORD_MAP[key]
  const kw = (batch || '').trim()

  const pBatches = queryBatchesByNo(kw)
  const pFarms = uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '>', 0, null]] })
    .then(toList)
    .catch(function (e) { console.error('查询养殖场失败:', e); return [] })

  return Promise.all([pBatches, pFarms])
    .then(function (res)
    {
      const batchRows = res[0]
      const farms = res[1]
      const batchRow = batchRows[0] || null

      // 记录查询条件：定位到批次 → 按 batch_id 由服务端过滤（不再全表拉取）；
      // 传了批次号却查不到该批次 → 直接返回空，避免退化成「展示其他批次的记录」。
      let recArgs = [['id', '>', 0, null]]
      if (batchRow && batchRow.id != null)
      {
        recArgs = [['batch_id', '=', batchRow.id, 'and']]
      }
      else if (kw)
      {
        recArgs = [['id', '=', -1, 'and']]
      }

      // 放苗登记的数据源就是批次表自身，直接复用上面已取到的批次行
      const pRecords = key === 'inception'
        ? Promise.resolve(batchRow ? [batchRow] : [])
        : uni.cxapp.DataSvr.query(MAJOR, conf.minor, { args: recArgs, orderby: 'id DESC' })
          .then(toList)
          .catch(function (e) { console.error('查询档案记录失败:', key, e); return [] })

      return pRecords.then(function (list)
      {
        const records = list.map(conf.map)
        // 养殖场显示名称：优先取真实库 aqu_farm.farm_name，未命中回退为传入编号
        const farmRow = farms.find(function (f)
        {
          return String(f.id) === String(farmNo) || String(f.farm_no) === String(farmNo)
        })
        let farm = farmRow && farmRow.farm_name ? farmRow.farm_name : (farmNo || '—')
        if (farmRow && farmRow.sea_area_name) farm = farm + ' ' + farmRow.sea_area_name
        // 标签反映真实数据情况：有记录展示业务标签，无记录统一「无数据」
        const hasData = records.length > 0
        return {
          module: key,
          title: cfg.title,
          tag: hasData ? cfg.tag : '无数据',
          tagClass: hasData ? cfg.tagClass : 'gray',
          icon: cfg.icon,
          hint: cfg.hint,
          farm: farm,
          batch: batchRow ? (batchRow.batch_no || kw || '—') : (kw || '—'),
          fields: RECORD_FIELDS[key],
          records: records
        }
      })
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getArchiveDetail,
  getRecordDetail
})