/**
 * FacilityReg.js - 养殖设施登记（新增）数据接口（对接 aqu_facility_structure 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「养殖设施登记」页提供表单字段配置、
 *           「所属养殖场」下拉选项与新增设施记录。数据源为底层真实实体：
 *             - aqu_facility_structure (major=201, minor=4) 养殖设施
 *             - aqu_farm               (major=201, minor=2) 养殖场（所属养殖场下拉）
 *
 *           字段口径：**表单字段一律来自数据库字段配置表 cx_fld（99/5）**，
 *           列名/中文名/展示类型/顺序/是否必填/默认值全部按库配置，前端不自己编写、
 *           不额外补充字段（库里没有的列不会出现在表单上）；仅对「特殊处理的字段」做覆盖：
 *             - farm_name 所属养殖场 → 改为可选的下拉（选项来自 aqu_farm）；见 utils/FacilityFields.js
 *             - facility_type 设施类型 → 库 params 声明为 PC 端自定义组件，移动端按库字典渲染下拉
 *           提交时同样只写数据库真实列（未登记的键丢弃并告警），类型按库配置转换。
 *
 *           本文件是「设施新增」与「设施表单公共数据」的唯一提供方：
 *           getFacilityFormFields / getFacilityFarmOptions / addFacility 只在此处定义，
 *           FacilityEdit.js 不再重复定义（否则两个文件同名注册到同一个 uni.$g.api 会互相覆盖——
 *           这正是本次修复的问题）。编辑页 facilityEdit.vue 需新增时引入本文件即可。
 *
 *           接口一律通过 utils/ApiRegistry.js 的 registerApi 注册：同名覆盖会当场报错。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getFacilityFormFields   - 取设施表单字段配置（来自 cx_fld；标识登记/编辑态）
 * @method getFacilityFarmOptions  - 取「所属养殖场」下拉选项（aqu_farm，当前养殖场在前）
 * @method addFacility             - 新增养殖设施记录（只写数据库真实列，并挂靠 farm_id/sea_area_name）
 *
 * 修改记录:
 * 26-09-15     毛健康      初始创建（对接 aqu_facility_structure）
 * 26-10-12     毛健康      类型/状态下拉改为 cx_fldvalue 字典驱动（复用 zhpub fldvalue 管理器），去掉硬编码选项
 * 26-10-13     毛健康      新增 getFacilityFarmOptions：「所属养殖场」由文本框改为下拉（选项取 aqu_farm）
 * 26-10-13     毛健康      改为按数据库真实列读写；去掉无对应列的 remark
 * 26-10-13     毛健康      接口注册改走 ApiRegistry.registerApi（同名注册当场报错）；
 *                       getRegOptions 下线——下拉选项与默认值改由 cx_fld / cx_fldvalue 驱动
 * 26-10-13     毛健康      表单字段改为完全由 cx_fld 驱动（getFacilityFormFields 取代页面硬编码字段表）；
 *                       新增时按 farm_name 反查补 farm_id / sea_area_name（两列均为库真实列）
 */

import { registerApi } from '../utils/ApiRegistry.js'
import {
  MAJOR,
  MINOR_FACILITY,
  FACILITY_TABNAME,
  queryFacilityFields,
  queryFacilityFarmOptions,
  resolveFarmCols,
  toFacilityCols
} from '../utils/FacilityFields.js'

/**
 * 取设施表单字段配置（来自数据库字段配置表 cx_fld）
 * @param {Boolean} [isEdit=false] - 是否编辑态（编辑态设施编号只读）
 * @returns {Promise<Array>} cx2-form 字段配置数组
 */
function getFacilityFormFields(isEdit)
{
  return queryFacilityFields(!!isEdit)
}

/**
 * 取「所属养殖场」下拉选项（aqu_farm 的 farm_name，当前养殖场排在最前）
 * @returns {Promise<Array>} 选项数组（{value,text,farm_id,sea_area_name,culture_type}）
 */
function getFacilityFarmOptions()
{
  return queryFacilityFarmOptions()
}

/**
 * 新增养殖设施记录（真实库插入）
 * 只提交 cx_fld 里登记过的真实列；并按所属养殖场补 farm_id / sea_area_name
 * @param {Object} data - 设施数据（键为库列名）
 * @returns {Promise<Object|null>} 新增后的设施记录，失败返回 null
 */
function addFacility(data)
{
  const d = data || {}
  return resolveFarmCols(d)
    .then(function (merged)
    {
      return toFacilityCols(merged)
    })
    .then(function (cols)
    {
      return uni.cxapp.DataSvr.add(MAJOR, MINOR_FACILITY, cols)
        .then(function (ret)
        {
          if (!ret || ret.id === undefined || ret.id === null)
          {
            console.error('新增养殖设施失败：服务未返回记录 id', FACILITY_TABNAME, ret)
            return null
          }
          return Object.assign({}, cols, { id: ret.id })
        })
    })
    .catch(function (e)
    {
      console.error('新增养殖设施失败:', e)
      return null
    })
}

/* 注册到 uni.$g.api，供页面统一调用（同名冲突会当场报错） */
registerApi('FacilityReg', {
  getFacilityFormFields: getFacilityFormFields,
  getFacilityFarmOptions: getFacilityFarmOptions,
  addFacility: addFacility
})
