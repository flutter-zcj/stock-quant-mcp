/**
 * ApiRegistry.js - uni.$g.api 接口注册器（防止同名方法互相覆盖）
 * 功能说明：
 *   本项目各 http/*.js 都是把接口通过 Object.assign(uni.$g.api, {...}) 挂到**同一个全局对象**上。
 *   一旦两个文件注册了同名方法，后注册的会**静默覆盖**先注册的，页面最终调用到哪个实现
 *   取决于模块加载顺序，问题极难定位（本项目养殖设施模块就出现过 addFacility 被覆盖的情况）。
 *   本注册器统一入口并做冲突检查：
 *     1）按约定注册接口：registerApi('模块名', { 方法名: 方法 })
 *     2）登记每个方法名的提供方；发现同名注册立即 console.error 报出「谁覆盖了谁」；
 *        对未登记提供方就已存在于 uni.$g.api 的方法名，同样按冲突告警（覆盖历史遗留模块也能发现）
 *     3）getApiOwners() 可在控制台排查某方法由谁提供
 *   注：只告警、不抛异常——命名问题不应让页面白屏。
 *
 *   登记表挂在 uni.$g.apiOwners 上（运行时全局），因此模块热更新后依然保留，
 *   不会因模块重新求值而产生误报。
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method registerApi  - 把某模块的接口注册到 uni.$g.api，并做同名冲突检查
 * @method getApiOwners - 取得「方法名 → 提供方」登记表（排查用）
 *
 * 使用示例：
 *   import { registerApi } from '../utils/ApiRegistry.js'
 *   registerApi('FacilityReg', { addFacility: addFacility, getFacilityFarmOptions: getFacilityFarmOptions })
 */

/** 已经告警过的方法名（同名只报一次，避免重复注册时刷屏） */
const warned = new Set()

/**
 * 取得（必要时初始化）方法名 → 提供方 的登记表
 * @returns {Object} 登记表
 */
function ownersMap()
{
  uni.$g = uni.$g || {}
  if (!uni.$g.apiOwners || typeof uni.$g.apiOwners !== 'object')
  {
    uni.$g.apiOwners = {}
  }
  return uni.$g.apiOwners
}

/**
 * 同名冲突告警（同名只告警一次）
 * @param {String} name - 方法名
 * @param {String} msg - 告警内容
 */
function warnConflict(name, msg)
{
  if (warned.has(name))
  {
    return
  }
  warned.add(name)
  console.error('[api 冲突] ' + msg)
}

/**
 * 把某模块的接口注册到 uni.$g.api，并做同名冲突检查
 * @param {String} owner - 模块名（一般用 http 文件名，如 'FacilityReg'）
 * @param {Object} methods - 接口对象（键为方法名，值为函数）
 * @returns {Object} 本次注册的接口对象
 */
export function registerApi(owner, methods)
{
  const list = methods || {}
  const names = Object.keys(list)
  if (!names.length)
  {
    return list
  }

  uni.$g = uni.$g || {}
  uni.$g.api = uni.$g.api || {}
  const owners = ownersMap()

  names.forEach(function (name)
  {
    const prev = owners[name]
    // 已经挂在 uni.$g.api 上（不论是否通过本注册器）
    const existed = Object.prototype.hasOwnProperty.call(uni.$g.api, name)
      && typeof uni.$g.api[name] === 'function'

    if (prev && prev !== owner)
    {
      warnConflict(name, name + '() 已由 ' + prev + '.js 提供，' + owner + '.js 再次注册会覆盖它；'
        + '请按项目约定给方法名加业务前缀，或只保留一个提供方。')
    }
    else if (!prev && existed)
    {
      warnConflict(name, name + '() 已存在于 uni.$g.api（由其它模块注册，未登记提供方），'
        + owner + '.js 再次注册会覆盖它；请确认是否同名。')
    }

    // 只登记首个提供方，便于溯源
    if (!prev)
    {
      owners[name] = owner
    }
  })

  Object.assign(uni.$g.api, list)
  return list
}

/**
 * 取得「方法名 → 提供方」登记表（排查用，返回副本）
 * @returns {Object} 登记表副本
 */
export function getApiOwners()
{
  return Object.assign({}, ownersMap())
}
