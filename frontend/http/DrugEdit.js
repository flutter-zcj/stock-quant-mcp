/**
 * DrugEdit.js - 用药记录编辑真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「用药记录编辑」页（drugEdit.vue）提供
 *           按 id 查询单条用药记录与更新用药记录。数据源为底层真实实体
 *           aqu_medication_record（major=201, minor=10），
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 *
 *           ⚠️ 「新增用药记录」由 DrugAdd.js 统一提供（addDrug），本文件不再重复定义，
 *           否则两个文件同名注册到同一个 uni.$g.api 会互相覆盖。
 *           drugEdit.vue 需新增时额外 import '../../http/DrugAdd.js'。
 *
 *           表单字段的「有哪些、怎么填」一律由页面按 cx_fld（99/5）决定（见 utils/DbFields.js）；
 *           本文件只负责按「键即库列名」的口径读写 aqu_medication_record。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getDrugById - 按 id 异步查询单条用药记录（编辑回填）
 * @method updateDrug  - 按 id 异步更新用药记录
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 aqu_medication_record(201/10)；「用法」无对应列，去掉
 * 26-10-13     毛健康      改为按数据库真实列名读写；移除 addDrug 的重复定义（统一由 DrugAdd.js 提供）
 * 26-10-14     毛健康      字段配置改由页面按 cx_fld 决定：getDrugById 直接返回库中原始行（删掉写死 10 列的
 *                       行映射与日期格式化），toCols 改为浅拷贝（页面侧已产出「键即库列名」的对象）
 */

const MAJOR = 201            // 业务主类型（养殖）
const MINOR_MEDICATION = 10  // 用药记录实体 aqu_medication_record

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
 * 按 id 异步查询单条用药记录（编辑回填）
 * 返回**库中的原始行**：回填哪些列、怎么格式化由页面按字段配置（cx_fld）决定
 * @param {Number|String} id - 用药记录 id
 * @returns {Promise<Object|null>} 匹配的记录行（键为库列名），未找到返回 null
 */
function getDrugById(id)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_MEDICATION, { args: [['id', '=', id, 'and']] })
    .then(toList)
    .then(function (rows)
    {
      return rows.length ? rows[0] : null
    })
    .catch(function (e) { console.error('查询用药记录失败:', e); return null })
}

/**
 * 表单对象 → aqu_medication_record 列
 * 页面侧已按字段配置（cx_fld）产出「键即库列名」的对象（只含表单里出现过的键，避免清空其它列），
 * 这里只做浅拷贝
 * @param {Object} d - 表单数据（键为库列名）
 * @returns {Object} 列属性对象
 */
function toCols(d)
{
  return Object.assign({}, d || {})
}

/**
 * 按 id 异步更新指定用药记录
 * @param {Number|String} id - 用药记录 id
 * @param {Object} data - 更新的用药数据（键为库列名）
 * @returns {Promise<Object|null>} 更新后的记录，未找到返回 null
 */
function updateDrug(id, data)
{
  const cols = toCols(data || {})
  const att = Object.assign({ id: id }, cols)
  const colNames = Object.keys(cols).join(',')
  if (!colNames) return Promise.resolve(null)
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_MEDICATION, att, colNames, 1)
    .then(function () { return Object.assign({}, data, { id: id }) })
    .catch(function (e) { console.error('更新用药记录失败:', e); return null })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getDrugById: getDrugById,
  updateDrug: updateDrug
})
