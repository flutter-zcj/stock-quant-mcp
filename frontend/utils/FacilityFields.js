/**
 * FacilityFields.js - 养殖设施（aqu_facility_structure）字段与列的「数据库驱动」工具
 * 功能说明：
 *   1）表单字段一律取自**数据库字段配置表 cx_fld（99/5）**，字段集合/中文名/顺序/显示类型/
 *      是否必填(nullable)/是否可编辑**全部按库配置**，前端**不自己编写字段列表、不额外补充字段**。
 *      通用读取逻辑统一收敛在 utils/DbFields.js（本文件只保留设施专有的少量覆盖与养殖场挂靠）。
 *      库里 disporder=0 的列（关联键、二维码、系统列等）不进入表单，但仍可作为查询/写入的真实列。
 *   2）只对「特殊处理的字段」做覆盖（只改展示形态或可编辑性，不新增、不改名）：
 *      - farm_name 所属养殖场：库配置是「文本 + 不可编辑」，移动端必须选场才能绑定 farm_id，
 *        故改为下拉并放开编辑；选项来自 aqu_farm（不是 cx_fldvalue 字典，
 *        由页面用 registerFldValues 注册到页面级字典表名上）。
 *      - facility_type 设施类型：库 params 里声明为 FarmBoundSelect（PC 端自定义组件，移动端没有），
 *        移动端按 cx_fldvalue 里同表同列的字典渲染成普通下拉。
 *      - facility_no 设施编号：编辑态该列是查询定位键，置为只读。
 *   3）写入只取数据库真实列：提交前按 cx_fld 的列名白名单过滤，库里没有的键一律丢弃并告警；
 *      值按库配置转换（isnum→数字、disptype=日期→YYYY-MM-DD）；
 *      空值不臆造成 0——有库默认值就用库默认值，可空列编辑态清空则显式置 null，其余不提交。
 *   4）所属养殖场是设施的挂靠关系：按 farm_name 反查 aqu_farm 补 farm_id / sea_area_name
 *      （两列都是库里的真实列；海域由养殖场透传，与 PC 端设施台账口径一致；
 *      不补 farm_id 的话新建设施在按 farm_id 过滤的列表页里看不到）。
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method queryFacilityFields      - 取表单字段配置（来自 cx_fld；含特殊处理字段的覆盖）
 * @method buildFacilityAttMap      - 按字段配置生成空表单（键=数据库真实列，值取库默认值）
 * @method toFacilityForm          - 数据库行 → 表单值（只取字段配置里的真实列）
 * @method toFacilityCols          - 表单值 → 可提交的数据库真实列（白名单 + 按库配置转型）
 * @method queryFacilityFarmOptions - 取「所属养殖场」下拉选项（aqu_farm）
 * @method resolveFarmCols          - 按 farm_name 反查补 farm_id / sea_area_name
 */

import { queryFormFields, buildAttMap, toFormValues, toCols } from './DbFields.js'

/* 实体编号（zgis.cx_entity，major=201 养殖） */
export const MAJOR = 201              // 业务主类型（养殖）
export const MINOR_FACILITY = 4       // 养殖设施实体
export const MINOR_FARM = 2           // 养殖场实体

/** 设施表名（字段配置、字典都以该表名为主键） */
export const FACILITY_TABNAME = 'aqu_facility_structure'

/**
 * 「所属养殖场」选项使用的页面级字典表名
 * 该字段的选项来自 aqu_farm（不是 cx_fldvalue 字典），由页面运行时用 registerFldValues 注册；
 * 必须用一个独立的表名，避免污染 aqu_facility_structure 的表名字典缓存
 * （字典管理器判定「该表名已有数据」后就不再取库里的设施类型/材质/状态字典了）。
 */
export const FACILITY_FARM_DICT_TAB = 'facility_form_farm'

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
 * 按库配置 + 特殊处理规则加工单个字段
 * 说明：只覆盖展示形态/可编辑性，字段名与中文名始终来自数据库
 * @param {Object} fld - cx_fld 字段对象（已由 DbFields 规范化）
 * @param {Boolean} isEdit - 是否编辑态
 * @returns {Object} 加工后的字段对象
 */
function patchField(fld, isEdit)
{
  const C = uni.cxapp.CxConst
  const f = Object.assign({}, fld)

  if (f.colname === 'farm_name')
  {
    // 特殊处理①：所属养殖场——库配置为文本且不可编辑，移动端改为可选的下拉（选项来自 aqu_farm）
    f.disptype = C.DISP_LIST
    f.tabname = FACILITY_FARM_DICT_TAB
    f.editable = 1
    f.newedit = 1
    // 设施必须挂到养殖场上（farm_id），故库里的可空配置在移动端按必选处理
    f.nullable = 0
  }
  else if (f.colname === 'facility_type')
  {
    // 特殊处理②：设施类型——库 params 声明为 FarmBoundSelect（PC 端自定义组件），
    // 移动端按库字典渲染成下拉；库配置 editable=0/newedit=1（仅新增可填），
    // 移动端与 PC 端“自定义下拉”口径保持一致：登记/编辑都可选
    f.disptype = C.DISP_LIST
    f.editable = 1
    f.newedit = 1
  }
  else if (f.colname === 'facility_no' && isEdit)
  {
    // 特殊处理③：编辑态设施编号是定位键，不允许改
    f.editable = 0
    f.newedit = 0
  }

  return f
}

/**
 * 取表单字段配置（来自数据库字段配置表 cx_fld）
 * @param {Boolean} [isEdit=false] - 是否编辑态（编辑态设施编号只读）
 * @returns {Promise<Array>} cx2-form 字段配置数组
 */
export function queryFacilityFields(isEdit)
{
  return queryFormFields(FACILITY_TABNAME, {
    patch: function (fld) { return patchField(fld, isEdit) }
  })
}

/**
 * 按字段配置生成空表单（新增用）：键=数据库真实列，值取库配置的默认值
 * @param {Array} fields - queryFacilityFields 的返回值
 * @returns {Object} 空表单对象
 */
export function buildFacilityAttMap(fields)
{
  return buildAttMap(fields)
}

/**
 * 数据库行 → 表单值（只取字段配置里的真实列，按库配置格式化）
 * @param {Object} row - aqu_facility_structure 行数据
 * @param {Array} fields - queryFacilityFields 的返回值
 * @returns {Object} 表单值对象
 */
export function toFacilityForm(row, fields)
{
  return toFormValues(row, fields)
}

/**
 * 表单值 → 可提交的数据库真实列
 * 规则：不在 cx_fld 里登记过的键一律丢弃（前端不得自行补充字段）；
 *      空值——有库默认值用库默认值，可空列且 clearEmpty 时显式置 null，其余不提交（保持库默认/空）
 * @param {Object} data - 表单值（键为库列名）
 * @param {Object} [options] - { clearEmpty: 是否把可空列的空值提交为 null（编辑保存用） }
 * @returns {Promise<Object>} 列属性对象
 */
export function toFacilityCols(data, options)
{
  return queryFormFields(FACILITY_TABNAME, { removeOrder0: false }).then(function (fields)
  {
    return toCols(data, fields, options)
  })
}

/**
 * 当前养殖场（首页顶部选择后写入本地缓存）
 * @returns {Object} { id, name }，未选择时返回空对象
 */
function currentFarm()
{
  const saved = uni.getStorageSync('currentFarm')
  return (saved && saved.name) ? { id: saved.id, name: saved.name } : {}
}

/**
 * 查询养殖场列表（aqu_farm）
 * @returns {Promise<Array>} 养殖场数组
 */
function queryFarmList()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '>', 0, null]], orderby: 'id asc' })
    .then(toList)
    .catch(function (e) { console.error('读取养殖场失败:', e); return [] })
}

/**
 * 取「所属养殖场」下拉选项（当前养殖场排在最前，便于默认选中）
 * 选项值即库里的 farm_name，同时携带 farm_id / sea_area_name / culture_type 供提交时挂靠使用
 * @returns {Promise<Array>} 选项数组
 */
export function queryFacilityFarmOptions()
{
  const cur = currentFarm()
  return queryFarmList().then(function (list)
  {
    const opts = list
      .filter(function (r) { return r.farm_name })
      .map(function (r)
      {
        return {
          value: r.farm_name,
          text: r.farm_name,
          farm_id: r.id,
          sea_area_name: r.sea_area_name || '',
          culture_type: r.culture_type || ''
        }
      })

    const i = opts.findIndex(function (o) { return o.value === cur.name })
    if (i > 0)
    {
      opts.unshift(opts.splice(i, 1)[0])
    }
    else if (i === -1 && cur.name)
    {
      // 本地当前养殖场不在 aqu_farm 里（数据不一致）：仍放一条选项，保证默认值可见
      opts.unshift({ value: cur.name, text: cur.name, farm_id: cur.id, sea_area_name: '', culture_type: '' })
    }
    return opts
  })
}

/**
 * 按 farm_name 反查养殖场，补 farm_id / sea_area_name（均为数据库真实列）
 * @param {Object} data - 表单值
 * @returns {Promise<Object>} 补齐后的表单值（找不到养殖场时原样返回，并告警）
 */
export function resolveFarmCols(data)
{
  const d = Object.assign({}, data)
  const name = String(d.farm_name || '').trim()
  if (!name)
  {
    return Promise.resolve(d)
  }
  return queryFarmList().then(function (list)
  {
    const farm = list.find(function (r) { return String(r.farm_name) === name })
    if (farm)
    {
      d.farm_name = farm.farm_name
      d.farm_id = farm.id
      d.sea_area_name = farm.sea_area_name || ''
      return d
    }
    // 兜底：养殖场列表里没有该名称时，沿用本地的当前养殖场 id（列表页正是按 farm_id 过滤）
    const cur = currentFarm()
    if (cur.name === name && cur.id)
    {
      d.farm_id = cur.id
    }
    console.warn('未在 aqu_farm 中找到养殖场:', name, '（farm_id 可能为空）')
    return d
  })
}
