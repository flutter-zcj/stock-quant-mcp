/**
 * 修改记录:
 * 24-05-04     毛健康      创建-用于上层简单调用
 * 26-09-15     毛健康      登录成功后从数据库加载系统元数据(entity/fld/fldvalue/datafmt 等)，
 *                       初始化 InitSvrMethod 运行时配置，修复 cx2-form 空白页问题
 * 26-10-30     毛健康      init 补上 cx_syscfg。FileController 用 syscfg.getSyscfg('WsUploadSvr')
 *                       判断是否走 WebSocket，列表缺失时会对 undefined 调用 find
 */

/**
 * 将服务返回结果规范化成数组
 *
 * @method
 * @param   {Object|Array}  ret   服务返回数据
 * @returns {Array}               数组
 */
function toList(ret)
{
  return Array.isArray(ret) ? ret : ((ret && ret.data) || [])
}

/**
 * 设置设置登录信息和初始化
 *
 * @method
 * @abstract
 * @param   {Object}    param         参数如：{'name': '张三','age': 18}
 * @returns {Promise}                 初始化完成后的Promise，供调用处 await，确保进入页面前元数据已就绪
 */
export function init(param)
{
  uni.cxapp.UserMethod.setUser(param.user)
  uni.cxapp.Http.setToken(param.Authorization)
  // cx 仅在 APP-PLUS/H5 平台由 ImpCx.js 注入为全局对象，微信小程序下需判空
  if (typeof cx !== 'undefined')
  {
    cx.http.setAuth(param.Authorization)
  }

  const sys = uni.cxapp.CxConst
  const SYSTAB = sys.SYSTAB

  // cx2-form 等运行时组件依赖的系统元数据（major=99），逐表查询并归一成数组
  const tasks = [
    { key: 'entity',    minor: sys.TAB_ENTITY },
    { key: 'fld',       minor: sys.TAB_FLD },
    { key: 'fldvalue',  minor: sys.TAB_FLDVALUE },
    { key: 'datafmt',   minor: sys.TAB_DATAFMT },
    { key: 'datavsl',   minor: sys.TAB_DATAVSL },
    { key: 'tabcfg',    minor: sys.TAB_TABCFG },
    { key: 'validator', minor: sys.TAB_VALIDATOR }
  ]

  const sysMetas = {}
  return Promise.all(tasks.map(task =>
    uni.cxapp.DataSvr.query(SYSTAB, task.minor, {})
      .then(ret => { sysMetas[task.key] = toList(ret) })
      .catch(() => { sysMetas[task.key] = [] })
  )).then(() =>
  {
    const entity    = sysMetas.entity    || []
    const fld       = sysMetas.fld       || []
    const fldvalue  = sysMetas.fldvalue  || []

    // 组装运行时初始化对象（解析后的结构，与 InitSvrMethod.setInitSvr 生成的 mInitSvr 一致）
    const mInitSvr =
    {
      entity,
      fld,
      fldvalue,
      datafmt:    sysMetas.datafmt   || [],
      datavsl:    sysMetas.datavsl   || [],
      tabcfg:     sysMetas.tabcfg    || [],
      validator:  sysMetas.validator || [],
      tabrules:   []
    }

    uni.cxapp.InitSvrMethod.setParseInitSvr(mInitSvr)

    // 同步运行时实体/字段/字段值管理器，与 setInitSvr 行为保持一致
    uni.cxapp.entity.list = entity
    uni.cxapp.entity.map = uni.cxapp.CxArrayUtil.listToMapByKey(entity, (p0) => p0.name)
    uni.cxapp.fld.list = fld
    uni.cxapp.fld.map = uni.cxapp.CxArrayUtil.getClassifiedMapByKey(fld, 'tabname')
    uni.cxapp.fldvalue.list = fldvalue
    uni.cxapp.fldvalue.map = uni.cxapp.CxArrayUtil.getClassifiedMapByKey(fldvalue, 'tabname')

    // FileController 上传前会读 InitSvrMethod.getSyscfg()。对象里没有 syscfg 时返回 undefined，
    // SysCfgManager 接着 .find 会抛 TypeError，图片上传直接失败。
    return querySyscfg(entity).then(function (syscfg)
    {
      const live = uni.cxapp.InitSvrMethod.mInitSvr || mInitSvr
      live.syscfg = syscfg
      uni.cxapp.syscfg.list = syscfg
      uni.cxapp.InitSvrMethod.setParseInitSvr(live, true)
      return mInitSvr
    })
  })
}

/**
 * 按 cx_entity 里的 cx_syscfg 取出全部系统配置
 * 查不到或请求失败时返回空数组，保证 getSyscfg() 始终是数组。
 * @param {Array} entity - cx_entity 行
 * @returns {Promise<Array>} cx_syscfg 行
 */
function querySyscfg(entity)
{
  const ent = (entity || []).find(function (row) { return row && row.name === 'cx_syscfg' })
  if (!ent) return Promise.resolve([])

  return uni.cxapp.DataSvr.query(Number(ent.major), Number(ent.minor), {})
    .then(toList)
    .catch(function (e)
    {
      console.error('读取 cx_syscfg 失败:', e)
      return []
    })
}

export default {
  init,
}