<style lang="scss" scoped>
.arc-d-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 96rpx; }
.arc-grp-title { margin-top: 8rpx; }
.detail-card { display: flex; flex-direction: column; padding: 14rpx 20rpx 12rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 16rpx; }
.detail-card .d-row { display: flex; align-items: center; gap: 16rpx; padding: 14rpx 0; font-size: 28rpx; }
.detail-card .d-row + .d-row { border-top: 1rpx dashed #e6ebf2; }
.detail-card .d-label { flex-shrink: 0; width: 200rpx; color: #8c8c8c; }
.detail-card .d-value { flex: 1; min-width: 0; font-weight: 500; color: #262626; text-align: right; white-space: normal; word-break: break-all; }
.detail-card .d-value.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 1rpx; }
.detail-card .d-value.d-value-tag { display: flex; align-items: center; justify-content: flex-end; }
</style>

<template>
  <view class="ds-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">养殖档案详情</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="arc-d-content">
      <!-- 🚀 批次基本信息（head-card 行式布局） -->
      <view class="detail-card" v-if="detail.batch">
        <view class="d-row">
          <text class="d-label">批次号</text>
          <text class="d-value mono">{{ detail.batch }}</text>
        </view>
        <view class="d-row">
          <text class="d-label">当前阶段</text>
          <text class="d-value">{{ detail.stage }}</text>
        </view>
        <view class="d-row">
          <text class="d-label">批次状态</text>
          <view class="d-value d-value-tag">
            <text class="ds-tag" :class="detail.statusTag">{{ detail.status }}</text>
          </view>
        </view>
      </view>

      <!-- 🚀 批次详细信息（分组标题复用底层「带线标题」组件 Title，与首页分组标题同款） -->
      <view class="arc-grp-title">
        <Cx1Title title="批次详细信息" />
      </view>
      <view class="detail-card" v-if="hasRows">
        <view
          class="d-row"
          :key="row.label"
          v-for="row in detail.rows"
        >
          <text class="d-label">{{ row.label }}</text>
          <text class="d-value">{{ row.value }}</text>
        </view>
      </view>

      <!-- 🚀 空状态 -->
      <view class="ds-empty" v-if="!detail.batch">
        <view class="e-ico"><text>📋</text></view>
        <text class="e-txt">暂无档案详情</text>
        <text class="e-sub">该批次没有可查看的档案记录</text>
      </view>
      <view class="ds-empty" v-else-if="!detail.rows.length">
        <view class="e-ico"><text>📋</text></view>
        <text class="e-txt">暂无详细字段</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：ArchiveDetail
 * 功能说明：大蚝产业基础信息平台移动端「养殖档案详情」只读展示页，100% 还原 养殖档案详情.html
 *           的导航与卡片视觉。本页承载「某阶段/批次档案记录」的详情明细，顶部【批次基本信息】
 *           （批次号/当前阶段/批次状态）卡片 + 下方【批次详细信息】字段列表（所属养殖场、所属
 *           海域、批次类型、投苗时间、苗种来源、各项采收建议等）；仅只读展示，不含新增/编辑。
 *           支持从档案页以 ?farmNo=xx&batch=xx 方式进入，onLoad 读取并展示该批次详情；可返回。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {String} farmNo - 养殖场编号（onLoad 从 ?farmNo 读取，展示用）
 * @data {String} batch  - 批次号（onLoad 从 ?batch 读取，用于定位详情）
 * @data {Object} detail - 批次档案详情对象（batch 批次号 / stage 当前阶段 / status 批次状态
 *                         / statusTag 状态标签类 / rows 批次详细字段数组 [{label,value}]）
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event loadDetail - 按养殖场编号 + 批次号加载批次档案详情
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原养殖档案详情只读展示页
 * 2026/10/13     毛健康      「批次详细信息」分组标题改用底层带线标题组件 Title（与首页分组标题一致）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/23     毛健康      代码评审整改：清理 style 块内注释；头部注释 data 变量由 @prop 改为
 *                       @data 变量说明节；v-if 多条件提取为 computed hasRows；
 *                       Cx1Title 手动注册补充例外原因注释（组件在 node_modules 内、无 name、
 *                       路径不满足 easycom 目录映射规则，属评审确认的保留情形）
 */

import '../../http/ArchiveDetail.js'
// 分组标题复用底层「带线标题」组件（cx1-menu 内标题组件，与首页分组标题同源）。
// 例外说明（必要的手动注册）：该组件位于 node_modules/zhpub_com 内、路径为
// cx1-menu/title/Title.vue，且组件未声明 name，不满足 pages.json easycom
// 「^cx1-([^-].*) → cx1-$1/cx1-$1.vue」的目录映射规则，无法纳入自动注册，
// 故在此显式引入并注册（评审确认的保留情形，已在注释中说明例外原因）。
import Cx1Title from 'zhpub_com/src/zpub_uicx1/components/cx1-menu/title/Title.vue'

export default
{
  name: 'ArchiveDetail',

  components:
  {
    Cx1Title
  },

  data()
  {
    return {
      farmNo: '',
      batch: '',
      detail: {}
    }
  },

  computed:
  {
    /**
     * 是否存在批次详细字段行（用于简化模板多条件判断）
     * @returns {Boolean} 有详细字段行返回 true
     */
    hasRows()
    {
      return !!(this.detail.rows && this.detail.rows.length)
    }
  },

  /**
   * 页面加载：读取入口参数并加载批次档案详情
   * @param {Object} options - onLoad 参数（farmNo 养殖场编号 / batch 批次号）
   */
  onLoad(options)
  {
    this.farmNo = (options && options.farmNo) || ''
    this.batch = (options && options.batch) || ''
    this.loadDetail()
  },

  methods:
  {
    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 按养殖场编号 + 批次号加载批次档案详情
     */
    async loadDetail()
    {
      const result = await uni.$g.api.getArchiveDetail(this.farmNo, this.batch)
      this.farmNo = result.farm
      this.detail = result.detail
    }
  }
}
</script>
