/**
 * Workbench.js - 工作台首页数据接口（对接 aqu_farm 实体）
 * 功能说明：为大蚝产业基础信息平台移动端「工作台」页提供养殖场列表与模块宫格，
 *           养殖场列表数据源为底层 aqu_farm 实体（major=201, minor=2），
 *           模块宫格数据源为 cx_func（99/10，sys=21）——与门户 PortalInfo 同口径，
 *           新增/调整菜单只需改库；库中无 sys=21 菜单或查库失败时退回内置菜单兜底。
 *           通过 Object.assign 注册到 uni.$g.api。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getWorkbenchFarms - 异步取得养殖场列表（真实库 aqu_farm）
 * @method getWorkbenchModules - 异步取得工作台模块宫格分组（真实库 cx_func，内置菜单兜底）
 *
 * 修改记录：
 * 2026/09/15     毛健康      初始创建
 * 2026/10/15     毛健康      模块宫格改为读取 cx_func（sys=21，见 doc/sql/sys21-角色权限配置.sql），
 *                         保留原写死菜单作为查库失败/无配置时的兜底
 * 2026/10/26     Marvin      追加「信息发布」宫格（后台供求/物流审核菜单），不依赖 sys=21 是否已配置
 * 2026/10/30     Marvin      去掉前端写死的「信息发布」追加。工作台菜单只读 cx_func（sys=21），
 *                         「加工入库」「信息发布」都由库配置提供。
 */

const MAJOR = 201    // 业务主类型（养殖）
const MINOR_FARM = 2 // 养殖场实体 aqu_farm

const MAJOR_SYS = 99     // 系统主类型
const MINOR_FUNC = 10    // 功能表 cx_func
const WORKBENCH_SYS = 21 // 大蚝产业平台移动端子系统号（cx_func.sys）

/**
 * 模块图标渐变配色（还原原型 ICON_GRADIENTS 色板，按模块名称取色）
 */
const GRADIENTS = {
  '养殖场规模': 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)',
  '养殖设施': 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
  '种苗投放': 'linear-gradient(135deg, #34D399 0%, #10B981 100%)',
  '生产采集': 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
  '养殖档案': 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)',
  '总览': 'linear-gradient(135deg, #64748B 0%, #334155 100%)',
  '原料来源': 'linear-gradient(135deg, #2DD4BF 0%, #14B8A6 100%)',
  '加工入库': 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
  '清洗': 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
  '开壳': 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
  '消毒': 'linear-gradient(135deg, #FB7185 0%, #F43F5E 100%)',
  '净化': 'linear-gradient(135deg, #34D399 0%, #10B981 100%)',
  '速冻': 'linear-gradient(135deg, #818CF8 0%, #6366F1 100%)',
  '杀菌': 'linear-gradient(135deg, #C084FC 0%, #A855F7 100%)',
  '生产台账': 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)',
  '任务查看': 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
  '位置打卡': 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
  '物流管理': 'linear-gradient(135deg, #84CC16 0%, #65A30D 100%)',
  '种苗供应': 'linear-gradient(135deg, #34D399 0%, #10B981 100%)',
  '种苗求购': 'linear-gradient(135deg, #2DD4BF 0%, #14B8A6 100%)',
  '成品蚝供应': 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)',
  '成品蚝求购': 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
  '维修服务': 'linear-gradient(135deg, #FB7185 0%, #F43F5E 100%)',
  '信贷产品': 'linear-gradient(135deg, #818CF8 0%, #6366F1 100%)',
  '冷链仓储': 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
  '运输路线': 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
  '物流需求': 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)'
}

/**
 * 工作台 3 大模块宫格分组（内置兜底菜单，name→path 对应 pages.json 中已注册的有效路由）
 * 说明：正式数据源为 cx_func（sys=21）；此处仅在查库失败或库中无 sys=21 菜单时兜底，避免页面空白。
 * 注：加工录入组第一项「总览」查看全部加工批次，选中后进入批次基本信息属性表单页编辑；
 *     清洗/开壳/消毒/净化/速冻/杀菌 复用「加工环节录入」页并通过 link 参数区分环节
 *     （先进入「选择加工批次」，批次列表为本环节已列入且前置环节已完成的批次，选中后带入环节录入页）
 */
const modules = [
  {
    title: '养殖管理',
    items: [
      { ico: '🏢', name: '养殖场规模', path: '/pages/farm/scaleList' },
      { ico: '🚢', name: '养殖设施', path: '/pages/farm/facilityList' },
      { ico: '🐚', name: '种苗投放', path: '/pages/culture/seedList' },
      { ico: '📏', name: '生产采集', path: '/pages/culture/growthCollect' },
      { ico: '📒', name: '养殖档案', path: '/pages/archive/archive' }
    ]
  },
  {
    title: '加工录入',
    items: [
      { ico: '📊', name: '总览', path: '/pages/processing/batchOverview' },
      { ico: '📦', name: '原料来源', path: '/pages/processing/rawReceiveReg' },
      { ico: '📥', name: '加工入库', path: '/pages/processing/processInbound' },
      { ico: '💧', name: '清洗', path: '/pages/processing/batchSelect', link: '清洗', target: 'processLinkAdd' },
      { ico: '🦪', name: '开壳', path: '/pages/processing/batchSelect', link: '开壳', target: 'processLinkAdd' },
      { ico: '🧴', name: '消毒', path: '/pages/processing/batchSelect', link: '消毒', target: 'processLinkAdd' },
      { ico: '✨', name: '净化', path: '/pages/processing/batchSelect', link: '净化', target: 'processLinkAdd' },
      { ico: '❄️', name: '速冻', path: '/pages/processing/batchSelect', link: '速冻', target: 'processLinkAdd' },
      { ico: '🔥', name: '杀菌', path: '/pages/processing/batchSelect', link: '杀菌', target: 'processLinkAdd' },
      { ico: '📒', name: '生产台账', path: '/pages/production/ledgerList' }
    ]
  },
  {
    title: '物流管理',
    items: [
      { ico: '📋', name: '任务查看', path: '/pages/logistics/taskView' },
      { ico: '📍', name: '位置打卡', path: '/pages/logistics/driverTaskSelect' },
      { ico: '🚚', name: '物流管理', path: '/pages/logistics/deliveryList' }
    ]
  }
]

/**
 * 组装栏目项：附加渐变配色与默认图标兜底
 * @param {Object} it - 栏目项原始数据
 * @returns {Object} 补齐 bg 字段的栏目项
 */
function decorateItem(it)
{
  return Object.assign({}, it, {
    bg: GRADIENTS[it.name] || 'linear-gradient(135deg, #60A5FA 0%, #3B82F6 100%)'
  })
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
 * 解析 cx_func.params（JSON），取出移动端渲染与跳转配置
 * @param {Object} row - cx_func 行（含 params）
 * @returns {Object} { path, ico, link, target }
 */
function parseMenuParams(row)
{
  let cfg = {}
  if (row && row.params)
  {
    try {
      cfg = typeof row.params === 'string' ? JSON.parse(row.params) : row.params
    }
    catch (e)
    {
      console.error('解析 cx_func.params 失败:', row && row.name, e)
      cfg = {}
    }
  }
  return {
    path: cfg.path || '',
    ico: cfg.ico || '📄',
    link: cfg.link || '',
    target: cfg.target || ''
  }
}

/**
 * 由 cx_func（sys=21）行构建工作台模块宫格分组
 * 一级分组 = grp 为空的结点（按 disporder 排序）；二级菜单 = grp 等于分组 name（按 disporder 排序）
 * @param {Array} rows - cx_func 行
 * @returns {Array} 模块分组（{title, items}）；无有效菜单时返回空数组
 */
function buildModuleGroups(rows)
{
  const list = rows || []
  const byOrder = function (a, b) { return (a.disporder || 0) - (b.disporder || 0) }
  return list
    .filter(function (r) { return !r.grp })
    .sort(byOrder)
    .map(function (g)
    {
      const items = list
        .filter(function (r) { return r.grp === g.name })
        .sort(byOrder)
        .map(function (r)
        {
          const c = parseMenuParams(r)
          return { ico: c.ico, name: r.namec || r.name, path: c.path, link: c.link, target: c.target }
        })
        .filter(function (it) { return !!it.path })
        .map(decorateItem)
      return { title: g.namec || g.name, items }
    })
    .filter(function (s) { return s.items.length > 0 })
}

/**
 * 内置兜底模块宫格分组（查库失败或库中无 sys=21 菜单时使用，保证页面不空白）
 * @returns {Array} 模块分组（{title, items}）
 */
function fallbackModuleGroups()
{
  return modules.map(function (sec)
  {
    return { title: sec.title, items: sec.items.map(decorateItem) }
  })
}

/**
 * 异步取得养殖场列表（真实库 aqu_farm）
 * 附带 seaArea 字段（所属海域，按 sea_area_name 归类），供工作台构建海域树
 * @returns {Promise<Array>} 养殖场列表
 */
function getWorkbenchFarms()
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_FARM, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      return list.map(function (r)
      {
        return {
          id: r.id,
          name: r.farm_name || ('养殖场' + r.id),
          seaArea: r.sea_area_name || '未分类海域',
          sub: r.sea_area_name || '当前养殖场'
        }
      })
    })
}

/**
 * 异步取得工作台模块宫格分组
 * 数据来源：cx_func（99/10，sys=21）。新增或调整菜单只改库，前端不再追加分组。
 * 查库失败或库中无 sys=21 菜单时，退回内置 modules 兜底。
 * @returns {Promise<Array>} 模块分组（title/items）
 */
function getWorkbenchModules()
{
  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_FUNC, {
    args: [['sys', '=', WORKBENCH_SYS, 'and']],
    orderby: 'disporder ASC'
  })
    .then(toList)
    .then(function (rows)
    {
      const groups = buildModuleGroups(rows)
      return groups.length ? groups : fallbackModuleGroups()
    })
    .catch(function (e)
    {
      console.error('读取工作台菜单(cx_func sys=21)失败，使用内置兜底菜单:', e)
      return fallbackModuleGroups()
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getWorkbenchFarms,
  getWorkbenchModules
})