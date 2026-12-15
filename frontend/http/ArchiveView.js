/**
 * ArchiveView.js - 养殖档案查看（完整档案视图）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「档案查看」页提供某养殖场的档案模块列表（放苗登记 / 生长测量 /
 *           水质监测 / 健康评估 / 气象监测 / 用药记录 / 采收记录，各模块含标题、子说明、图标与渐变背景），
 *           数据来源：aqu_farm（_major=201 / _minor=2 养殖场实体）取养殖场显示名称，
 *           通过 Object.assign 注册到 uni.$g.api，页面统一以 uni.$g.api.xxx() 调用。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getArchiveView - 按养殖场编号异步取得该场的档案模块列表（含养殖场显示名称）
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（养殖场名本地映射 mock）
 * 26-10-12     毛健康      养殖场名去掉硬编码回退，未命中时取真实库值/传入编号
 */

/**
 * 档案模块集合（对齐原型养殖档案查看.html 的 7 个档案模块：标题 / 子说明 / 矢量图标 / 彩色渐变背景）
 * 每个模块的 moduleKey 与档案详情变体页 getRecordDetail 的 module 参数一一对应，
 * page 为本模块对应的档案详情变体页路由，viewModule 按 page 跳转。
 * @type {Array}
 */
const MODULES = [
  { key: 'release',  moduleKey: 'inception', page: '/pages/archive/detailSeeding', title: '放苗登记', sub: '播种',                 ico: '🌱', bg: 'linear-gradient(135deg, #34D399 0%, #10B981 100%)' },
  { key: 'grow',     moduleKey: 'growth',    page: '/pages/archive/detailGrowth',   title: '生长测量', sub: '阶段性体长体重记录',   ico: '📏', bg: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)' },
  { key: 'water',    moduleKey: 'water',     page: '/pages/archive/detailWater',    title: '水质监测', sub: '水温/盐度/溶氧/pH',    ico: '💧', bg: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)' },
  { key: 'health',   moduleKey: 'health',    page: '/pages/archive/detailHealth',   title: '健康评估', sub: '综合得分与健康状态',   ico: '🩺', bg: 'linear-gradient(135deg, #FB7185 0%, #F43F5E 100%)' },
  { key: 'weather',  moduleKey: 'weather',   page: '/pages/archive/detailWeather',  title: '气象监测', sub: '风速/降水/温度',       ico: '🌪️', bg: 'linear-gradient(135deg, #A78BFA 0%, #8B5CF6 100%)' },
  { key: 'medicine', moduleKey: 'drug',      page: '/pages/archive/detailDrug',     title: '用药记录', sub: '渔药投放',             ico: '💊', bg: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)' },
  { key: 'harvest',  moduleKey: 'harvest',   page: '/pages/archive/detailHarvest',  title: '采收记录', sub: '成品采收',             ico: '🦪', bg: 'linear-gradient(135deg, #2DD4BF 0%, #14B8A6 100%)' }
]

/**
 * 异步取得某养殖场完整档案视图（养殖场显示名称 + 档案模块列表）
 * 养殖场名称取自真实库 aqu_farm（major=201, minor=2），未命中回退展示默认名称。
 * @param {String} farmNo - 养殖场编号（未传则返回默认）
 * @param {String} [batch] - 批次号（仅透传，供详情跳转使用）
 * @returns {Promise<Object>} { farmName: 养殖场显示名称, modules: 档案模块列表 }
 */
function getArchiveView(farmNo, batch)
{
  return uni.cxapp.DataSvr.query(201, 2, { args: [['id', '>', 0, null]] })
    .then(function (ret)
    {
      const list = Array.isArray(ret) ? ret : (ret.data || [])
      let farmName = farmNo || ''
      const row = list.find(function (r) { return String(r.id) === String(farmNo) || r.farm_no === farmNo })
      if (row)
      {
        farmName = (row.farm_name || '') + (row.sea_area_name ? ' ' + row.sea_area_name : '')
      }
      return {
        farmName: farmName,
        batch: batch || '',
        modules: MODULES.map(function (mod) { return Object.assign({}, mod) })
      }
    })
    .catch(function (e)
    {
      console.error('查询养殖场档案视图失败:', e)
      return { farmName: farmNo || '', batch: batch || '', modules: MODULES.map(function (mod) { return Object.assign({}, mod) }) }
    })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api, {
  getArchiveView
})