/**
 * Archive.js - 养殖档案（养殖场全周期档案）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「养殖档案」页提供某养殖场从放苗到采收的完整档案
 *           （按阶段/时间线组织：放苗、生长、水质、用药、采收）以及批次卡片列表。
 *           数据来源：aqu_culture_batch(201/6) / aqu_growth_data(201/9) / aqu_water_quality(201/7) /
 *           aqu_medication_record(201/10) / aqu_harvest_record(201/12)，均按目标养殖场过滤。
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getArchive        - 按养殖场编号异步取得该场全周期档案
 * @method getArchiveBatches - 按养殖场编号异步取得该场批次卡片列表
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建
 * 26-10-12     毛健康      按养殖场过滤、去掉硬编码兜底、各请求独立 catch
 */

/**
 * 档案状态/阶段对应的标签样式 class（tag: status / stage）
 */
const STATUS_TAG = {
  '养殖中': 'green',
  '待投苗': 'org',
  '已完成': 'gray',
  '达标': 'green',
  '已处理': 'gray'
}

/**
 * 阶段字典（current_stage）与批次状态字典（batch_status）
 */
const STAGE_DICT = { 0: '保苗期', 1: '中培期', 2: '成蚝期', 3: '育肥期' }
const BATCH_STATUS_DICT = { 0: '投苗中', 1: '养殖中', 2: '已采收', 3: '已废弃' }

/**
 * 实体号常量（对应 zgis.cx_entity）
 */
const MAJOR = 201       // 业务主类型（养殖）
const E_BATCH = 6       // 养殖批次 aqu_culture_batch
const E_WATER = 7       // 水质监测 aqu_water_quality
const E_WEATHER = 8     // 气象监测 aqu_weather_data
const E_GROWTH = 9      // 生长数据 aqu_growth_data
const E_MEDICATION = 10 // 用药记录 aqu_medication_record
const E_HEALTH = 11     // 健康评估 aqu_health_assessment
const E_HARVEST = 12    // 采收记录 aqu_harvest_record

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
 * 解析目标养殖场 ID：优先取传入编号（数字），其次取当前选中的养殖场（storage.currentFarm）
 * @param {Number|String} farmNo - 传入的养殖场编号
 * @returns {Number|null} 养殖场 ID，无法确定时返回 null（不过滤）
 */
function resolveFarmId(farmNo)
{
  if (farmNo !== null && farmNo !== undefined && farmNo !== '' && !isNaN(Number(farmNo)))
  {
    return Number(farmNo)
  }
  const cur = uni.getStorageSync('currentFarm')
  if (cur && cur.id != null) return Number(cur.id)
  return null
}

/**
 * 通用查询实体记录（失败返回空数组，避免单点失败拖垮整页）
 * @param {Number} minor - 实体子类型
 * @param {Array} [args] - 查询条件
 * @returns {Promise<Array>} 记录数组
 */
function queryEnt(minor, args)
{
  const cond = args || [['id', '>', 0, null]]
  return uni.cxapp.DataSvr.query(MAJOR, minor, { args: cond })
    .then(toList)
    .catch(function (e) { console.error('查询养殖档案实体失败 minor=', minor, e); return [] })
}

/**
 * 按养殖场查询养殖批次
 * @param {Number|null} farmId - 养殖场 ID（null 表示不过滤）
 * @returns {Promise<Array>} 养殖批次数组
 */
function queryBatchesByFarm(farmId)
{
  const args = farmId != null ? [['farm_id', '=', farmId, null]] : [['id', '>', 0, null]]
  return queryEnt(E_BATCH, args)
}

/**
 * 小数值 → 文本
 * @param {*} v - 数值
 * @returns {String} 去掉多余 0 的文本
 */
function num(v)
{
  return v === null || v === undefined ? '' : String(Math.round(Number(v) * 100) / 100)
}

/**
 * 数据行 → 档案时间线节点（实体表行映射为 timeline.record 结构）
 * @param {String} key - 阶段标识（release/grow/water/medicine/harvest）
 * @param {Object} row - 实体表行
 * @returns {Object} timeline 节点对象
 */
function buildNode(key, row)
{
  if (!row) return null
  if (key === 'release')
  {
    const stage = STAGE_DICT[row.current_stage] || '中苗'
    return {
      key: key,
      label: '放苗',
      state: 'done',
      time: row.seedling_time ? String(row.seedling_time).slice(0, 10) : '',
      record: {
        batch: row.batch_no || '',
        title: '「' + (row.variety || '蚝苗') + '（' + stage + '）」',
        status: BATCH_STATUS_DICT[row.batch_status] || '养殖中',
        statusTag: 'blue',
        stage: stage,
        stageTag: stage === '育肥期' ? 'teal' : 'blue',
        dateKey: '投放 ' + (row.seedling_time ? String(row.seedling_time).slice(0, 10) : ''),
        meta: [
          { label: '投放', value: row.seedling_time ? String(row.seedling_time).slice(0, 10) : '' },
          { label: '批次', value: row.batch_no || '' },
          { label: '数量', value: (row.seedling_qty ? num(row.seedling_qty) : 0) + ' 万尾' }
        ]
      }
    }
  }
  if (key === 'grow')
  {
    const pass = (Number(row.ploidy) !== undefined) && row.ploidy === '三倍体'
    return {
      key: 'grow',
      label: '生长',
      state: 'current',
      time: row.collect_time ? String(row.collect_time).slice(0, 10) : '',
      record: {
        batch: row.batch_no_disp || '',
        title: (row.batch_no_disp || '蚝排') + ' · 生长测量',
        status: Number(row.meat_rate) >= (row.ploidy === '三倍体' ? 22 : 18) ? '达标' : '记录中',
        statusTag: 'green',
        stage: '生长',
        stageTag: 'teal',
        dateKey: '采集 ' + (row.collect_time ? String(row.collect_time).slice(0, 10) : ''),
        meta: [
          { label: '壳长', value: num(row.avg_shell_length) + ' cm' },
          { label: '体重', value: num(row.avg_weight) + ' g' },
          { label: '出肉率', value: num(row.meat_rate) + ' %' }
        ]
      }
    }
  }
  if (key === 'water')
  {
    return {
      key: 'water',
      label: '水质',
      state: 'done',
      time: row.monitor_time ? String(row.monitor_time).slice(0, 10) : '',
      record: {
        batch: row.batch_no_disp || '',
        title: (row.batch_no_disp || '海域') + ' · 水质监测',
        status: '达标',
        statusTag: 'green',
        stage: '水质',
        stageTag: 'teal',
        dateKey: '巡检 ' + (row.monitor_time ? String(row.monitor_time).slice(0, 10) : ''),
        meta: [
          { label: '水温', value: num(row.water_temp) + ' ℃' },
          { label: '溶氧', value: num(row.dissolved_oxygen) + ' mg/L' },
          { label: 'pH', value: num(row.ph_value) }
        ]
      }
    }
  }
  if (key === 'medicine')
  {
    return {
      key: 'medicine',
      label: '用药',
      state: 'done',
      time: row.medication_time ? String(row.medication_time).slice(0, 10) : '',
      record: {
        batch: row.batch_no_disp || '',
        title: (row.batch_no_disp || '蚝排') + ' · 用药记录',
        status: '已处理',
        statusTag: 'gray',
        stage: '用药',
        stageTag: 'org',
        dateKey: '用药 ' + (row.medication_time ? String(row.medication_time).slice(0, 10) : ''),
        meta: [
          { label: '药品', value: row.drug_name || '' },
          { label: '用量', value: row.dose || '' },
          { label: '操作人', value: row.operator || '' }
        ]
      }
    }
  }
  if (key === 'harvest')
  {
    return {
      key: 'harvest',
      label: '采收',
      state: 'done',
      time: row.harvest_date ? String(row.harvest_date).slice(0, 10) : '',
      record: {
        batch: row.farm_name || '',
        title: '「（采收）」',
        status: '已完成',
        statusTag: 'gray',
        stage: '采收',
        stageTag: 'green',
        dateKey: '采收 ' + (row.harvest_date ? String(row.harvest_date).slice(0, 10) : ''),
        meta: [
          { label: '采收日期', value: row.harvest_date ? String(row.harvest_date).slice(0, 10) : '' },
          { label: '规格', value: num(row.avg_shell_length) + ' cm' },
          { label: '产量', value: num(row.strands) + ' 串' }
        ]
      }
    }
  }
  return null
}

/**
 * 阶段状态标签样式 class（供 timeline state）
 * @param {String} key - 阶段唯一标识
 * @returns {String} timeline 节点状态修饰类
 */
function stageState(key)
{
  return 'done'
}

/**
 * 异步取得某养殖场全周期档案（聚合批次/生长/水质/用药/采收真实数据）
 * 按目标养殖场过滤：批次按 farm_id 过滤，各环节记录按该场批次的 batch_id 过滤。
 * @param {String} farmNo - 养殖场编号（未传则取当前选中养殖场）
 * @returns {Promise<Object>} { farm: 养殖场概要, timeline: 阶段档案时间线 }
 */
function getArchive(farmNo)
{
  const farmId = resolveFarmId(farmNo)
  return queryBatchesByFarm(farmId).then(function (batches)
  {
    const ids = batches.map(function (b) { return b.id })
    const byBatch = function (rows)
    {
      return ids.length ? rows.filter(function (r) { return ids.indexOf(r.batch_id) > -1 }) : rows
    }
    return Promise.all([
      queryEnt(E_GROWTH),
      queryEnt(E_WATER),
      queryEnt(E_MEDICATION),
      queryEnt(E_HARVEST)
    ]).then(function (res)
    {
      const growths = byBatch(res[0])
      const waters = byBatch(res[1])
      const medicines = byBatch(res[2])
      const harvests = byBatch(res[3])

      // 取各环节最新一条
      const releaseRow = batches[0] || null
      const growRow = growths[0] || null
      const waterRow = waters[0] || null
      const medicineRow = medicines[0] || null
      const harvestRow = harvests[0] || null

      const timeline = ['release', 'grow', 'water', 'medicine', 'harvest']
        .map(function (key)
        {
          const rowMap = {
            release: releaseRow,
            grow: growRow,
            water: waterRow,
            medicine: medicineRow,
            harvest: harvestRow
          }
          const node = buildNode(key, rowMap[key])
          return node ? Object.assign({}, node, {
            record: node.record
              ? Object.assign({}, node.record, {
                statusTag: STATUS_TAG[node.record.status] || 'gray',
                stageTag: node.record.stageTag || 'gray'
              })
              : null
          }) : null
        })
        .filter(function (n) { return !!n })

      const farm = {
        id: farmId != null ? String(farmId) : (farmNo || ''),
        farmNo: farmId != null ? String(farmId) : (farmNo || ''),
        name: (releaseRow && releaseRow.farm_name) ? releaseRow.farm_name : '',
        area: (releaseRow && releaseRow.sea_area_name) ? releaseRow.sea_area_name : '',
        owner: '',
        status: '养殖中',
        totalBatch: batches.length,
        activeBatch: batches.filter(function (b) { return (b.batch_status || 1) !== 2 }).length,
        doneBatch: batches.filter(function (b) { return (b.batch_status || 1) === 2 }).length,
        startDate: releaseRow && releaseRow.seedling_time ? String(releaseRow.seedling_time).slice(0, 10) : ''
      }
      return { farm: farm, timeline: timeline }
    })
  })
}

/**
 * 异步取得养殖档案批次卡片列表（用于 养殖档案.html 的批次卡片列表）
 * 每张批次卡展示：批次号「品种（阶段）」标题、状态/阶段标签、投放|规格|数量、属性查看/查看档案入口。
 * 按目标养殖场过滤（farm_id = 传入编号，缺省取当前选中养殖场）。
 * @param {String} farmNo - 养殖场编号（未传则取当前选中养殖场）
 * @returns {Promise<Array>} 批次卡片数组
 */
function getArchiveBatches(farmNo)
{
  const farmId = resolveFarmId(farmNo)
  return Promise.all([queryBatchesByFarm(farmId), queryEnt(E_GROWTH)])
    .then(function (res)
    {
      const batches = res[0]
      const growths = res[1]
      const statusTag = { 0: 'org', 1: 'green', 2: 'gray', 3: 'gray' }
      const stageTag = { 0: 'blue', 1: 'blue', 2: 'teal', 3: 'teal' }
      const ids = batches.map(function (b) { return b.id })
      const farmGrowths = ids.length ? growths.filter(function (g) { return ids.indexOf(g.batch_id) > -1 }) : growths
      return batches.map(function (r)
      {
        const st = r.batch_status === null || r.batch_status === undefined ? 1 : r.batch_status
        const stage = STAGE_DICT[r.current_stage] || ''
        const grow = farmGrowths.find(function (g) { return String(g.batch_id) === String(r.id) }) || null
        const date = r.seedling_time ? String(r.seedling_time).slice(0, 10) : ''
        const spec = (grow && grow.avg_shell_length != null)
          ? num(grow.avg_shell_length) + ' cm'
          : (r.seed_type || '—')
        const qty = r.total_strings != null && r.total_strings !== undefined
          ? num(r.total_strings) + ' 串'
          : (r.seedling_qty || 0) + ' 万尾'
        return {
          batch: r.batch_no || '',
          title: '「' + (r.variety || '蚝苗') + '（' + stage + '）」',
          status: st === 0 ? '待投苗' : (BATCH_STATUS_DICT[st] || '养殖中'),
          statusTag: statusTag[st] || 'green',
          stage: stage,
          stageTag: stageTag[r.current_stage] || 'blue',
          dateKey: (st === 0 ? '计划 ' : '投放 ') + (date || '—'),
          spec: spec,
          qty: qty,
          farmNo: r.farm_id != null && r.farm_id !== undefined ? String(r.farm_id) : ''
        }
      })
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getArchive: getArchive,
  getArchiveBatches: getArchiveBatches
})