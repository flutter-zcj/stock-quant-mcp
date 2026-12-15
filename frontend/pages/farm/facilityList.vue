<style lang="scss" scoped>
.facility-list-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.fac-nav-back { font-weight: 400; }
.fac-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 40rpx; }
.fac-search-box { display: flex; align-items: center; gap: 20rpx; padding: 20rpx 28rpx; border: 1rpx solid #e4e9f0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.fac-search-box .s-ico { flex-shrink: 0; font-size: 30rpx; }
.fac-search-box .s-input { flex: 1; font-size: 28rpx; color: #262626; }
.fac-tabs { display: flex; flex-shrink: 0; gap: 16rpx; overflow-x: auto; padding-bottom: 4rpx; }
.fac-tabs::-webkit-scrollbar { display: none; }
.fac-tab { flex-shrink: 0; height: 64rpx; padding: 0 32rpx; border: 1rpx solid #e4e9f0; background: #fff; font-size: 26rpx; line-height: 64rpx; color: #595959; border-radius: 32rpx; transition: all 0.2s ease; }
.fac-tab.active { border-color: #1890ff; background: #1890ff; font-weight: 600; color: #fff; box-shadow: 0 4rpx 16rpx rgba(41, 121, 255, 0.26); }
.fac-stats { display: grid; gap: 16rpx; grid-template-columns: repeat(2, 1fr); }
.fac-tile { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 26rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 16rpx; }
.fac-tile .t-ico { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; font-size: 36rpx; color: #fff; border-radius: 20rpx; }
.fac-tile.b2 .t-ico { background: linear-gradient(135deg, #34C9A0 0%, #13C2C2 100%); }
.fac-tile.b1 .t-ico { background: linear-gradient(135deg, #5AA5FF 0%, #1890FF 100%); }
.fac-tile.b3 .t-ico { background: linear-gradient(135deg, #FFB25E 0%, #FA8C16 100%); }
.fac-tile.b4 .t-ico { background: linear-gradient(135deg, #8A93FF 0%, #5B63F0 100%); }
.fac-tile .t-info { display: flex; flex-direction: column; gap: 4rpx; }
.fac-tile .t-k { font-size: 24rpx; color: #8c8c8c; }
.fac-tile .t-v { font-size: 34rpx; font-weight: 700; line-height: 1; color: #262626; }
.fac-tile .t-v .unit { font-size: 22rpx; font-weight: 400; color: #8c8c8c; }
.facility-page-list { display: flex; flex-direction: column; gap: 24rpx; }
.fa-li-card { overflow: hidden; border-radius: 18rpx; }
</style>

<template>
  <view class="facility-list-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text class="fac-nav-back">‹</text></view>
      <text class="ds-nav-title">养殖设施管理</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="fac-content">
      <!-- 搜索设施编号/规格 -->
      <view class="fac-search-box">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索设施编号 / 规格"
          confirm-type="search"
          @input="handleSearch"
        />
      </view>

      <!-- 类型筛选 -->
      <view class="fac-tabs">
        <view
          class="fac-tab"
          :class="{ active: curType === t }"
          :key="t"
          v-for="t in typeTabs"
          @tap="switchType(t)"
        >
          <text>{{ t }}</text>
        </view>
      </view>

      <!-- 状态汇总 -->
      <view class="fac-stats">
        <view class="fac-tile b2">
          <view class="t-ico"><text>✔</text></view>
          <view class="t-info">
            <text class="t-k">空闲</text>
            <text class="t-v">{{ stats.free }}<text class="unit"> 个</text></text>
          </view>
        </view>
        <view class="fac-tile b1">
          <view class="t-ico"><text>🔒</text></view>
          <view class="t-info">
            <text class="t-k">占用</text>
            <text class="t-v">{{ stats.use }}<text class="unit"> 个</text></text>
          </view>
        </view>
        <view class="fac-tile b3">
          <view class="t-ico"><text>🔧</text></view>
          <view class="t-info">
            <text class="t-k">维修</text>
            <text class="t-v">{{ stats.fix }}<text class="unit"> 个</text></text>
          </view>
        </view>
        <view class="fac-tile b4">
          <view class="t-ico"><text>🏗</text></view>
          <view class="t-info">
            <text class="t-k">设施总数</text>
            <text class="t-v">{{ stats.total }}<text class="unit"> 个</text></text>
          </view>
        </view>
      </view>

      <!-- 设施列表 -->
      <view class="facility-page-list" v-if="list.length">
        <cx2-ismcard
          class="fa-li-card"
          :key="item.no"
          v-for="item in list"
          :attValue="item"
          :fldList="facilityFldList"
          :comTools="facilityTools"
          :comToolsBottom="true"
          :title="item.no"
          :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
          :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
          :elevation="4"
          @action-click="handleCardAction($event, item)"
        >
          <template #rightTop>
            <text class="ds-tag" :class="item.tag">{{ item.status }}</text>
          </template>
        </cx2-ismcard>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🛶</text></view>
        <text class="e-txt">暂无设施</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：FacilityList
 * 功能说明：大蚝产业基础信息平台移动端「养殖设施管理」列表页，还原原型 养殖设施管理.html。
 *           顶部蓝渐变导航 + 搜索框 + 类型横向筛选 + 状态汇总宫格，下方设施卡片列表
 *           （编号/状态/类型/规格/位置/批次 + 详情）。仅展示当前首页选中的养殖场数据。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array} typeTabs - 设施类型筛选标签（浮排/沉排/延绳吊养/滩涂插柱，取自设施类型字典 facility_type；不含「全部」）
 * @prop {String} curType - 当前选中的设施类型（默认第一个类型）
 * @prop {String} keyword - 搜索关键词（设施编号/规格）
 * @prop {Array} list - 当前展示的设施列表（含 tag 状态样式类）
 * @prop {Object} stats - 状态统计（free/use/fix/total）
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event switchType - 切换设施类型筛选
 * @event handleSearch - 关键词输入触发筛选
 * @event refreshList - 按当前养殖场/类型/关键词刷新列表与统计
 * @event goDetail - 点击卡片「详情」跳转设施详情
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原养殖设施管理列表页
 * 2026/10/13     毛健康      类型筛选去掉「全部」选项，默认选中第一个类型（浮排）
 * 2026/10/14     毛健康      去掉重复全量查询：进页面只查一次（loadData），
 *                         切类型/搜索改为本地过滤（原来每次都要重查当前养殖场全部设施）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/04     毛健康      补充列表刷新监听：新增/编辑保存返回后自动刷新列表，避免展示旧数据
 */

import '../../http/FacilityList.js'

export default
{
  name: 'FacilityList',

  data()
  {
    return {
      typeTabs: ['浮排', '沉排', '延绳吊养', '滩涂插柱'],
      curType: '',
      keyword: '',
      // allList 保存一次全量查询的结果，list 保存按类型/关键词过滤后的结果（过滤一律在内存里做）
      allList: [],
      list: [],
      stats: { free: 0, use: 0, fix: 0, total: 0 },
      /**
       * 卡片字段配置：colname 对应 item 对象属性名，namec 为展示名
       */
      facilityFldList: [
        { colname: 'no', namec: '编号' },
        { colname: 'type', namec: '类型' },
        { colname: 'spec', namec: '规格' },
        { colname: 'area', namec: '区域' },
        { colname: 'batch', namec: '关联批次' }
      ],
      /**
       * 卡片底部操作按钮配置（仅保留详情）
       */
      facilityTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff' }
      ]
    }
  },

  /**
   * 页面加载：默认选中第一个设施类型（本页不提供「全部」选项），再初始化设施列表
   */
  onLoad()
  {
    this.curType = this.typeTabs[0] || ''
    this.loadData()
    // 新增/编辑保存后回到本页时刷新列表
    uni.$on('refresh-facility-list', this.loadData)
  },

  onUnload()
  {
    uni.$off('refresh-facility-list', this.loadData)
  },

  methods:
  {
    /**
     * 加载当前养殖场的全部设施（进页面只查一次），随后按当前类型/关键词本地过滤
     */
    async loadData()
    {
      const saved = uni.getStorageSync('currentFarm')
      const farmId = (saved && saved.id) ? saved.id : null
      if (!farmId)
      {
        this.allList = []
        this.list = []
        this.stats = { free: 0, use: 0, fix: 0, total: 0 }
        return
      }
      this.allList = await uni.$g.api.getFacilityList(farmId)
      this.applyFilter()
    },

    /**
     * 按当前类型/关键词**本地**过滤（不查库）
     */
    applyFilter()
    {
      const result = uni.$g.api.filterFacility(this.allList, this.curType, this.keyword)
      this.list = result.list
      this.stats = result.stats
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * cx2-ismcard 卡片操作按钮点击分发（仅详情）
     * @param {Object} action - 点击的按钮（含 title）
     * @param {Object} item - 当前设施对象
     */
    handleCardAction(action, item)
    {
      if (action.title === '详情')
      {
        this.goDetail(item)
      }
    },

    /**
     * 切换设施类型筛选（本地过滤，不查库）
     * @param {String} type - 设施类型
     */
    switchType(type)
    {
      if (this.curType === type) return
      this.curType = type
      this.applyFilter()
    },

    /**
     * 关键词输入触发筛选（本地过滤，不查库）
     */
    handleSearch()
    {
      this.applyFilter()
    },

    /**
     * 按当前类型/关键词刷新列表与统计（本地过滤，不查库）
     */
    refreshList()
    {
      this.applyFilter()
    },

    /**
     * 点击卡片跳转设施详情
     * @param {Object} item - 设施对象
     */
    goDetail(item)
    {
      uni.navigateTo({ url: '/pages/farm/facilityDetail?id=' + item.no })
    }
  }
}
</script>
