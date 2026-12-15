/**
 * CxFldValue.js - 底层属性表单（cx2-form / cx2-fld）下拉字典的注册工具
 *
 * 背景（踩坑说明）：
 *   底层 cx2-fld 渲染下拉类字段（DISP_LIST / DISP_DROPDOWN / DISP_RADIO / DISP_SWITCH / DISP_MULTISEL）时，
 *   选项**只**来自：
 *       uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: fld.tabname, colname: fld.colname })
 *   并且在 initializeSelectList() 里会**无条件**执行 internalFld.options = [] —— 也就是说：
 *   页面直接在字段配置里传 options 是**无效的**（会被组件重置为空）。
 *
 * 因此正确的做法有两条：
 *   1）字段的 colname 与数据库列名一致、且 cx_fldvalue 里已配置该字典
 *      → 只需在字段上补 tabname（+ 正确 colname），组件会自己取，页面不用管选项。**首选**。
 *   2）字段的 colname 与库列不一致，或选项不是数据库字典（由页面运行时查询得到，如「可关联批次」「药品名称」）
 *      → 先用 registerFldValues() 把选项注册进本地字典缓存，再在字段上写 tabname。
 *
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 修改时间       人员        说明
 * 26-10-15       毛健康      registerFldValues 改调底层 fldvalue.addCustomFldValue（键映射 + 去重 + 入缓存均由底层完成）
 */

/**
 * 把页面自备的下拉选项注册进底层字典缓存（供 cx2-form 的 DISP_LIST 等按 tabname + colname 取用）
 *
 * 说明：注册是写进运行时内存缓存，不落库（底层 uni.cxapp.fldvalue.addCustomFldValue 完成
 *      「键映射 + 按 tabname/colname/dbvalue 去重 + 写入缓存」）。以 tabname + colname + dbvalue 去重，
 *      重复注册不会产生重复项。注册后 queryFldValueListAuto 会认为该 tabname「已有数据」而不再发起网络请求。
 *
 * @param {String} tabname - 字典表名（可与真实表同名，也可用页面级自定义名，如 'seed_edit_form'）
 * @param {String} colname - 列名（必须与字段配置里的 colname 完全一致）
 * @param {Array} options - 选项数组，元素为 {value, text} 或 {dbvalue, dispc}，也支持纯值数组
 * @returns {Number} 实际注册的选项条数（未注册返回 0）
 */
export function registerFldValues(tabname, colname, options)
{
  if (!tabname || !colname) return 0
  const mgr = uni.cxapp && uni.cxapp.fldvalue
  if (!mgr || typeof mgr.addCustomFldValue !== 'function') return 0

  // 归一为底层 addCustomFldValue 需要的键（{dbvalue, dispc, disporder}），兼容 {value,text} / {dbvalue,dispc} / 纯值
  const list = (options || []).map(function (o, i)
  {
    const isObj = o !== null && typeof o === 'object'
    const value = isObj ? (o.value !== undefined ? o.value : o.dbvalue) : o
    const text = isObj ? (o.text || o.dispc || value) : o
    return {
      dbvalue: value,
      dispc: text,
      disporder: isObj && o.disporder !== undefined ? o.disporder : i
    }
  }).filter(function (it) { return it.dbvalue !== null && it.dbvalue !== undefined && it.dbvalue !== '' })

  if (!list.length) return 0
  try
  {
    mgr.addCustomFldValue(list, tabname, colname, { dbvalue: 'dbvalue', dispc: 'dispc' })
    return list.length
  }
  catch (e)
  {
    console.error('注册下拉字典值失败:', tabname + '.' + colname, e)
    return 0
  }
}

/**
 * 把数据库里已有的字典（srcColname）以另一个列名（dstColname）再注册一份
 * 用于「表单 colname 与库列名不一致」的过渡场景：数据仍来自 cx_fldvalue，只是换个键名给组件用
 * @param {String} tabname - 真实表名
 * @param {String} srcColname - 库中列名（如 current_stage）
 * @param {String} dstColname - 表单字段名（如 stage）
 * @returns {Promise<Number>} 注册的选项条数
 */
export async function aliasFldValues(tabname, srcColname, dstColname)
{
  if (!uni.cxapp || !uni.cxapp.fldvalue) return 0
  try
  {
    const list = await uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: tabname, colname: srcColname, order: true })
    return registerFldValues(tabname, dstColname, list || [])
  }
  catch (e)
  {
    console.error('注册字典别名失败:', tabname + '.' + srcColname + ' -> ' + dstColname, e)
    return 0
  }
}

export default { registerFldValues, aliasFldValues }
