/**
 * PurifyDetail.js - 净化记录详情真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「净化记录详情」页按ID查询单条净化记录。
 *           数据来源：proc_step_purification（_major=301 / _minor=6 净化环节表）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getPurifyDetailById - 按ID异步查询净化记录详情
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 proc_step_purification
 */

const MAJOR = 301           // 业务主类型（加工）
const MINOR_PURIFY = 6      // 净化环节表 proc_step_purification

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
 * 按ID异步查询净化记录详情
 * @param {Number|String} id - 净化记录ID
 * @returns {Promise<Object|null>} 详情对象，未找到返回 null
 */
function getPurifyDetailById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_PURIFY, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows)
    {
      if (!rows.length) return null
      const r = rows[0]
      return {
        id: r.id,
        batch: r.batch_id || '',
        raw: r.material_batch_id || '',
        method: r.purification_method || '',
        tstart: fmt(r.start_time),
        tend: fmt(r.end_time),
        temp: r.water_temp == null ? '' : String(r.water_temp),
        sal: r.salinity == null ? '' : String(r.salinity),
        ph: r.ph_value == null ? '' : String(r.ph_value),
        oper: r.operator || '',
        remark: r.remark || '',
        status: r.completion_status || '待录入'
      }
    })
    .catch(function (e)
    {
      console.error('查询净化详情失败:', e)
      return null
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getPurifyDetailById: getPurifyDetailById
})
