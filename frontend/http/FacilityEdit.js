/**
 * FacilityEdit.js - 养殖设施编辑数据接口（对接 aqu_facility_structure 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「养殖设施编辑」页提供按编号查询设施与更新设施记录。
 *           数据源为底层 aqu_facility_structure 实体（major=201, minor=4）。
 *
 *           字段口径：读写都用**数据库真实列**（列名取自字段配置表 cx_fld，99/5），
 *           前端不自己编写字段、不额外补充字段；更新时按 cx_fld 的列名白名单过滤，
 *           库里没有的键一律丢弃并告警，值按库配置转换（isnum/日期/必填默认值）。
 *           所属养殖场变更时，farm_id / sea_area_name 按所选养殖场重新取值（两列均为库真实列）。
 *
 *           ⚠️ 接口名不与 FacilityReg.js 重复，避免 uni.$g.api 同名互相覆盖：
 *             - 「表单字段配置 / 所属养殖场选项 / 新增设施」由 FacilityReg.js 唯一提供
 *               （getFacilityFormFields / getFacilityFarmOptions / addFacility），
 *               编辑页需要新增时请一并 import '../../http/FacilityReg.js'；
 *             - 本文件只提供编辑专属的查询与更新。
 *           接口一律通过 utils/ApiRegistry.js 的 registerApi 注册：同名覆盖会当场报错。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getFacilityById  - 按设施编号取设施记录（数据库行，键为库列名），编辑回填用
 * @method updateFacility   - 按设施编号更新设施记录（只写数据库真实列）
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_facility_structure）
 * 26-10-12     毛健康      类型/状态下拉改为 cx_fldvalue 字典驱动（复用 zhpub fldvalue 管理器），去掉硬编码选项与文本↔编码转换
 * 26-10-13     毛健康      toForm 的字段名对齐库列（type→facility_type、status→use_status），配合下拉改由底层按 tabname 自动取字典
 * 26-10-13     毛健康      新增 getFacilityFarmOptions：「所属养殖场」由文本框改为下拉（选项取 aqu_farm）
 * 26-10-13     毛健康      改为按数据库真实列读写；移除 addFacility / getFacilityFarmOptions 的重复定义
 *                       （统一由 FacilityReg.js 提供），消除 uni.$g.api 同名覆盖
 * 26-10-13     毛健康      接口注册改走 ApiRegistry.registerApi（同名注册当场报错）；
 *                       getFacilityById 直接返回数据库行（字段映射交给 utils/FacilityFields.js）；
 *                       下线 getFacilityTypeOptions / getFacilityStatusOptions（下拉选项由 cx_fldvalue 自动取）
 */

import { registerApi } from '../utils/ApiRegistry.js'
import {
  MAJOR,
  MINOR_FACILITY,
  resolveFarmCols,
  toFacilityCols
} from '../utils/FacilityFields.js'

/**
 * 按设施编号查询单条设施记录（直接返回数据库行，键为库列名）
 * @param {String|Number} no - 设施编号（facility_no）
 * @returns {Promise<Object|null>} 设施行数据，未找到返回 null
 */
function getFacilityById(no)
{
  if (no === null || no === undefined || String(no).trim() === '')
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FACILITY, {
    args: [['facility_no', '=', String(no), 'and']]
  })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : ((ret && ret.data) || [])
      return list.length ? list[0] : null
    })
    .catch(function (e)
    {
      console.error('查询养殖设施失败:', no, e)
      return null
    })
}

/**
 * 按设施编号更新设施记录（真实库更新）
 * 只提交 cx_fld 里登记过的真实列；所属养殖场变更时同步刷新 farm_id / sea_area_name
 * @param {String|Number} no - 设施编号（facility_no）
 * @param {Object} data - 更新的设施数据（键为库列名）
 * @returns {Promise<Object|null>} 更新后的记录，未找到或失败返回 null
 */
function updateFacility(no, data)
{
  const d = data || {}
  return getFacilityById(no).then(function (row)
  {
    if (!row)
    {
      console.warn('未找到要更新的养殖设施:', no)
      return null
    }
    // 表单未带设施编号时用定位键补齐（编辑态该列只读）
    const form = Object.assign({}, d, { facility_no: d.facility_no || row.facility_no })
    return resolveFarmCols(form)
      .then(function (merged)
      {
        return toFacilityCols(merged, { clearEmpty: true })
      })
      .then(function (cols)
      {
        // 合并到原行，避免更新部分字段时清空其它列
        return uni.cxapp.DataSvr.update(MAJOR, MINOR_FACILITY, Object.assign({}, row, cols))
          .then(function () { return Object.assign({}, cols, { id: row.id }) })
      })
  })
    .catch(function (e)
    {
      console.error('更新养殖设施失败:', no, e)
      return null
    })
}

/* 注册到 uni.$g.api，供页面统一调用（同名冲突会当场报错） */
registerApi('FacilityEdit', {
  getFacilityById: getFacilityById,
  updateFacility: updateFacility
})
