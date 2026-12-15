/**
 * ScaleEditDetail.js - 养殖场规模编辑详情真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「养殖场规模编辑详情」页提供规模记录详情查询
 *           与规模登记/更新提交。数据来源：aqu_farm（_major=201 / _minor=2 养殖场实体），
 *           与 ScaleList.js 使用同一实体与映射约定。
 *
 *           规模字段为 aqu_farm 上**四种设施类型**的面积与数量（与 ScaleList.js 的 SCALE_TYPES、
 *           与 cx_fld 的中文名一致）：
 *             浮排 float_area / float_count、沉排 sink_area / sink_count、
 *             延绳吊养 rope_area / rope_count、滩涂插柱 mudflat_area / mudflat_count，
 *           另有备注 remark。
 *           （旧版误用了 raft_area / raft_count —— 这两列在 cx_fld 里是 disporder=0、editable=0
 *             的遗留兼容列，文案为「浮筏面积（兼容）」，不是面向用户的登记口径。）
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getScaleEdit     - 按养殖场ID异步取得规模编辑详情
 * @method updateScaleEdit  - 异步提交规模登记/更新（回写四种类型的面积与数量、备注）
 * @method getEmptyScale    - 取得一条空白规模记录（新增模式默认值）
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 aqu_farm（201/2）；日期格式化改用 zhpub CxDateUtil
 * 26-10-13     毛健康      规模字段改用四种真实类型（浮排/沉排/延绳吊养/滩涂插柱），
 *                       弃用遗留兼容列 raft_area / raft_count
 */

const MAJOR = 201      // 业务主类型（养殖）
const MINOR_FARM = 2   // 养殖场实体 aqu_farm

/**
 * 规模类型定义（展示与提交顺序）：与 ScaleList.js 的 SCALE_TYPES、cx_fld 中文名一致
 */
const SCALE_TYPES = [
  { name: '浮排', areaCol: 'float_area', countCol: 'float_count' },
  { name: '沉排', areaCol: 'sink_area', countCol: 'sink_count' },
  { name: '延绳吊养', areaCol: 'rope_area', countCol: 'rope_count' },
  { name: '滩涂插柱', areaCol: 'mudflat_area', countCol: 'mudflat_count' }
]

/** 可写列（提交时按此拼接 cols） */
const WRITE_COLS = ['float_area', 'float_count', 'sink_area', 'sink_count',
  'rope_area', 'rope_count', 'mudflat_area', 'mudflat_count', 'remark', 'update_time']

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
 * 时间格式化（复用 zhpub CxDateUtil，内部为 dayjs）
 * @param {Date|String} v - 时间值
 * @returns {String} YYYY-MM-DD HH:mm
 */
function fmt(v)
{
  if (!v) return ''
  return uni.cxapp.CxDateUtil.formatDate(v, 'YYYY-MM-DD HH:mm')
}

/**
 * 数值安全转换
 * @param {*} v - 原值
 * @returns {Number} 数值，无效值返回 0
 */
function toNum(v)
{
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

/**
 * aqu_farm 行 → 规模编辑详情（键与库列名一致，直接喂给表单 attMap）
 * @param {Object} r - aqu_farm 行
 * @returns {Object} 规模编辑详情
 */
function mapFarm(r)
{
  const out = {
    id: r.id,
    farmId: r.id,
    farmName: r.farm_name || '',
    breed: r.variety || '',
    density: r.density == null ? '' : String(r.density),
    remark: r.remark || '',
    updateTime: fmt(r.update_time || r.create_time)
  }
  SCALE_TYPES.forEach(function (t)
  {
    out[t.areaCol] = toNum(r[t.areaCol])
    out[t.countCol] = toNum(r[t.countCol])
  })
  return out
}

/**
 * 按养殖场ID异步取得规模编辑详情
 * @param {Number|String} id - 养殖场ID
 * @returns {Promise<Object|null>} 规模记录详情，未找到返回 null
 */
function getScaleEdit(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows) { return rows.length ? mapFarm(rows[0]) : null })
    .catch(function (e)
    {
      console.error('查询养殖场规模失败:', e)
      return null
    })
}

/**
 * 异步提交规模登记/更新数据
 * @param {Object} data - 规模数据（id + 四种类型的面积/数量 + remark）
 * @returns {Promise<Boolean>} 是否保存成功
 */
function updateScaleEdit(data)
{
  const d = data || {}
  if (d.id == null)
  {
    return Promise.resolve(false)
  }
  const att = { id: d.id }
  SCALE_TYPES.forEach(function (t)
  {
    att[t.areaCol] = toNum(d[t.areaCol])
    att[t.countCol] = toNum(d[t.countCol])
  })
  att.remark = d.remark || ''
  att.update_time = uni.cxapp.CxDateUtil.getNow()

  return uni.cxapp.DataSvr.update(MAJOR, MINOR_FARM, att, WRITE_COLS.join(','), 1)
    .then(function (r) { return !!(r && (r.ret === 0 || r.id)) })
    .catch(function (e)
    {
      console.error('保存养殖场规模失败:', e)
      return false
    })
}

/**
 * 生成一条新的空白规模记录（新增模式默认数据）
 * @returns {Promise<Object>} 空白规模记录
 */
function getEmptyScale()
{
  const out = {
    id: 0,
    farmName: '',
    breed: '',
    density: '',
    remark: ''
  }
  SCALE_TYPES.forEach(function (t)
  {
    out[t.areaCol] = ''
    out[t.countCol] = ''
  })
  return Promise.resolve(out)
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getScaleEdit: getScaleEdit,
  getEmptyScale: getEmptyScale,
  updateScaleEdit: updateScaleEdit
})
