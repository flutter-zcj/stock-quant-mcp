<style lang="scss" scoped>
.arc-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 96rpx; }
.tv-list { display: flex; flex-direction: column; gap: 24rpx; }
.arc-card { overflow: hidden; border-radius: 18rpx; }
</style>

<template>
  <view class="ds-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">养殖档案</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区：批次档案卡片列表 -->
    <view class="arc-content">
      <view class="tv-list" v-if="batches.length">
        <cx2-ismcard
          class="arc-card"
          :key="r.batch"
          v-for="r in batches"
          comToolsBottom
          :attValue="r"
          :fldList="archFldList"
          :comTools="archTools(r)"
          :title="cardTitle(r)"
          :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
          :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
          :elevation="4"
          @action-click="handleCardAction"
        >
          <!-- 右上：仅保留状态标签 -->
          <template #rightTop>
            <text class="ds-tag" :class="r.statusTag">{{ r.status }}</text>
          </template>
        </cx2-ismcard>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>📁</text></view>
        <text class="e-txt">暂无养殖档案</text>
        <text class="e-sub">暂无批次档案记录</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：Archive
 * 功能说明：大蚝产业基础信息平台移动端「养殖档案」只读展示页，100% 还原 养殖档案.html。
 *           页面展示批次卡片列表，每张批次卡展示批次号「品种（阶段）」标题、状态/阶段标签、
 *           投放|规格|数量元信息及「属性查看」「档案溯源」两个操作入口；页面为只读展示，不含
 *           新增/录入/筛选操作。onLoad 读取养殖场编号并加载对应批次列表。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {String} farmNo      - 养殖场编号（onLoad 从 ?farmNo 读取）
 * @data {Array}  batches     - 批次卡片列表（批次号/品种阶段标题/状态阶段标签/投放规格数量）
 * @data {Array}  archFldList - 批次卡片元信息字段配置（投放/期次/规格/数量）
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event loadBatches - 按养殖场编号加载批次卡片列表
 * @event handleCardAction - 点击卡片右侧工具按钮，按标题分发到属性查看 / 档案溯源
 * @event viewDetail - 点击「属性查看」跳转档案详情
 * @event viewArchive - 点击「档案溯源」跳转档案溯源页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原养殖档案全周期档案展示页
 * 2026/09/15     毛健康      按原型改为批次卡片列表展示
 * 2026/10/13     毛健康      卡片操作「查看档案」更名为「档案溯源」
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/23     毛健康      代码评审整改：清理 style 块内注释；头部注释 data 变量由 @prop 改为
 *                       @data 变量说明节；navigateTo url 由 + 拼接改为模板字符串；
 *                       模板内联标题拼接提取为 cardTitle 方法
 */

import '../../http/Archive.js'

export default
{
  name: 'Archive',

  data()
  {
    return {
      farmNo: '',
      batches: [],
      /** 卡片元信息字段：投放 | 期次 | 规格 | 数量 */
      archFldList: [
        { colname: 'dateKey', namec: '投放' },
        { colname: 'stage', namec: '期次' },
        { colname: 'spec', namec: '规格' },
        { colname: 'qty', namec: '数量' }
      ]
    }
  },

  /**
   * 页面加载：读取入口参数并加载批次卡片列表
   * @param {Object} options - onLoad 参数（farmNo/id 养殖场编号）
   */
  onLoad(options)
  {
    this.farmNo = (options && (options.farmNo || options.id)) || ''
    this.loadBatches()
  },

  methods:
  {
    /**
     * 批次卡片标题（批次号 + 品种阶段标题）
     * @param {Object} r - 批次卡（含 batch 批次号 / title 品种阶段标题）
     * @returns {String} 卡片标题
     */
    cardTitle(r)
    {
      return r.batch + r.title
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 按养殖场编号加载批次卡片列表
     */
    async loadBatches()
    {
      this.batches = await uni.$g.api.getArchiveBatches(this.farmNo)
    },

    /**
     * 卡片工具按钮配置：右侧「属性查看」「档案溯源」（挂载当前记录到 data 以便回传定位）
     * @param {Object} r - 批次卡（含 batch 批次号 / farmNo 养殖场编号）
     * @returns {Array} 按钮配置数组
     */
    archTools(r)
    {
      return [
        { title: '属性查看', data: r },
        { title: '档案溯源', data: r }
      ]
    },

    /**
     * 点击卡片右侧工具按钮：按标题分发到属性查看 / 档案溯源
     * @param {Object} action - 点击的按钮对象（含 title 与 data）
     */
    handleCardAction(action)
    {
      if (!action) return
      if (action.title === '属性查看')
      {
        this.viewDetail(action.data)
      }
      else if (action.title === '档案溯源')
      {
        this.viewArchive(action.data)
      }
    },

    /**
     * 点击「属性查看」跳转档案详情
     * @param {Object} record - 批次卡（含 batch 批次号 / farmNo 养殖场编号）
     */
    viewDetail(record)
    {
      const farm = record.farmNo || this.farmNo
      uni.navigateTo({
        url: `/pages/archive/archiveDetail?farmNo=${encodeURIComponent(farm)}&batch=${encodeURIComponent(record.batch)}`
      })
    },

    /**
     * 点击「档案溯源」跳转档案溯源页
     * @param {Object} record - 批次卡（含 batch 批次号 / farmNo 养殖场编号）
     */
    viewArchive(record)
    {
      const farm = record.farmNo || this.farmNo
      uni.navigateTo({
        url: `/pages/archive/archiveView?farmNo=${encodeURIComponent(farm)}&batch=${encodeURIComponent(record.batch)}`
      })
    }
  }
}
</script>
