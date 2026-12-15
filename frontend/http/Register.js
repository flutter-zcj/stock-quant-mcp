/**
 * Register.js - 登录前用户注册
 * 功能说明：注册数据直接读写在注册表 cx_register（99/86），不再调用登录服务的注册接口。
 *   流程：页面加载时先 getAuth 取游客令牌，再调用 init 建立会话，然后加载身份选项；
 *        点击注册时先查账号是否已存在，不存在则新增。
 *   注意：注册发生在登录前，必须先调用 LoginSvr.getAuth 获取游客令牌并设置到 Http，
 *        再调用 DataSvr.initSys 建立会话 —— 只取到令牌不 init，DataSvr 请求会返回 noPermision。
 *   身份取 cx_register.user_type 字典：个人(personal) / 其他(enterprise) / 养殖(breeding) / 加工(processing) / 物流(logistics)。
 *   个人、其他需附带 map_no（personal=admin02，enterprise=admin01），养殖、加工、物流不附带。
 *   密码加密方式与登录页一致（uni.cxapp.CxEncryptUtil.encrypt）。
 *
 * 研发时间：2026/10/29
 * 研发人员：Marvin
 *
 * 方法说明：
 * @method initRegister   - 页面加载：取游客令牌并初始化会话，再加载身份选项
 * @method loadUserTypes  - 取身份下拉选项
 * @method submitRegister - 校验并提交注册
 *
 * 修改记录:
 * 26/10/29     Marvin      初始创建
 * 26/11/03     Marvin      注册改为直接写入 cx_register，新增身份 user_type 与 map_no
 * 26/11/03     Marvin      getAuth 改到页面加载时预取，提交注册时直接查表
 * 26/11/03     Marvin      移除 getAuth：游客 token 会导致 noPermision，注册改为匿名访问
 * 26/11/04     Marvin      恢复 getAuth，并在获取游客令牌后补调 DataSvr.initSys 建立会话
 */

import { registerApi } from '../utils/ApiRegistry.js'
import { PWD_MIN_LEN } from './MineSecurity.js'

const MAJOR_REGISTER = 99
const MINOR_REGISTER = 86
const TABNAME_REGISTER = 'cx_register'
const COL_USER_TYPE = 'user_type'
// 移动端系统号：init 用它才会返回 cx_fld / cx_fldvalue 元数据
const SYS_MOBILE = 21

// 身份对应的系统账号映射：只有个人、其他需要附带 map_no
const MAP_NO_BY_TYPE = { personal: 'admin02', enterprise: 'admin01' }

// 字典加载失败时的兜底选项
const USER_TYPE_FALLBACK = [
  { value: 'personal', text: '个人' },
  { value: 'enterprise', text: '其他' },
  { value: 'breeding', text: '养殖' },
  { value: 'processing', text: '加工' },
  { value: 'logistics', text: '物流' }
]

/**
 * 服务返回是否成功
 * @param {*} ret - 服务返回
 * @returns {Boolean} 是否成功
 */
function isOk(ret)
{
  if (Array.isArray(ret))
  {
    if (!ret.length) return false
    return isOk(ret[0])
  }
  if (ret && typeof ret === 'object')
  {
    if (ret.errcode !== undefined && ret.errcode !== null && ret.errcode !== '') return false
    if (ret.ret !== undefined) return Number(ret.ret) === 0
    return true
  }
  return !!ret
}

/**
 * 失败提示
 * @param {*} ret - 服务返回或异常
 * @returns {String} 文案
 */
function errText(ret)
{
  if (!ret) return ''
  if (typeof ret === 'string') return ret
  const src = Array.isArray(ret) ? ret[0] : ret
  if (!src || typeof src !== 'object') return ''
  return src.msg || src.errmsg || src.message || ''
}

/**
 * 取身份下拉选项（cx_register.user_type 字典）
 * @returns {Promise<Array>} { value, text }
 */
function loadUserTypes()
{
  const query = uni.cxapp.fldvalue.queryFldValueListAuto({
    tabname: TABNAME_REGISTER,
    colname: COL_USER_TYPE,
    order: true
  })

  return Promise.resolve(query).then(function (list)
  {
    const options = (list || []).filter(function (r)
    {
      return r.dbvalue !== null && r.dbvalue !== undefined && r.dbvalue !== ''
    }).map(function (r)
    {
      return { value: String(r.dbvalue), text: r.dispc || String(r.dbvalue) }
    })
    return options.length ? options : USER_TYPE_FALLBACK
  }).catch(function (e)
  {
    console.error('读取身份字典失败:', TABNAME_REGISTER + '.' + COL_USER_TYPE, e)
    return USER_TYPE_FALLBACK
  })
}

/**
 * 登录服务地址。LoginSvr.getAuth 的默认 url 是 /zgis/login，后端会把它当成服务模块名而报
 * No module named 'svr.zgis'，故这里显式使用 /LoginSvr。
 * @returns {String} 登录服务地址
 */
function loginBase()
{
  const server = uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.server
  return server ? String(server).replace(/\/$/, '') + '/LoginSvr' : ''
}

/**
 * 调用登录服务命令
 * @param {String} cmd - 命令名
 * @param {Object} params - 参数
 * @returns {Promise<Object>} 服务返回
 */
function callLogin(cmd, params)
{
  const base = loginBase()
  if (!base) return Promise.reject(new Error('登录服务未就绪'))
  return uni.cxapp.Service.execute(base, cmd, params, false)
}

/**
 * 建立注册页的游客会话
 * getAuth 只下发令牌，必须再调用 init 建立会话，否则后续 DataSvr 请求会返回 noPermision。
 * @returns {Promise<void>}
 */
function prepareGuestAuth()
{
  return callLogin('getAuth', {}).then(function (ret)
  {
    const item = ret && Array.isArray(ret.data) ? ret.data[0] : null
    const token = item && item.Authorization
    if (!isOk(ret) || !token) throw new Error(errText(ret) || '获取访问令牌失败')

    uni.cxapp.Http.setToken(token)
    // cx 仅在 APP-PLUS/H5 平台由 ImpCx.js 注入为全局对象，微信小程序下需判空
    if (typeof cx !== 'undefined' && cx.http) cx.http.setAuth(token)
    if (item.user) uni.cxapp.UserMethod.setUser(item.user)

    return uni.cxapp.DataSvr.initSys({ sys: SYS_MOBILE })
  })
}

/**
 * 注册页初始化：先建立游客会话，再加载身份选项
 * @returns {Promise<Object>} { authOk, userTypes }
 */
async function initRegister()
{
  let authOk = false
  try
  {
    await prepareGuestAuth()
    authOk = true
  }
  catch (e)
  {
    console.error('建立注册会话失败:', e)
  }
  const userTypes = await loadUserTypes()
  return { authOk: authOk, userTypes: userTypes }
}

/**
 * 查询账号是否已经注册
 * 注意：args 传条件数组即可，Service.execute 内部会自动用 SqlExp 文本化；
 * 若手动传已文本化的字符串，会被二次序列化成 ';' 分隔格式而导致条件失效。
 * @param {String} no - 账号
 * @returns {Promise<Boolean>} 是否已存在
 */
function accountExists(no)
{
  return uni.cxapp.DataSvr.query(MAJOR_REGISTER, MINOR_REGISTER, {
    cols: 'id',
    args: [['c_no', '=', no]]
  }).then(function (ret)
  {
    if (ret && !Array.isArray(ret) && !isOk(ret)) throw new Error(errText(ret) || '账号校验失败')
    // DataSvr.query 已取出 data 数组，查无数据时返回空数组
    const rows = Array.isArray(ret) ? ret : []
    return rows.length > 0
  })
}

/**
 * 校验并提交注册
 * @param {Object} form - { name, no, password, confirmPwd, userType }
 * @returns {Promise<Object>} { ok, msg }
 */
async function submitRegister(form)
{
  const data = form || {}
  const name = String(data.name || '').trim()
  const no = String(data.no || '').trim()
  const password = String(data.password || '')
  const confirmPwd = String(data.confirmPwd || '')
  const userType = String(data.userType || '')

  if (!name) return { ok: false, msg: '请填写姓名' }
  if (!no) return { ok: false, msg: '请填写账号' }
  if (!userType) return { ok: false, msg: '请选择身份' }
  if (password.length < PWD_MIN_LEN) return { ok: false, msg: '密码至少 ' + PWD_MIN_LEN + ' 位' }
  if (password !== confirmPwd) return { ok: false, msg: '两次输入的密码不一致' }

  try
  {
    // 注册前先查重，避免账号重复
    if (await accountExists(no))
    {
      return { ok: false, msg: '该账号已注册，请直接登录' }
    }

    const att = {
      c_no: no,
      c_name: name,
      c_channel: 'web',
      password: uni.cxapp.CxEncryptUtil.encrypt(password, '_@12ZBcx'),
      user_type: userType,
      // map_no 非空约束：个人/其他映射系统账号，养殖/加工/物流后端会把空串转 null，故写空格占位
      map_no: MAP_NO_BY_TYPE[userType] || ' ',
      status: 0,
      auth_status: 0
    }

    const ret = await uni.cxapp.DataSvr.add(MAJOR_REGISTER, MINOR_REGISTER, att)
    if (!isOk(ret))
    {
      return { ok: false, msg: errText(ret) || '注册失败，请重试' }
    }
    return { ok: true, msg: '注册成功，请登录' }
  }
  catch (e)
  {
    console.error('注册失败:', e)
    return { ok: false, msg: errText(e) || '注册失败，请检查网络' }
  }
}

registerApi('Register', {
  initRegister: initRegister,
  loadUserTypes: loadUserTypes,
  submitRegister: submitRegister
})
