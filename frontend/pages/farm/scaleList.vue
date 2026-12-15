<style lang="scss" scoped>
.scale-list-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.scale-nav { position: sticky; display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; top: 0; z-index: 100; height: 100rpx; height: calc(100rpx + var(--status-bar-height, 0px)); box-sizing: border-box; padding: 20rpx 24rpx; padding-top: calc(20rpx + var(--status-bar-height, 0px)); background: linear-gradient(90deg, #4E8CF0 0%, #1E72DE 55%, #1058C2 100%); box-shadow: 0 4rpx 20rpx rgba(10, 42, 120, 0.20); }
.nav-left { display: flex; align-items: center; min-width: 88rpx; }
.nav-bak { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 64rpx; height: 64rpx; border: 1rpx solid rgba(255, 255, 255, 0.24); background: rgba(255, 255, 255, 0.16); font-size: 44rpx; line-height: 1; color: #fff; border-radius: 50%; }
.nav-title { flex: 1; overflow: hidden; font-size: 32rpx; font-weight: 600; color: #fff; letter-spacing: 1rpx; text-align: center; white-space: nowrap; text-overflow: ellipsis; text-shadow: 0 2rpx 4rpx rgba(0, 20, 60, 0.18); }
.nav-right { min-width: 88rpx; }
.app-body { display: flex; flex: 1; flex-direction: column; padding: 0 0 40rpx; }
.grp-title { display: flex; align-items: center; gap: 16rpx; box-sizing: border-box; width: 100%; padding: 20rpx 24rpx; margin: 0 24rpx; background: #fff; font-size: 30rpx; font-weight: 600; line-height: 1; color: #333; }
.grp-title::before { flex-shrink: 0; width: 8rpx; height: 32rpx; background: #4E8CF0; content: ''; border-radius: 4rpx; }
.grp-title.last-update { justify-content: flex-end; box-sizing: border-box; margin: 0; font-size: 26rpx; font-weight: 400; color: #909399; }
.grp-title.last-update::before { display: none; }
.form { overflow: visible; padding: 4rpx 28rpx; border: 1rpx solid #eef1f6; margin: 20rpx 24rpx; background: #fff; box-shadow: 0 2rpx 12rpx rgba(23, 33, 58, 0.05); border-radius: 20rpx; }
.field { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 24rpx; min-height: auto; padding: 20rpx 0; }
.field + .field { border-top: 1rpx solid #F3F5F9; }
.f-label { display: flex; flex: 0 0 192rpx; flex-shrink: 0; align-items: center; padding-right: 12rpx; font-size: 30rpx; color: #303133; white-space: nowrap; }
.f-con { display: flex; flex: 1; align-items: center; justify-content: flex-end; }
.f-ph { flex-shrink: 0; font-size: 28rpx; color: #262626; }
.f-unit { flex-shrink: 0; margin-left: 6rpx; font-size: 24rpx; color: #909399; }
.type-card { padding: 24rpx 28rpx 4rpx; border: 1rpx solid #eef1f6; margin: 20rpx 24rpx; background: #fff; box-shadow: 0 2rpx 12rpx rgba(23, 33, 58, 0.05); border-radius: 20rpx; }
.tc-head { display: flex; align-items: center; gap: 16rpx; padding-bottom: 20rpx; border-bottom: 1rpx solid #F3F5F9; }
.tc-ic { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 64rpx; height: 64rpx; color: #fff; box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.20); border-radius: 16rpx; }
.tc-ic.b1 { background: linear-gradient(135deg, #5b8def, #7aa8ff); }
.tc-ic.b2 { background: linear-gradient(135deg, #3ea06b, #7fd0a0); }
.tc-ic.b3 { background: linear-gradient(135deg, #f0a64b, #ffc480); }
.tc-ic.b4 { background: linear-gradient(135deg, #9b6bdf, #c39bff); }
.tc-name { font-size: 32rpx; font-weight: 600; color: #262626; }
.tc-grid { display: grid; gap: 24rpx 20rpx; grid-template-columns: repeat(2, 1fr); padding: 24rpx 0; }
.tc-item { display: flex; flex-direction: column; gap: 8rpx; min-width: 0; }
.tc-k { font-size: 26rpx; color: #909399; }
.tc-v { overflow: hidden; font-size: 34rpx; font-weight: 700; line-height: 1.2; color: #262626; white-space: nowrap; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.tc-v .unit { margin-left: 4rpx; font-size: 22rpx; font-weight: 400; color: #909399; }
.tc-v.tc-txt { font-size: 30rpx; font-weight: 600; }
.tc-v.free { color: #52c41a; }
</style>

<template>
  <view class="scale-list-page">
    <!-- 顶部导航：还原原型 .nav -->
    <view class="scale-nav">
      <view class="nav-left"><view class="nav-bak" @click="handleBack">‹</view></view>
      <view class="nav-title">养殖场规模管理</view>
      <view class="nav-right"></view>
    </view>

    <view class="app-body" v-if="curScale">
      <!-- 基本信息 -->
      <view class="grp-title">基本信息</view>
      <view class="form">
        <view class="field">
          <view class="f-label">养殖场</view>
          <view class="f-con">
            <text class="f-ph" style="font-weight: 600;">{{ curScale.farmName }}</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">养殖品种</view>
          <view class="f-con"><text class="f-ph">{{ curScale.breed || '—' }}</text></view>
        </view>
        <view class="field">
          <view class="f-label">养殖密度</view>
          <view class="f-con">
            <text class="f-ph">{{ curScale.density || '—' }}</text><text class="f-unit">条/㎡</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">确权面积</view>
          <view class="f-con">
            <text class="f-ph">{{ formatNumber(curScale.seaArea) }}</text><text class="f-unit">㎡</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">设施面积</view>
          <view class="f-con">
            <text class="f-ph">{{ formatNumber(curScale.facilityArea) }}</text><text class="f-unit">㎡</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">占用面积</view>
          <view class="f-con">
            <text class="f-ph">{{ formatNumber(curScale.occupiedArea) }}</text><text class="f-unit">㎡</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">剩余可分配面积</view>
          <view class="f-con">
            <text class="f-ph">{{ formatNumber(curScale.remainArea) }}</text><text class="f-unit">㎡</text>
          </view>
        </view>
        <view class="field">
          <view class="f-label">申报合计</view>
          <view class="f-con"><text class="f-ph">{{ formatNumber(curScale.declaredTotal) }}</text></view>
        </view>
        <view class="field">
          <view class="f-label">已占用</view>
          <view class="f-con"><text class="f-ph">{{ formatNumber(curScale.occupied) }}</text></view>
        </view>
        <view class="field">
          <view class="f-label">空闲可用</view>
          <view class="f-con"><text class="f-ph">{{ formatNumber(curScale.free) }}</text></view>
        </view>
      </view>

      <!-- 规模信息：按类型展示信息卡（当前养殖场存在的类型才展示） -->
      <view class="grp-title">规模信息</view>
      <view
        class="type-card"
        :key="t.type"
        v-for="(t, i) in curScale.types"
      >
        <view class="tc-head">
          <view class="tc-ic" :class="'b' + (i % 4 + 1)">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="#fff"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect
                x="3"
                y="6"
                width="18"
                height="12"
                rx="1.5"
              />
              <line
                x1="3"
                y1="11"
                x2="21"
                y2="11"
              />
              <line
                x1="3"
                y1="14"
                x2="21"
                y2="14"
              />
            </svg>
          </view>
          <text class="tc-name">{{ t.type }}</text>
        </view>
        <view class="tc-grid">
          <view class="tc-item">
            <text class="tc-k">申报数量</text>
            <view class="tc-v">{{ formatNumber(t.declaredCount) }}</view>
          </view>
          <view class="tc-item">
            <text class="tc-k">单个标准面积</text>
            <view class="tc-v">{{ formatNumber(t.stdArea) }}<text class="unit"> ㎡</text></view>
          </view>
          <view class="tc-item">
            <text class="tc-k">规格尺寸</text>
            <view class="tc-v tc-txt">{{ t.spec || '—' }}</view>
          </view>
          <view class="tc-item">
            <text class="tc-k">材质</text>
            <view class="tc-v tc-txt">{{ t.material || '—' }}</view>
          </view>
          <view class="tc-item">
            <text class="tc-k">承重能力</text>
            <view class="tc-v">{{ formatNumber(t.loadCapacity) }}<text class="unit"> kg</text></view>
          </view>
          <view class="tc-item">
            <text class="tc-k">面积合计</text>
            <view class="tc-v">{{ formatNumber(t.totalArea) }}<text class="unit"> ㎡</text></view>
          </view>
          <view class="tc-item">
            <text class="tc-k">已占用</text>
            <view class="tc-v">{{ formatNumber(t.occupied) }}</view>
          </view>
          <view class="tc-item">
            <text class="tc-k">空闲可用</text>
            <view class="tc-v free">{{ formatNumber(t.free) }}</view>
          </view>
        </view>
      </view>

      <!-- 最后更新 -->
      <view class="grp-title last-update">最后更新：{{ curScale.updateTime }}</view>
    </view>
  </view>
</template>

<script>
import '../../http/ScaleList.js'

/**
 * 组件名称：ScaleList
 * 功能说明：大蚝产业基础信息平台移动端「养殖场规模管理」页，还原原型 养殖场规模管理.html。
 *           展示当前养殖场的 基本信息（养殖场/品种/密度/确权面积/设施面积/占用面积/剩余可分配面积/
 *           申报合计/已占用/空闲可用）与 规模信息（按 浮排/沉排/延绳吊养/滩涂插柱 类型展示信息卡，
 *           展示申报数量/单个标准面积/规格尺寸/材质/承重能力/面积合计/已占用/空闲可用）及最后更新时间。
 *           数据源为底层 aqu_farm（major=201, minor=2）+ aqu_facility_structure（major=201, minor=4）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} curScale - 当前养殖场的规模详情（含 基本信息/各类型信息卡/更新时间）
 *
 * 事件说明：
 * @event loadData - 加载当前养殖场的规模详情
 * @event handleBack - 返回上一页
 * @event formatNumber - 数字千分位格式化
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建
 * 2026/09/15     毛健康      还原原型：改为单养殖场规模详情样式，移除筛选与列表编辑删除
 * 2026/10/09     毛健康      基本信息补充面积/数量指标，规模信息改为按类型展示信息卡，移除分配情况
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

export default
{
  name: 'ScaleList',

  data()
  {
    return {
      curScale: null
    }
  },

  /**
   * 页面加载：获取当前养殖场的规模信息
   */
  onLoad()
  {
    this.loadData()
  },

  methods:
  {
    /**
     * 加载当前养殖场的规模详情
     * 优先使用工作台选中的养殖场（storage 传递），仅查询该养殖场数据；
     * 无选中时兜底取列表首个养殖场
     */
    async loadData()
    {
      const saved = uni.getStorageSync('currentFarm')
      let farmId = (saved && saved.id) ? saved.id : null
      if (!farmId)
      {
        const farms = await uni.$g.api.getScaleFarms()
        if (!farms.length)
        {
          this.curScale = null
          return
        }
        farmId = farms[0].id
      }
      this.curScale = await uni.$g.api.getScaleDetail(farmId)
    },

    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack({
        fail: function ()
        {
          uni.reLaunch({ url: '/pages/workbench/workbench' })
        }
      })
    },

    /**
     * 数字千分位格式化
     * @param {Number|String} n - 数字
     * @returns {String} 千分位字符串
     */
    formatNumber(n)
    {
      const v = Number(n) || 0
      return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }
  }
}
</script>
