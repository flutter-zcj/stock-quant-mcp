<style lang="scss" scoped>
.workbench-page { position: relative; display: flex; flex-direction: column; box-sizing: border-box; width: 100%; min-height: 100vh; padding-top: var(--status-bar-height, 0px); background: #f5f5f5; }
.wb-banner { position: relative; width: 100%; min-height: 322rpx; background-color: #f7f9fc; aspect-ratio: 21 / 9; }
/* #ifdef APP-PLUS */
.wb-banner { height: 322rpx; }
/* #endif */
.wb-hello { position: absolute; display: flex; flex-direction: column; gap: 10rpx; left: 64rpx; right: 320rpx; bottom: 140rpx; z-index: 15; }
.wb-hello .wh-title { overflow: hidden; font-size: 40rpx; font-weight: 700; color: #ffffff; text-shadow: 0 2rpx 12rpx rgba(6, 32, 78, 0.45); white-space: nowrap; text-overflow: ellipsis; }
.wb-hello .wh-sub { overflow: hidden; font-size: 26rpx; color: rgba(255, 255, 255, 0.92); text-shadow: 0 2rpx 10rpx rgba(6, 32, 78, 0.45); white-space: nowrap; text-overflow: ellipsis; }
.farm-switch { position: absolute; display: flex; align-items: center; gap: 16rpx; left: 64rpx; right: 64rpx; bottom: 40rpx; z-index: 20; padding: 16rpx 24rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2px 8px rgba(10, 42, 120, 0.08); border-radius: 20rpx; }
.farm-switch .fs-icon { flex-shrink: 0; font-size: 28rpx; color: #1890ff; }
.farm-switch .fs-name { flex: 1; overflow: hidden; min-width: 0; font-size: 26rpx; font-weight: 400; color: #666; white-space: nowrap; text-overflow: ellipsis; }
.farm-switch .fs-arw { display: flex; flex-shrink: 0; align-items: center; font-size: 20rpx; color: #8c8c8c; transition: transform 0.2s ease; }
.farm-switch .fs-arw.open { transform: rotate(180deg); }
.wb-content { position: relative; display: flex; flex-direction: column; z-index: 5; padding: 0 32rpx 160rpx; margin-top: 24rpx; }
.wb-content ::v-deep .menu { padding-top: 0; margin-bottom: 32rpx; background: transparent; box-shadow: none; }
.wb-content ::v-deep .menu:last-child { margin-bottom: 0; }
.pi-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.pi-head { display: flex; align-items: center; gap: 16rpx; padding: 24rpx 24rpx 16rpx; }
.pi-head::before { flex-shrink: 0; width: 6rpx; height: 28rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
.pi-tit { flex: 1; overflow: hidden; min-width: 0; font-size: 28rpx; font-weight: 600; color: #262626; white-space: nowrap; text-overflow: ellipsis; }
.pi-grid { display: grid; gap: 12rpx; grid-template-columns: repeat(4, 1fr); padding: 12rpx 16rpx 24rpx; border-top: 1rpx solid #f3f5f9; background: #ffffff; }
.pi-item { display: flex; flex-direction: column; align-items: center; gap: 14rpx; padding: 12rpx 4rpx 8rpx; border-radius: 16rpx; }
.pi-item:active { background: #e6f7ff; transform: scale(0.97); }
.q-ico { display: flex; align-items: center; justify-content: center; width: 88rpx; height: 88rpx; font-size: 40rpx; color: #ffffff; box-shadow: 0 6rpx 16rpx rgba(22, 88, 180, 0.18); border-radius: 24rpx; }
.q-name { font-size: 28rpx; color: #4A5468; white-space: nowrap; }
.farm-drop-panel { padding: 24rpx 32rpx 48rpx; background: #ffffff; }
.fname-title { display: flex; align-items: center; justify-content: space-between; padding: 8rpx 0 24rpx; font-size: 32rpx; font-weight: 600; color: #262626; }
/* scroll-view 必须有确定高度才会滚动，max-height 在 App 端不会生效 */
.farm-drop-list { height: 50vh; }
.fd-group + .fd-group { margin-top: 12rpx; }
.fd-group-head { display: flex; align-items: center; gap: 12rpx; padding: 20rpx 24rpx; background: #f5f8fd; border-radius: 16rpx; }
.fd-group-name { flex: 1; overflow: hidden; min-width: 0; font-size: 28rpx; font-weight: 600; color: #262626; white-space: nowrap; text-overflow: ellipsis; }
.fd-group-count { flex-shrink: 0; font-size: 24rpx; color: #8c8c8c; }
.fd-group-arw { flex-shrink: 0; font-size: 22rpx; color: #8c8c8c; transition: transform 0.2s ease; }
.fd-group-arw.open { transform: rotate(180deg); }
.fd-group-body { padding: 8rpx 0 0 12rpx; }
.fd-item { display: flex; align-items: center; gap: 20rpx; padding: 28rpx 24rpx; border-radius: 16rpx; }
.fd-item + .fd-item { margin-top: 8rpx; }
.fd-item.active { background: #e6f7ff; }
.fd-check { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 40rpx; height: 40rpx; border: 2rpx solid #d9e6fb; font-size: 26rpx; color: #1890ff; border-radius: 50%; }
.fd-item.active .fd-check { border-color: #1890ff; }
.fd-main { flex: 1; min-width: 0; }
.fd-name { font-size: 30rpx; font-weight: 500; color: #262626; }
.fd-sub { margin-top: 4rpx; font-size: 24rpx; color: #8c8c8c; }
</style>

<template>
  <view class="workbench-page">
    <!-- 顶部 banner 背景图 + 欢迎信息 + 底部养殖场切换胶囊 -->
    <view class="wb-banner" :style="bannerStyle">
      <view class="wb-hello">
        <text class="wh-title">欢迎登录，{{ userName }}</text>
        <text class="wh-sub">{{ curFarm.name || '加载中…' }}</text>
      </view>
      <view class="farm-switch" @click="openFarmDrop">
        <text class="fs-icon">🏡</text>
        <text class="fs-name">{{ curFarm.name || '加载中…' }}</text>
        <text class="fs-arw" :class="{ open: showFarmDrop }">▾</text>
      </view>
    </view>

    <!-- 全量模块菜单（cx1-menu 分组 + 插槽还原原型 pi-card） -->
    <view class="wb-content" id="rbModules">
      <cx1-menu v-if="menuData.length" :initSvrInfo="menuData">
        <template #item="{ item }">
          <view class="pi-card">
            <view class="pi-head">
              <text class="pi-tit">{{ item.namec }}</text>
            </view>
            <view class="pi-grid">
              <view
                class="pi-item"
                :key="menu.name"
                v-for="menu in item.children"
                @click="goModule(menu)"
              >
                <view class="q-ico" :style="{ background: menu.bg }">
                  <text>{{ menu.ico }}</text>
                </view>
                <text class="q-name">{{ menu.name }}</text>
              </view>
            </view>
          </view>
        </template>
      </cx1-menu>
    </view>

    <!-- 🚀 底部 TabBar -->
    <ds-tabbar active="home" />

    <!-- 🚀 AI 对话悬浮窗 -->
    <ds-aifloat />

    <!-- 🚀 养殖场下拉选择 -->
    <u-popup
      :show="showFarmDrop"
      mode="bottom"
      :round="16"
      @close="showFarmDrop = false"
    >
      <view class="farm-drop-panel">
        <view class="fname-title">
          <text>切换养殖场</text>
        </view>
        <!-- App 端普通 view 的 overflow 滚动不可靠，列表必须用 scroll-view 且给定高度 -->
        <scroll-view class="farm-drop-list" scroll-y>
          <view
            class="fd-group"
            :key="g.area"
            v-for="g in farmTree"
          >
            <view class="fd-group-head" @click="toggleArea(g.area)">
              <text class="fd-group-name">{{ g.area }}</text>
              <text class="fd-group-count">{{ g.farms.length }} 个</text>
              <text class="fd-group-arw" :class="{ open: isAreaOpen(g.area) }">▾</text>
            </view>
            <view class="fd-group-body" v-if="isAreaOpen(g.area)">
              <view
                class="fd-item"
                :class="{ active: curFarm.id === f.id }"
                :key="f.id"
                v-for="f in g.farms"
                @click="selectFarm(f)"
              >
                <view class="fd-check">
                  <text v-if="curFarm.id === f.id">✓</text>
                </view>
                <view class="fd-main">
                  <view class="fd-name">{{ f.name }}</view>
                  <view class="fd-sub">{{ f.sub }}</view>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </u-popup>
  </view>
</template>

<script>
import '../../http/Workbench.js'

/**
 * 组件名称：Workbench
 * 功能说明：大蚝产业基础信息平台移动端「工作台」页，还原原型 工作台.html。
 *           顶部为背景图 banner（bnner.png，21:9，contain），底部内嵌养殖场切换胶囊；
 *           下方全量模块菜单使用底层 cx1-menu 组件分组展示，分组与入口都来自 cx_func（sys=21），
 *           通过插槽自定义渲染原型 pi-card（标题 + 4 列 icon+name 宫格），宫格项点击跳转。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array} farms - 养殖场列表（来自 uni.$g.api.getWorkbenchFarms）
 * @prop {Array} farmTree - 养殖场海域树（按 seaArea 分组：{area, farms}）
 * @prop {Object} expandedAreas - 各海域分组展开状态映射（area → Boolean）
 * @prop {Array} modules - 工作台模块宫格分组（来自 uni.$g.api.getWorkbenchModules）
 * @prop {Object} curFarm - 当前选中的养殖场
 * @prop {Boolean} showFarmDrop - 是否展示养殖场下拉弹层
 *
 * 事件说明：
 * @event loadData - 加载养殖场列表与模块宫格数据
 * @event openFarmDrop - 打开养殖场下拉弹层
 * @event selectFarm - 选择并切换养殖场
 * @event goModule - 宫格项点击跳转对应页面
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原工作台原型
 * 2026/10/15     毛健康      banner 背景图改为运行时按打包基础路径取地址（H5 跟随部署子目录），
 *                         修复子路径部署时 /static/... 站点根绝对路径导致的图片 404
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/30     Marvin      个人中心改回底部 Tab，去掉 banner 右上角入口
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/19     毛健康      禅道 #79249：banner 背景图里写死了「欢迎登录，张某 / 养殖户·钦州港1号蚝排」，
 *                         换成无文字的底图，欢迎语与养殖场名改为按当前登录用户和真实养殖场渲染
 * 2026/11/19     毛健康      修复 App 端「切换养殖场」弹层无法上下滑动：列表改用 scroll-view 并给定固定高度
 * 2026/12/11     毛健康      修复 App 端工作台头部 banner 依赖 aspect-ratio 导致高度塌陷、欢迎信息栏被顶出屏幕上方
 */

/**
 * 顶部 banner 背景图地址
 * 背景：H5 产物 index.html 自身即用相对地址（./static/...）引用静态资源，
 *      故 banner 也用同样口径的地址——写成站点根绝对路径 /static/... 时，
 *      部署在子目录（如 /gisgxdh/）下会请求到站点根而 404，表现为背景图不加载。
 * H5：跟随打包基础路径（manifest.h5.publicPath，经 import.meta.env.BASE_URL 取得）拼相对地址；
 * 小程序 / App：静态资源在包内，沿用包内绝对路径 /static/...
 * @returns {String} 图片地址
 */
function bannerImageUrl()
{
  // #ifdef H5
  const base = (import.meta.env && import.meta.env.BASE_URL) || './'
  return base.replace(/\/*$/, '/') + 'static/images/bnner-bg.jpg'
  // #endif
  // #ifndef H5
  return '/static/images/bnner-bg.jpg'
  // #endif
}

export default
{
  name: 'Workbench',

  data()
  {
    return {
      farms: [],
      farmTree: [],
      expandedAreas: {},
      modules: [],
      menuData: [],
      userName: '',
      curFarm: { id: '', name: '', sub: '当前养殖场' },
      showFarmDrop: false
    }
  },

  computed:
  {
    /**
     * banner 背景样式（地址见 bannerImageUrl：H5 跟随部署目录，小程序/App 用包内路径）
     * @returns {Object} 背景样式对象
     */
    bannerStyle()
    {
      return {
        backgroundImage: 'url("' + bannerImageUrl() + '")',
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat'
      }
    }
  },

  /**
   * 页面加载：获取工作台数据
   */
  onLoad()
  {
    this.userName = this.currentUserName()
    this.loadData()
  },

  methods:
  {
    /**
     * 将模块宫格分组（modules: {title, items}）转换为 cx1-menu 需要的扁平 initSvrInfo 结构：
     * 一级菜单项 grp=''（即各分组标题），二级菜单项 grp=一级 name（namee 兜底），
     * cx1-menu 内部按 grp 聚合出 children 并按 disporder 排序
     * @param {Array} data - 工作台模块宫格分组（{title, items}）
     * @returns {Array} 扁平菜单数据（namec/grp/name/namee + 各菜单 ico/bg/path/link/disporder）
     */
    toMenuData(data)
    {
      const out = []
      ;(data || []).forEach(function (sec, si)
      {
        out.push({
          grp: '',
          name: sec.title,
          namee: sec.title,
          namec: sec.title,
          minior: si
        })
        ;(sec.items || []).forEach(function (it, i)
        {
          out.push(Object.assign({}, it, {
            grp: sec.title,
            disporder: i
          }))
        })
      })
      return out
    },

    /**
     * 将养殖场列表按所属海域构建为树结构
     * @param {Array} farms - 养殖场列表（含 seaArea 字段）
     * @returns {Array} 海域分组数组（{area, farms}）
     */
    buildFarmTree(farms)
    {
      const groups = []
      const index = {}
      ;(farms || []).forEach(function (f)
      {
        const area = f.seaArea || '未分类海域'
        if (!index[area])
        {
          index[area] = { area: area, farms: [] }
          groups.push(index[area])
        }
        index[area].farms.push(f)
      })
      return groups
    },

    /**
     * 展开/收起指定海域分组
     * @param {String} area - 海域名称
     */
    toggleArea(area)
    {
      this.expandedAreas = Object.assign({}, this.expandedAreas, { [area]: !this.expandedAreas[area] })
    },

    /**
     * 判断指定海域分组是否展开
     * @param {String} area - 海域名称
     * @returns {Boolean} 是否展开
     */
    isAreaOpen(area)
    {
      return !!this.expandedAreas[area]
    },

    /**
     * 当前登录用户显示名（优先姓名，退回账号）
     * banner 上的欢迎语不能再写死「张某」，否则与实际登录账号不一致
     * @returns {String} 用户名
     */
    currentUserName()
    {
      try
      {
        const u = (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
        return u.name || u.no || '用户'
      }
      catch (e)
      {
        return '用户'
      }
    },

    /**
     * 加载养殖场列表与模块宫格数据
     */
    async loadData()
    {
      const farms = await uni.$g.api.getWorkbenchFarms()
      const modules = await uni.$g.api.getWorkbenchModules()
      this.farms = farms
      this.farmTree = this.buildFarmTree(farms)
      this.modules = modules
      this.menuData = this.toMenuData(modules)
      if (farms.length)
      {
        this.curFarm = farms[0]
        uni.setStorageSync('currentFarm', this.curFarm)
        // 默认展开当前养殖场所属海域分组
        this.expandedAreas = { [farms[0].seaArea || '未分类海域']: true }
      }
    },

    /**
     * 打开养殖场下拉弹层
     */
    openFarmDrop()
    {
      this.showFarmDrop = true
    },

    /**
     * 选择并切换养殖场
     * @param {Object} f - 选中的养殖场对象
     */
    selectFarm(f)
    {
      this.curFarm = f
      uni.setStorageSync('currentFarm', f)
      this.showFarmDrop = false
    },

    /**
     * 宫格项点击跳转对应页面
     * 加工环节（清洗/开壳/消毒/速冻/杀菌）先跳批次选择页，由批次选择页再进入环节录入页，
     * 因此这里需把环节名 link 与目标页标识 target 一并透传。
     * @param {Object} item - 宫格项（含 path/link/target）
     */
    goModule(item)
    {
      const qs = []
      if (item.link)
      {
        qs.push('link=' + encodeURIComponent(item.link))
      }
      if (item.target)
      {
        qs.push('target=' + encodeURIComponent(item.target))
      }
      const joiner = item.path.indexOf('?') >= 0 ? '&' : '?'
      const url = item.path + (qs.length ? joiner + qs.join('&') : '')
      uni.navigateTo({ url, fail: function () { uni.showToast({ title: '页面建设中', icon: 'none' }) } })
    }
  }
}
</script>
