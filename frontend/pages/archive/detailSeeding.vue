<style lang="scss" scoped>
.ard-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 96rpx; }
.ard-ctx { display: flex; flex-direction: column; gap: 6rpx; margin: 0; font-size: 28rpx; font-weight: 400; line-height: 1.4; color: #8c8c8c; word-break: break-all; }
.ard-ctx b { font-weight: 500; color: #262626; }
.ard-search { display: flex; flex-shrink: 0; align-items: center; gap: 12rpx; padding: 16rpx 24rpx; background: #f3f6fa; border-radius: 10rpx; }
.ard-search .s-ico { flex-shrink: 0; font-size: 26rpx; color: #8c8c8c; }
.ard-search .s-input { flex: 1; min-width: 0; font-size: 26rpx; color: #262626; }
.ard-list { display: flex; flex-direction: column; gap: 20rpx; }
.arc-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 12rpx; }
.arc-card .tl-body { padding: 22rpx 24rpx; }
.arc-tit { display: flex; flex-wrap: wrap; align-items: center; gap: 8rpx; margin-bottom: 18rpx; font-size: 30rpx; font-weight: 600; color: #262626; }
.arc-tit .ds-tag { margin-left: auto; }
.kv-grid { display: grid; gap: 14rpx 32rpx; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.kv-grid > view { display: flex; align-items: baseline; min-width: 0; }
.kv-grid .gx-k { flex-shrink: 0; font-size: 26rpx; color: #8c8c8c; }
.kv-grid .gx-v { flex: 1; min-width: 0; font-size: 26rpx; font-weight: 500; line-height: 1.5; color: #262626; word-break: break-all; }
.kv-grid > .gx-wide { grid-column: 1 / -1; }
</style>

<template>
  <view class="ds-page">
    <!-- 顶部蓝渐变导航：返回 + 标题 + 右侧空占位（只读无操作） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">{{ title || '放苗登记' }}</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="ard-content">
      <!-- 顶部上下文：养殖场 + 批次 -->
      <view class="ard-ctx">
        <view><text>养殖场：</text><text><b>{{ meta.farm }}</b></text></view>
        <view><text>批次：</text><text><b>{{ meta.batch }}</b></text></view>
      </view>

      <!-- 搜索框 -->
      <view class="ard-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          :placeholder="meta.hint || '搜索'"
          confirm-type="search"
        />
      </view>

      <!-- 记录明细列表 -->
      <view class="ard-list">
        <view
          class="arc-card"
          :key="idx"
          v-for="(rec, idx) in filtered"
        >
          <view class="tl-body">
            <view class="arc-tit">
              <text>{{ meta.title }}</text>
              <text class="ds-tag" :class="meta.tagClass">{{ meta.tag }}</text>
            </view>
            <view class="kv-grid">
              <view
                :class="fldClass(fld)"
                :key="fld.key"
                v-for="fld in meta.fields"
              >
                <text class="gx-k">{{ fld.label }}：</text>
                <text class="gx-v">{{ rec[fld.key] }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-if="!filtered.length">
        <view class="e-ico"><text>{{ meta.icon || '🐚' }}</text></view>
        <text class="e-txt">{{ emptyTxt }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：DetailSeeding
 * 功能说明：大蚝产业基础信息平台移动端「放苗登记」档案详情变体页，只读展示某批次的放苗登记记录明细。
 *           100% 还原 档案详情-放苗登记.html 的导航、顶部养殖场/批次上下文、搜索框与 kv-grid 记录卡
 *           （批次号/品种/投放日期/数量/串数/来源/检疫号）。支持从档案入口以
 *           ?module=inception&farmNo=xx&batch=xx 进入，onLoad 读取并加载；可返回。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {String} farmNo  - 养殖场编号（onLoad 从 ?farmNo 读取）
 * @data {String} batch   - 批次号（onLoad 从 ?batch 读取）
 * @data {String} module  - 模块 key（inception，onLoad 从 ?module 读取）
 * @data {String} title   - 导航标题
 * @data {String} keyword - 搜索关键字
 * @data {Object} meta    - 记录配置（farm/batch/title/tag/tagClass/icon/hint/fields/records 等，来自接口）
 * @computed {String} emptyTxt - 空状态文案（computed，区分「无记录」与「搜索结果为空」）
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event loadDetail - 按养殖场编号 + 批次号加载放苗登记记录明细
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原放苗登记详情只读页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/23     毛健康      代码评审整改：清理 style 块内注释；头部注释 data 变量由 @prop 改为
 *                       @data 变量说明节（emptyTxt 实为 computed 单独标注）；
 *                       模板内联 :class 对象提取为 fldClass 方法
 */

import '../../http/ArchiveDetail.js'

export default
{
  name: 'DetailSeeding',

  data()
  {
    return {
      farmNo: '',
      batch: '',
      module: 'inception',
      title: '',
      keyword: '',
      meta: {}
    }
  },

  computed:
  {
    /**
     * 过滤后的记录列表（按搜索关键字匹配所有字段值）
     */
    filtered()
    {
      const records = this.meta.records || []
      const kw = (this.keyword || '').trim().toLowerCase()
      if (!kw)
      {
        return records
      }
      const fields = this.meta.fields || []
      return records.filter(function (rec)
      {
        return fields.some(function (f)
        {
          return String(rec[f.key] === undefined ? '' : rec[f.key]).toLowerCase().indexOf(kw) > -1
        })
      })
    },

    /**
     * 空状态文案（区分「无记录」与「搜索结果为空」）
     */
    emptyTxt()
    {
      return this.keyword ? '未找到相关记录' : '暂无记录'
    }
  },

  /**
   * 页面加载：读取入口参数并加载放苗登记记录明细
   * @param {Object} options - onLoad 参数（module 模块 key / farmNo 养殖场编号 / batch 批次号）
   */
  onLoad(options)
  {
    this.module = (options && options.module) || 'inception'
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
     * 字段格类名（宽字段独占整行跨两列）
     * @param {Object} fld - 字段配置（含 wide 是否独占整行）
     * @returns {Object} 类名对象
     */
    fldClass(fld)
    {
      return { 'gx-wide': fld.wide }
    },

    /**
     * 按养殖场编号 + 批次号加载放苗登记记录明细
     */
    async loadDetail()
    {
      const result = await uni.$g.api.getRecordDetail(this.module, this.farmNo, this.batch)
      this.title = result.title
      this.meta = result
    }
  }
}
</script>
