/**
 * DbFields.js - 表单字段「数据库驱动」通用工具
 * 功能说明：
 *   1）表单的**字段集合与全部配置**一律取自数据库字段配置表 cx_fld（99/5，经 zhpub FldManager
 *      的 queryFldListAuto 读取）：
 *        列名(colname) / 中文名(namec) / 显示类型(disptype) / 顺序(disporder) /
 *        是否必填(nullable) / 是否可编辑(editable、newedit) / 是否数字(isnum) / 默认值(defval)。
 *      页面**不再手写字段表、不再写死 nullable 与必填文案**——要增减表单字段或改必填，
 *      改库配置即可（disporder=0 的列不进表单，disporder>0 的列全部进表单）。
 *   2）只对「库配置无法表达」的少量情况做覆盖，且一律由页面显式传入并写明理由：
 *        - 跨表/运行时选项源：选项不在 cx_fldvalue 里（如批次、设施是运行时查出来的），
 *          页面用 utils/CxFldValue.js 的 registerFldValues 注册到**页面级虚拟表名**上，
 *          再在本工具里把该字段的 tabname 指向该虚拟表名（不改字段名、不改必填）；
 *        - 移动端专属控件（如手写签名 DISP_SIGN）：库配置只有文本类型可选时按业务需要覆盖。
 *   3）写入只取字段集合里的真实列：不在 cx_fld 里登记过的键一律丢弃并告警，避免前端自造字段入库。
 *   4）空值不臆造成 0——有库默认值就用库默认值，可空列编辑态清空则显式置 null，其余不提交。
 *   5）**数值列（isnum=1）的空值一律不提交该列**：服务端 DataSvr 会把属性值文本化后再按列类型
 *      转型，JS null 会变成字面量 "null"，numeric / bigint / int 列继而执行
 *      Double.parseDouble("null") → NumberFormatException: For input string: "null"
 *      （即「位置打卡提交失败」的线上报错）。故空值不写键，避免既报错又把「没填」静默写成 0。
 * 研发时间：2026/10/14
 * 研发人员：毛健康
 *
 * 修改记录:
 * 26/10/15     毛健康      修复数值列空值处理（位置打卡提交报 NumberFormatException: For input
 *                       string: "null"）：coerce 对 isnum=1 的空值由 Number('')=0 改为返回 null；
 *                       toCols 对数值列空值整列不提交（原 clearEmpty 会提交 null → 服务端文本
 *                       化成 "null" → parseDouble 报错）；新增 isEmptyValue 供外部复用。
 * 26/10/15     毛健康      dateStr/timeStr 改调底层 CxDateUtil.formatDate，去除本地重复格式化实现。
 *
 * 方法说明：
 * @method queryFormFields   - 异步取某表的表单字段配置（来自 cx_fld；支持 hide/patch 少量覆盖）
 * @method buildAttMap       - 按字段配置生成空表单（新增用，值取库默认值）
 * @method toFormValues      - 数据库行 → 表单值（只取字段配置里的真实列，按库配置格式化）
 * @method toCols            - 表单值 → 可提交的数据库真实列（白名单 + 按库配置转型）
 * @method isEmptyValue      - 值是否为空（null / undefined / 空串）
 * @method requiredFields    - 从字段配置里挑出「必填且可编辑」的字段
 * @method validateRequired  - 按字段配置校验必填，返回第一个未通过的字段（全部通过返回 null）
 * @method toastRequired     - 按字段配置弹出必填提示（下拉类提示「请选择」，其余「请填写」）
 */

/** 系统列 / 主键列：属于数据库维护，不作为业务表单字段 */
export const SYSTEM_COLS = ['id', 'create_time', 'update_time', 'create_by', 'update_by', 'created_at', 'updated_at']

/**
 * cx2-fld 实际能渲染的显示类型
 * （与 zhpub_com 的 cx2-fld.vue 分支一一对应：文本/下拉/日期/富文本/邮戳/可输入下拉/单选/多选/
 *   开关/取色/签名/拍照/录音/视频/字典平铺；其余类型移动端无对应控件）
 */
const RENDERABLE_DISP = [
  1,              // DISP_TEXTBOX   文本
  2,              // DISP_LIST      下拉
  3,              // DISP_DATE      日期
  4,              // DISP_RICHTEXT  富文本（多行）
  5,              // DISP_TIMESTAMP 邮戳
  6,              // DISP_DROPDOWN  可输入下拉
  12,             // DISP_TIME      时间
  13,             // DISP_DATEYEAR  年
  14,             // DISP_YEARMONTH 年月
  21,             // DISP_MULTISEL  多选
  22,             // DISP_RADIO     单选
  23,             // DISP_SWITCH    开关
  25,             // DISP_SELCOLOR  取色
  30,             // DISP_SIGN      手写签名
  32, 61,         // 拍照 / 历史图片
  34, 64,         // 录音 / 历史语音
  35, 63,         // 视频 / 历史视频
  72              // DISP_DICT      字典平铺
]

/**
 * 解析库里的默认值（支持 {today} / {now} / {_userId} 等表达式）
 * @param {*} defval - cx_fld.defval
 * @returns {*} 解析后的默认值
 */
export function parseDefval(defval)
{
  if (defval === null || defval === undefined || defval === '')
  {
    return ''
  }
  const mgr = uni.cxapp && uni.cxapp.fld
  if (mgr && typeof mgr.parseDefval === 'function')
  {
    return mgr.parseDefval(defval)
  }
  return defval
}

/**
 * 时间值 → YYYY-MM-DD（复用 zhpub CxDateUtil.formatDate）
 * @param {Date|String} v - 时间值
 * @returns {String} 日期串，无效值原样返回
 */
export function dateStr(v)
{
  if (v === null || v === undefined || v === '') return ''
  const util = uni.cxapp && uni.cxapp.CxDateUtil
  if (util && typeof util.formatDate === 'function')
  {
    const s = util.formatDate(v, 'YYYY-MM-DD')
    return (s && s !== 'Invalid Date') ? s : String(v)
  }
  return String(v)
}

/**
 * 时间值 → YYYY-MM-DD HH:mm:ss（复用 zhpub CxDateUtil.formatDate）
 * @param {Date|String} v - 时间值
 * @returns {String} 时间串，无效值原样返回
 */
export function timeStr(v)
{
  if (v === null || v === undefined || v === '') return ''
  const util = uni.cxapp && uni.cxapp.CxDateUtil
  if (util && typeof util.formatDate === 'function')
  {
    const s = util.formatDate(v, 'YYYY-MM-DD HH:mm:ss')
    return (s && s !== 'Invalid Date') ? s : String(v)
  }
  return String(v)
}

/**
 * 判断值是否「空」（null / undefined / 空串）
 * @param {*} v - 待判定值
 * @returns {Boolean} 是否为空
 */
export function isEmptyValue(v)
{
  return v === null || v === undefined || String(v).trim() === ''
}

/**
 * 按库配置把单个值转成入库值
 * ⚠️ 数值列（isnum=1）的空值**一律返回 null**，绝不返回 0：
 *    原先 `Number('') === 0` 会把「没填」静默写成 0，与库默认/空值语义不符。
 * @param {Object} fld - 字段配置
 * @param {*} value - 原始值
 * @returns {*} 转换后的值
 */
export function coerce(fld, value)
{
  const C = uni.cxapp.CxConst
  if (Number(fld.isnum) === 1)
  {
    if (isEmptyValue(value))
    {
      return null
    }
    const n = Number(value)
    return isNaN(n) ? null : n
  }
  if (Number(fld.disptype) === C.DISP_DATE)
  {
    return dateStr(value)
  }
  if (Number(fld.disptype) === C.DISP_TIMESTAMP)
  {
    return timeStr(value)
  }
  return String(value).trim()
}

/**
 * 按库配置规范化单个字段（只做「渲染无关」的统一，不改变库里的字段集合与必填）
 * @param {Object} src - cx_fld 行
 * @param {String} tabname - 表名
 * @returns {Object} 规范化后的字段对象
 */
function normalize(src, tabname)
{
  const C = uni.cxapp.CxConst
  const f = Object.assign({}, src)
  f.tabname = f.tabname || tabname
  const dt = Number(f.disptype)
  // 渲染不了的类型，以及需要额外取值来源的「值按钮(7)/动态选择(9)」，统一按文本框渲染，避免出现空白字段
  if (RENDERABLE_DISP.indexOf(dt) === -1 || dt === C.DISP_VALBUTTON || dt === C.DISP_SELDYNA)
  {
    f.disptype = C.DISP_TEXTBOX
  }
  f.nullable = Number(f.nullable) === 0 ? 0 : 1
  f.editable = Number(f.editable) === 1 ? 1 : 0
  return f
}

/**
 * 异步取某表的表单字段配置（一律来自数据库字段配置表 cx_fld）
 * @param {String} tabname - 表名（cx_fld.tabname）
 * @param {Object} [options] - 可选参数
 * @param {Array}  [options.hide] - 需要从表单里剔除的列（仅用于「该列已在本页别处展示」等必要场景）
 * @param {Boolean}[options.removeOrder0=true] - 是否剔除 disporder=0 的列（=非表单列）
 * @param {Array}  [options.keep] - 只保留这些列（按数组顺序），用于「本表主表单不放这些列、
 *                                  但本页是专用子表单」的场景（如 aqu_farm 的规模列 disporder=0）；
 *                                  名称/类型/必填等配置仍全部取自 cx_fld，仅列集合由页面指定
 * @param {Function}[options.patch] - 对单个字段做覆盖：patch(fld, options) → 返回新字段或 undefined（保持原样）
 * @returns {Promise<Array>} cx2-form 字段配置数组
 */
export function queryFormFields(tabname, options)
{
  const opts = options || {}
  const hide = opts.hide || []
  const keep = opts.keep || null
  // keep 指定时要取回 disporder=0 的列再过滤，故不做 removeOrder0
  const removeOrder0 = keep ? false : (opts.removeOrder0 === false ? false : true)
  const mgr = uni.cxapp && uni.cxapp.fld
  if (!mgr || typeof mgr.queryFldListAuto !== 'function')
  {
    console.error('字段配置读取失败：uni.cxapp.fld.queryFldListAuto 不可用（tabname=' + tabname + '）')
    return Promise.resolve([])
  }
  return mgr.queryFldListAuto({ tabname: tabname, order: true, removeOrder0: removeOrder0 })
    .then(function (list)
    {
      const out = []
      ;(list || []).forEach(function (src)
      {
        if (SYSTEM_COLS.indexOf(src.colname) > -1) return
        if (hide.indexOf(src.colname) > -1) return
        if (keep && keep.indexOf(src.colname) === -1) return
        const f = normalize(src, tabname)
        // keep 指定的列原文 disporder=0，而 cx2-fld 用 disporder>0 判断是否渲染，
        // 故按 keep 数组顺序补上顺序号（字段的中文名/类型/必填等仍全部来自库配置）
        if (keep)
        {
          f.disporder = keep.indexOf(src.colname) + 1
        }
        if (typeof opts.patch === 'function')
        {
          const r = opts.patch(f, opts)
          out.push(r === undefined ? f : r)
          return
        }
        out.push(f)
      })
      // keep 指定顺序即表单顺序（这些列多为 disporder=0，库顺序无意义）
      if (keep)
      {
        out.sort(function (a, b) { return keep.indexOf(a.colname) - keep.indexOf(b.colname) })
      }
      return out
    })
    .catch(function (e)
    {
      console.error('读取字段配置失败:', tabname, e)
      return []
    })
}

/**
 * 按字段配置生成空表单（新增用）：键=数据库真实列，值取库配置的默认值
 * @param {Array} fields - queryFormFields 的返回值
 * @returns {Object} 空表单对象
 */
export function buildAttMap(fields)
{
  const C = uni.cxapp.CxConst
  const map = {}
  ;(fields || []).forEach(function (fld)
  {
    if (fld.defval === null || fld.defval === undefined || fld.defval === '')
    {
      map[fld.colname] = ''
      return
    }
    const v = parseDefval(fld.defval)
    const dt = Number(fld.disptype)
    if (Number(fld.isnum) === 1)
    {
      map[fld.colname] = (Number(v) || 0)
    }
    else if (dt === C.DISP_DATE)
    {
      map[fld.colname] = dateStr(v)
    }
    else if (dt === C.DISP_TIMESTAMP)
    {
      map[fld.colname] = timeStr(v)
    }
    else
    {
      map[fld.colname] = v
    }
  })
  return map
}

/**
 * 数据库行 → 表单值（只取字段配置里的真实列，按库配置格式化）
 * @param {Object} row - 数据库行数据
 * @param {Array} fields - queryFormFields 的返回值
 * @returns {Object} 表单值对象
 */
export function toFormValues(row, fields)
{
  const C = uni.cxapp.CxConst
  const map = {}
  ;(fields || []).forEach(function (fld)
  {
    const v = (row || {})[fld.colname]
    if (v === null || v === undefined)
    {
      map[fld.colname] = ''
      return
    }
    const dt = Number(fld.disptype)
    if (dt === C.DISP_DATE)
    {
      map[fld.colname] = dateStr(v)
    }
    else if (dt === C.DISP_TIMESTAMP)
    {
      map[fld.colname] = timeStr(v)
    }
    else
    {
      map[fld.colname] = v
    }
  })
  return map
}

/**
 * 表单值 → 可提交的数据库真实列
 * 规则：不在字段配置里的键一律丢弃（前端不得自行补充字段）；
 *      空值——有库默认值用库默认值；**数值列（isnum=1）的空值一律不提交**；
 *      其余可空列且 clearEmpty 时显式置 null（清空语义）
 *
 * ⚠️ 为什么数值列空值不提交「null」：服务端 DataSvr 的 insertNoId / update 会把属性值
 *    文本化后再按列类型转型，JS `null` 会被字符串化为字面量 `"null"`，numeric / int 列
 *    随后执行 Double.parseDouble("null") → NumberFormatException: For input string: "null"
 *    （即「位置打卡提交失败」的线上报错）。故数值列的空值**整列不提交**，
 *    新增时落库为库默认 / NULL，更新时保留原值——避免把「没填」写成 0、也避免服务端抛错。
 * @param {Object} data - 表单值（键为库列名）
 * @param {Array} fields - queryFormFields 的返回值
 * @param {Object} [options] - { clearEmpty: 是否把可空列的空值提交为 null（编辑保存用） }
 * @returns {Object} 列属性对象
 */
export function toCols(data, fields, options)
{
  const opts = options || {}
  const reg = {}
  ;(fields || []).forEach(function (fld) { reg[fld.colname] = fld })

  const d = data || {}
  return Object.keys(d).reduce(function (cols, key)
  {
    const fld = reg[key]
    if (!fld)
    {
      // 不在字段配置里：只告警、不提交（避免前端自造字段写进库）
      console.warn('已忽略非表单字段:', key)
      return cols
    }
    const raw = d[key]
    const empty = raw === null || raw === undefined || String(raw).trim() === ''
    const isNum = Number(fld.isnum) === 1

    if (empty)
    {
      // 数值列的空值：整列不提交（服务端对 null 会字符串化为 "null" → parseDouble 报错）
      if (isNum)
      {
        return cols
      }
      if (fld.defval !== null && fld.defval !== undefined && fld.defval !== '')
      {
        cols[key] = coerce(fld, parseDefval(fld.defval))
      }
      else if (opts.clearEmpty && Number(fld.nullable) === 1)
      {
        cols[key] = null
      }
      return cols
    }

    cols[key] = coerce(fld, raw)
    return cols
  }, {})
}

/**
 * 从字段配置里挑出「必填且可编辑」的字段
 * 只读列（editable=0）不参与必填拦截，避免页面上根本填不了的列挡住提交
 * @param {Array} fields - queryFormFields 的返回值
 * @returns {Array} 必填字段数组
 */
export function requiredFields(fields)
{
  return (fields || []).filter(function (fld)
  {
    return Number(fld.nullable) === 0 && Number(fld.editable) === 1
  })
}

/**
 * 按字段配置校验必填
 * 说明：只查「字段配置里登记过的列」，页面上不存在的列不参与校验
 * @param {Array} fields - queryFormFields 的返回值
 * @param {Object} data - 表单值
 * @returns {Object|null} 第一个未通过的字段配置；全部通过返回 null
 */
export function validateRequired(fields, data)
{
  const req = requiredFields(fields)
  const d = data || {}
  for (let i = 0; i < req.length; i++)
  {
    const fld = req[i]
    const v = d[fld.colname]
    if (v === null || v === undefined || String(v).trim() === '')
    {
      return fld
    }
  }
  return null
}

/**
 * 按字段配置弹出必填提示
 * @param {Object} fld - 未通过的字段配置
 */
export function toastRequired(fld)
{
  const C = uni.cxapp.CxConst
  const dt = Number(fld.disptype)
  const verb = (dt === C.DISP_LIST || dt === C.DISP_DROPDOWN || dt === C.DISP_RADIO || dt === C.DISP_MULTISEL) ? '请选择' : '请填写'
  uni.showToast({ title: verb + (fld.namec || fld.colname), icon: 'none' })
}

export default {
  SYSTEM_COLS: SYSTEM_COLS,
  parseDefval: parseDefval,
  dateStr: dateStr,
  timeStr: timeStr,
  coerce: coerce,
  isEmptyValue: isEmptyValue,
  queryFormFields: queryFormFields,
  buildAttMap: buildAttMap,
  toFormValues: toFormValues,
  toCols: toCols,
  requiredFields: requiredFields,
  validateRequired: validateRequired,
  toastRequired: toastRequired
}
