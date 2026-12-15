/**
 * PurifyList.js - 加工作业净化记录列表真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「净化记录」列表页提供净化批次记录与筛选/删除。
 *           数据来源：净化环节表 proc_step_purification（_major=301 / _minor=6），
 *           产品品名取加工批次主表 proc_processing_record（301/2）的 product_type。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getPurifyList       - 异步取得净化批次记录列表
 * @method filterPurify        - 按关键字/净化状态过滤净化批次记录
 * @method removePurify        - 异步删除指定净化批次记录
 * @method getPurifyStatusTag  - 取得净化状态对应的 ds-tag 配色类
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 proc_step_purification + proc_processing_record
 * 26-10-14     毛健康      去掉重复全量查询：新增 getPurifyList 只查一次（净化表 + 加工批次表各一遍），
 *                       filterPurify 改为对已加载列表做本地筛选（原来每次切状态/搜索都要重查两张表）
 */

const MAJOR = 301           // 业务主类型（加工）
const MINOR_PURIFY = 6      // 净化环节表 proc_step_purification
const MINOR_RECORD = 2      // 加工批次主表 proc_processing_record

/**
 * 净化状态（completion_status）对应的 ds-tag 配色
 */
const STATUS_TAGS = {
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
 * 净化行 + 批次产品 → 列表项
 * @param {Object} r - proc_step_purification 行
 * @param {Object} prodMap - 加工批次号 → 产品品名
 * @returns {Object} 列表项
 */
function mapRow(r, prodMap)
{
  return {
    id: r.id,
    no: r.batch_id || '',
    batch: r.batch_id || '',
    raw: r.material_batch_id || '',
    product: prodMap[r.batch_id] || '',
    method: r.purification_method || '',
    tStart: fmt(r.start_time),
    tEnd: fmt(r.end_time),
    start: fmt(r.start_time),
    end: fmt(r.end_time),
    temp: r.water_temp == null ? '' : String(r.water_temp),
    sal: r.salinity == null ? '' : String(r.salinity),
    ph: r.ph_value == null ? '' : String(r.ph_value),
    oper: r.operator || '',
    remark: r.remark || '',
    status: r.completion_status || '待录入'
  }
}

/**
 * 拉取净化记录（合并加工批次的产品品名）
 * @returns {Promise<Array>} 列表项数组
 */
function loadAll()
{
  return Promise.all([
    uni.cxapp.DataSvr.query(MAJOR, MINOR_PURIFY, { args: [['id', '>', 0, 'and']] }).then(toList),
    uni.cxapp.DataSvr.query(MAJOR, MINOR_RECORD, { args: [['id', '>', 0, 'and']] }).then(toList)
  ]).then(function (res)
  {
    const prodMap = {}
    ;(res[1] || []).forEach(function (b) { prodMap[b.batch_id] = b.product_type || '' })
    return (res[0] || []).map(function (r) { return mapRow(r, prodMap) })
  })
}

/**
 * 异步取得净化批次记录列表（**只查一次**，按关键字/状态筛选请用 filterPurify）
 * @returns {Promise<Array>} 净化批次记录列表
 */
function getPurifyList()
{
  return loadAll()
}

/**
 * 按关键字/净化状态过滤净化批次记录
 * **本地筛选**：直接过滤 getPurifyList() 已加载的数组，不再重复查库
 * @param {Array} list - 已加载的净化批次记录数组
 * @param {String} keyword - 搜索关键字（匹配批次号/产品/净化方式，可为空）
 * @param {String} status - 净化状态（可为空表示全部）
 * @returns {Array} 过滤后的净化批次记录列表
 */
function filterPurify(list, keyword, status)
{
  const kw = (keyword || '').trim().toLowerCase()
  return (list || []).filter(function (it)
  {
    const hitKw = !kw ||
      String(it.no).toLowerCase().indexOf(kw) > -1 ||
      String(it.product).toLowerCase().indexOf(kw) > -1 ||
      String(it.method).toLowerCase().indexOf(kw) > -1
    const hitStatus = !status || it.status === status
    return hitKw && hitStatus
  })
}

/**
 * 异步删除指定净化批次记录
 * @param {Number} id - 净化批次记录ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
function removePurify(id)
{
  return uni.cxapp.DataSvr.del(MAJOR, MINOR_PURIFY, id)
    .then(function () { return true })
    .catch(function (e)
    {
      console.error('删除净化记录失败:', e)
      return false
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getPurifyList: getPurifyList,
  filterPurify: filterPurify,
  removePurify: removePurify,
  getPurifyStatusTag: function (status) { return STATUS_TAGS[status] || 'gray' }
})
