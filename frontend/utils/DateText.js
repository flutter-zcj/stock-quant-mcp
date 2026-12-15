/**
 * DateText.js - 日期文本格式化工具（薄封装 zhpub 底层 CxDateUtil）
 * 功能说明：把数据库/服务返回的日期值统一格式化为「YYYY-MM-DD」文本。
 *           格式化本身由底层 **uni.cxapp.CxDateUtil.formatDate(v, 'YYYY-MM-DD')** 提供（内部 dayjs），
 *           本文件只做一层**空值/非法值防护**：空值或 dayjs 解析失败（返回 'Invalid Date'）时返回空串。
 *           之所以要这层防护：dayjs 对 null/'' 会输出 "Invalid Date"，
 *           而各页面此前直接写 `String(v).slice(0, 10)`，当服务端把日期列返回为 Date 对象
 *           （或 ISO 串带时区）时会输出 "Sun Sep 20 2026" 之类的非预期文本。
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method toDateText - 日期值 → YYYY-MM-DD（空值返回空串）
 *
 * 修改时间       人员        说明
 * 26-10-15       毛健康      格式化改由底层 uni.cxapp.CxDateUtil.formatDate 提供，去除本地重复实现
 */

/**
 * 日期值 → YYYY-MM-DD
 * @param {Date|String|Number} v - 日期值（Date 对象 / ISO 串 / 'YYYY-MM-DD' 串）
 * @returns {String} YYYY-MM-DD；空值或无法识别返回空串
 */
export function toDateText(v)
{
  if (v === null || v === undefined || v === '')
  {
    return ''
  }
  const util = uni.cxapp && uni.cxapp.CxDateUtil
  if (!util || typeof util.formatDate !== 'function')
  {
    return ''
  }
  const s = util.formatDate(v, 'YYYY-MM-DD')
  // dayjs 对无法解析的值返回 'Invalid Date'，此处统一收敛为空串
  return (s && s !== 'Invalid Date') ? s : ''
}

export default { toDateText }
