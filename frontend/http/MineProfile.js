/**
 * MineProfile.js - 个人资料页数据接口
 * 功能说明：为移动端「个人资料」页提供当前登录用户的读写能力，全部走真实实体：
 *   - 用户主体 cx_user（99/13）：帐号 no / 姓名 name / 手机号码 cell / EMail email /
 *     紧急联系人 jjlxr / 紧急联系电话 jjlxdh；其中帐号与姓名在库配置里不可编辑（只读展示），
 *     可改的是手机、邮箱与两位紧急联系人信息。
 *   - 所属机构与职位 cx_userdep（99/17）：只读展示，不提供修改（组织关系由后台维护）。
 *   表单字段集合、中文名、顺序、必填、可编辑性一律由 cx_fld（99/5）驱动（见 utils/DbFields.js），
 *   本文件只做「读当前用户 / 取字段配置 / 按字段白名单保存」三件事。
 *
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getMineProfileFields - 取个人资料表单字段配置（cx_fld 驱动，隐藏「状态」列）
 * @method getMineProfile       - 取当前登录用户资料（cx_user 行 + cx_userdep 机构职位）
 * @method updateMineProfile    - 保存个人资料（只提交可编辑列，值按库配置转型）
 *
 * 修改记录:
 * 26/10/20     毛健康      初始创建：个人资料页由「功能建设中」改为真实读写 cx_user
 */

import { registerApi } from '../utils/ApiRegistry.js'
import { queryFormFields, toCols, validateRequired, toastRequired } from '../utils/DbFields.js'

const MAJOR_SYS = 99        // 系统主类型
const MINOR_USER = 13       // 用户实体 cx_user
const MINOR_USERDEP = 17    // 用户部门实体 cx_userdep

/** 用户表名（字段配置、字典都以该表名为键） */
const USER_TAB = 'cx_user'

/**
 * 不进表单的列：
 *   state 状态——库配置为下拉但用户不可自改（editable=0），且移动端无对应字典会显示空白
 */
const HIDE_COLS = ['state']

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
 * 取得当前登录用户原始对象（登录成功后由 uni.$g.init 写入）
 * @returns {Object} 用户对象，未登录返回空对象
 */
function currentUser()
{
  try
  {
    return (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
  }
  catch (e)
  {
    return {}
  }
}

/**
 * 查询当前用户的部门/职位记录（真实实体 cx_userdep 99/17）
 * @param {Object} u - 当前登录用户对象
 * @returns {Promise<Object|null>} 部门记录（含 organname/organid/position），未找到返回 null
 */
function queryUserDep(u)
{
  let args = null
  if (u && u.id != null)
  {
    args = [['userid', '=', u.id, 'and']]
  }
  else if (u && u.name)
  {
    args = [['username', '=', u.name, 'and']]
  }
  if (!args)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_USERDEP, { args: args })
    .then(toList)
    .then(function (list) { return list.length ? list[0] : null })
    .catch(function (e)
    {
      console.error('查询用户部门失败:', e)
      return null
    })
}

/**
 * 取个人资料表单字段配置（cx_fld 驱动）
 * 库中 disporder>0 的列即表单字段：帐号/姓名（只读）、EMail、手机号码、紧急联系人、紧急联系电话
 * @returns {Promise<Array>} cx2-form 字段配置数组
 */
function getMineProfileFields()
{
  return queryFormFields(USER_TAB, { hide: HIDE_COLS })
}

/**
 * 取当前登录用户资料
 * 优先按登录态的用户 ID 查 cx_user（拿到库中最新值），查询失败时回退登录态自带字段；
 * 所属机构与职位另查 cx_userdep（只读展示）。
 * @returns {Promise<Object>} { row: 用户行, dep: 部门记录 }（任一失败均返回兜底值，不 reject）
 */
function getMineProfile()
{
  const u = currentUser()

  const userJob = (u && u.id != null)
    ? uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_USER, { args: [['id', '=', u.id, 'and']] })
      .then(toList)
      .then(function (list) { return list.length ? list[0] : null })
      .catch(function (e)
      {
        console.error('查询用户资料失败:', e)
        return null
      })
    : Promise.resolve(null)

  return Promise.all([userJob, queryUserDep(u)]).then(function (res)
  {
    const row = res[0] || {
      id: u.id,
      no: u.no || u.userno || '',
      name: u.name || u.username || '',
      cell: u.cell || '',
      email: u.email || '',
      jjlxr: '',
      jjlxdh: ''
    }
    return { row: row, dep: res[1] || null }
  })
}

/**
 * 保存个人资料（只提交「字段配置里可编辑」的列）
 * 说明：帐号 / 姓名 在库配置中 editable=0，即使表单里有值也不提交，避免误改登录标识。
 * @param {Number|String} id - 用户ID（cx_user.id）
 * @param {Object} attMap - 表单值（键为库列名）
 * @param {Array} fields - 字段配置（getMineProfileFields 的返回值）
 * @returns {Promise<Object>} 更新结果
 */
function updateMineProfile(id, attMap, fields)
{
  if (id === null || id === undefined || id === '')
  {
    return Promise.reject(new Error('缺少用户ID，无法保存'))
  }

  const writeFields = (fields || []).filter(function (fld) { return Number(fld.editable) === 1 })
  const cols = toCols(attMap, writeFields, { clearEmpty: true })
  const names = Object.keys(cols)
  if (!names.length)
  {
    return Promise.reject(new Error('没有需要保存的字段'))
  }

  const att = Object.assign({ id: id }, cols)
  return uni.cxapp.DataSvr.update(MAJOR_SYS, MINOR_USER, att, names.join(','), 1)
}

/**
 * 保存前的必填校验（按库配置 nullable=0 且可编辑的列）
 * @param {Object} attMap - 表单值
 * @param {Array} fields - 字段配置
 * @returns {Boolean} 是否通过（未通过时已弹出提示）
 */
function validateMineProfile(attMap, fields)
{
  const writeFields = (fields || []).filter(function (fld) { return Number(fld.editable) === 1 })
  const miss = validateRequired(writeFields, attMap)
  if (miss)
  {
    toastRequired(miss)
    return false
  }
  return true
}

registerApi('MineProfile',
{
  getMineProfileFields: getMineProfileFields,
  getMineProfile: getMineProfile,
  updateMineProfile: updateMineProfile,
  validateMineProfile: validateMineProfile
})
