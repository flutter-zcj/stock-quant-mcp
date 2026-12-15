/**
 * Mine.js - 「我的」页数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「个人中心」页提供当前登录用户信息与主体认证状态。
 *           用户信息取自真实登录态（uni.cxapp.UserMethod.getUser，对应实体 cx_user 99/13），
 *           所属机构与职位取自真实实体 cx_userdep（99/17 用户部门）；
 *           服务入口菜单为前端页面配置（非业务数据），仍在本文件维护。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getMineUser       - 取得当前登录用户信息（姓名/职位/手机号/所属机构）
 * @method getMineEntrances  - 取得服务入口分组（前端配置）
 * @method getMineAuthStatus - 取得主体认证状态（按用户是否归属机构主体派生）
 * @method logout            - 退出登录
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建
 * 26-10-12     毛健康      用户信息与认证状态由本地 mock 改为真实数据
 *                       （登录态 cx_user + 用户部门 cx_userdep）
 * 26-10-20     毛健康      菜单与服务入口保持与 Mine.vue 一致：重置密码/用户帮助/意见反馈/关于平台
 *                       四个子页面均已落地；分组「账号与存储」改为「账号与安全」
 * 26-12-07     毛健康      服务入口新增「AI 助手」（pages/aichat/aichat），与 Mine.vue 保持一致
 */

const MAJOR_SYS = 99        // 系统主类型
const MINOR_USERDEP = 17    // 用户部门实体 cx_userdep

/**
 * Promise 化延时（便于演示 loading）
 * @returns {Promise<void>}
 */
function wait()
{
  return new Promise((resolve) => setTimeout(resolve, 150))
}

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

const mocks =
{
  /**
   * 获取当前用户信息（登录态 cx_user + 用户部门 cx_userdep）
   * @returns {Promise<Object>} 用户信息（姓名/职位/手机号/所属机构/账号）
   */
  getMineUser()
  {
    const u = currentUser()
    const base = {
      name: u.name || u.username || '',
      userNo: u.no || u.userno || '',
      role: '',
      cell: u.cell || '',
      currentOrg: '',
      avatarUrl: ''
    }
    return queryUserDep(u).then(function (dep)
    {
      if (dep)
      {
        base.role = dep.position || ''
        base.currentOrg = dep.organname || ''
      }
      return base
    })
  },

  /**
   * 获取服务入口分组（前端页面配置，非业务数据）
   * @returns {Promise<Array>} 分组菜单（图标/文案/跳转路径/附加信息）
   */
  getMineEntrances()
  {
    return wait().then(() =>
    {
      return [
        {
          group: '业务功能',
          list: [
            { icon: '👤', iconCls: 'menu-ico-01', label: '个人资料', path: '/pages/mine/profile' },
            { icon: '🤖', iconCls: 'menu-ico-02', label: 'AI 助手', path: '/pages/aichat/aichat' }
          ]
        },
        {
          group: '账号与安全',
          list: [
            { icon: '🔒', iconCls: 'menu-ico-04', label: '重置密码', path: '/pages/mine/resetPwd' }
          ]
        },
        {
          group: '支持与系统',
          list: [
            { icon: '💡', iconCls: 'menu-ico-06', label: '用户帮助', path: '/pages/mine/help' },
            { icon: '💬', iconCls: 'menu-ico-07', label: '意见反馈', path: '/pages/mine/feedback' },
            { icon: 'ℹ️', iconCls: 'menu-ico-08', label: '系统版本', path: '', extra: 'v2.0.0', toast: '大蚝产业基础信息平台 · 移动端 v2.0.0' }
          ]
        },
        {
          group: '关于',
          list: [
            { icon: '🌐', iconCls: 'menu-ico-03', label: '关于平台', path: '/pages/mine/about' }
          ]
        }
      ]
    })
  },

  /**
   * 获取当前主体认证状态
   * 说明：系统内暂无独立的「主体认证」实体，此处按用户是否归属机构主体派生；
   *       若后续新增认证实体，替换 queryUserDep 的数据源即可。
   * @returns {Promise<Object>} 认证状态
   */
  getMineAuthStatus()
  {
    return queryUserDep(currentUser()).then(function (dep)
    {
      const orgName = dep && dep.organname ? dep.organname : ''
      return {
        authed: !!orgName,
        authType: orgName ? '已认证' : '未认证',
        orgId: dep && dep.organid != null ? String(dep.organid) : '',
        orgName: orgName
      }
    })
  },

  /**
   * 退出登录
   * @returns {Promise<void>}
   */
  logout()
  {
    return wait().then(() => {})
  }
}

uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, mocks)
