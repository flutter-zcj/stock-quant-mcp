/**
 * MineSecurity.js - 账号安全（重置密码）接口
 * 功能说明：个人中心「重置密码」的数据层。密码不属于业务表 cx_user（该表只有帐号/姓名/联系方式），
 *   而是由登录服务统一维护（服务端 cx_sysuser.password，加密存储，前端不接触密文）。
 *   因此这里**不直接写库、也不需要新建表**，统一调登录服务的改密方法：
 *     uni.cxapp.LoginSvr.setPsw({ oldpassword, newpassword })
 *   —— 旧服务（cmd=setPsw），靠请求头里的登录 token 识别「当前用户」，无需前端传用户名；
 *      参数名按官方接口文档（全小写）。
 *
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method changeMinePassword - 校验并修改当前登录用户的密码
 *
 * 修改记录:
 * 26/10/20     毛健康      初始创建：重置密码由「功能建设中」改为调用 LoginSvr.setPsw
 */

import { registerApi } from '../utils/ApiRegistry.js'

/** 密码最小长度（与服务端校验口径保持一致的保守值） */
export const PWD_MIN_LEN = 6

/**
 * 旧服务返回结果归一化：判断是否成功
 * 旧服务（setPsw / reSetPsw）返回格式在不同服务端版本上可能是
 *   { ret: 0, msg } / { ret: 1, errcode } / [{ errcode, msg }]，
 * 这里统一兼容：有 errcode 视为失败；ret===1 视为失败；数组取首个元素判断。
 * @param {*} ret - 服务返回
 * @returns {Boolean} 是否成功
 */
function isOk(ret)
{
  if (Array.isArray(ret))
  {
    if (!ret.length) return false
    const first = ret[0]
    if (first && typeof first === 'object')
    {
      if (first.errcode !== undefined && first.errcode !== null && first.errcode !== '') return false
      if (first.ret !== undefined && Number(first.ret) === 1) return false
    }
    return true
  }
  if (ret && typeof ret === 'object')
  {
    if (ret.errcode !== undefined && ret.errcode !== null && ret.errcode !== '') return false
    if (ret.ret !== undefined) return Number(ret.ret) === 0
  }
  return !!ret
}

/**
 * 从服务返回里取提示文案
 * @param {*} ret - 服务返回
 * @returns {String} 提示文案（取不到返回空串）
 */
function errMsg(ret)
{
  const pick = function (o)
  {
    if (!o || typeof o !== 'object') return ''
    return o.msg || o.errmsg || o.message || ''
  }
  if (Array.isArray(ret))
  {
    return pick(ret[0])
  }
  return pick(ret)
}

/**
 * 修改当前登录用户的密码
 * 校验：新旧密码非空、新密码长度、两次输入一致、新旧不能相同
 * @param {String} oldPwd - 旧密码
 * @param {String} newPwd - 新密码
 * @param {String} confirmPwd - 确认新密码
 * @returns {Promise<Object>} { ok: Boolean, msg: String }
 */
function changeMinePassword(oldPwd, newPwd, confirmPwd)
{
  const o = String(oldPwd || '')
  const n = String(newPwd || '')
  const c = String(confirmPwd || '')

  if (!o)
  {
    return Promise.resolve({ ok: false, msg: '请输入当前密码' })
  }
  if (!n)
  {
    return Promise.resolve({ ok: false, msg: '请输入新密码' })
  }
  if (n.length < PWD_MIN_LEN)
  {
    return Promise.resolve({ ok: false, msg: '新密码至少 ' + PWD_MIN_LEN + ' 位' })
  }
  if (n === o)
  {
    return Promise.resolve({ ok: false, msg: '新密码不能与当前密码相同' })
  }
  if (n !== c)
  {
    return Promise.resolve({ ok: false, msg: '两次输入的新密码不一致' })
  }

  const svr = uni.cxapp && uni.cxapp.LoginSvr
  if (!svr || typeof svr.setPsw !== 'function')
  {
    return Promise.resolve({ ok: false, msg: '当前环境不支持修改密码' })
  }

  return svr.setPsw({ oldpassword: o, newpassword: n })
    .then(function (ret)
    {
      if (isOk(ret))
      {
        return { ok: true, msg: '密码修改成功' }
      }
      return { ok: false, msg: errMsg(ret) || '当前密码不正确或修改失败' }
    })
    .catch(function (e)
    {
      console.error('修改密码失败:', e)
      return { ok: false, msg: (e && (e.msg || e.message)) || '修改失败，请检查网络后重试' }
    })
}

registerApi('MineSecurity',
{
  changeMinePassword: changeMinePassword
})
