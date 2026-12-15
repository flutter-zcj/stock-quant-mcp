<style lang="scss" scoped>
.arcv-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 96rpx; }
.arcv-farm-tip { display: flex; align-items: center; gap: 12rpx; margin: 0; font-size: 28rpx; font-weight: 400; line-height: 1.4; color: #8c8c8c; }
.arcv-farm-tip b { font-weight: 500; color: #262626; }
.arcv-list { display: flex; flex-direction: column; gap: 20rpx; }
.arcv-mod { display: flex; flex-direction: row; align-items: center; gap: 20rpx; overflow: hidden; padding: 22rpx 26rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 14rpx; }
.arcv-mod .m-ico { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 76rpx; height: 76rpx; font-size: 40rpx; color: #fff; border-radius: 18rpx; }
.arcv-mod .m-main { display: flex; flex: 1; flex-direction: column; gap: 6rpx; min-width: 0; }
.arcv-mod .m-t { overflow: hidden; font-size: 30rpx; font-weight: 600; line-height: 1.3; color: #262626; white-space: nowrap; text-overflow: ellipsis; }
.arcv-mod .m-s { overflow: hidden; font-size: 24rpx; line-height: 1.3; color: #8c8c8c; white-space: nowrap; text-overflow: ellipsis; }
.arcv-mod .m-more { flex-shrink: 0; padding: 10rpx 26rpx; background: #e6f7ff; font-size: 26rpx; color: #1890ff; border-radius: 999rpx; }
.arcv-mod .m-more:active { opacity: 0.75; }
</style>

<template>
  <view class="ds-page">
    <!-- 顶部蓝渐变导航：返回 + 标题 + 右侧空占位（对齐原型，只读无操作） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">档案溯源</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="arcv-content">
      <!-- 顶部当前养殖场提示 -->
      <view class="arcv-farm-tip">
        <text>当前养殖场：</text>
        <text class="f-name">{{ farmName }}</text>
      </view>

      <!-- 档案模块列表 -->
      <view class="arcv-list">
        <view
          class="arcv-mod"
          :key="mod.key"
          v-for="mod in modules"
        >
          <!-- 左渐变图标 -->
          <view class="m-ico" :style="getModBg(mod)">
            <text>{{ mod.ico }}</text>
          </view>
          <!-- 中部标题 / 子说明 -->
          <view class="m-main">
            <text class="m-t">{{ mod.title }}</text>
            <text class="m-s">{{ mod.sub }}</text>
          </view>
          <!-- 右侧「查看」 -->
          <view class="m-more" @tap="viewModule(mod)"><text>查看</text></view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-if="!modules.length">
        <view class="e-ico"><text>📁</text></view>
        <text class="e-txt">暂无可查看的档案模块</text>
        <text class="e-sub">该养殖场还没有任何档案分区</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：ArchiveView
 * 功能说明：大蚝产业基础信息平台移动端「档案溯源」只读展示页（由养殖档案卡片的「档案溯源」入口进入），
 *           100% 还原 养殖档案查看.html 的导航与档案模块列表视觉。本页承载养殖场「完整档案溯源视图」：
 *           顶部提示当前养殖场，下方按模块（放苗登记 / 生长测量 / 水质监测 / 健康评估 / 气象监测 /
 *           用药记录 / 采收记录）分区展示该场的完整档案入口，各模块为只读展示，点击「查看」跳转对应
 *           档案详情页。支持从养殖档案页以 ?farmNo=xx&batch=xx 方式进入，onLoad 读取场景编号并加载模块列表。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {String} farmNo   - 养殖场编号（onLoad 从 ?farmNo 读取）
 * @data {String} batch    - 批次号（onLoad 从 ?batch 读取，可选）
 * @data {String} farmName - 当前养殖场显示名称
 * @data {Array}  modules  - 档案模块列表（key/标题/子说明/图标/渐变背景）
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event loadView - 按养殖场编号加载档案模块列表
 * @event viewModule - 点击「查看」跳转对应档案详情页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原养殖档案查看（完整档案视图）列表页
 * 2026/10/13     毛健康      页面定位由「查看档案」更名为「档案溯源」，导航标题同步
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/23     毛健康      代码评审整改：清理 style 块内注释；头部注释 data 变量由 @prop 改为
 *                       @data 变量说明节；navigateTo url 由 + 拼接改为模板字符串；
 *                       模板内联 :style 对象提取为 getModBg 方法
 */

import '../../http/ArchiveView.js'

export default
{
  name: 'ArchiveView',

  data()
  {
    return {
      farmNo: '',
      batch: '',
      farmName: '',
      modules: []
    }
  },

  /**
   * 页面加载：读取入口参数并加载档案模块列表
   * @param {Object} options - onLoad 参数（farmNo 养殖场编号 / batch 批次号）
   */
  onLoad(options)
  {
    this.farmNo = (options && options.farmNo) || ''
    this.batch = (options && options.batch) || ''
    this.loadView()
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
     * 档案模块图标渐变背景样式对象
     * @param {Object} mod - 档案模块（含 bg 渐变背景值）
     * @returns {Object} 内联样式对象
     */
    getModBg(mod)
    {
      return { background: mod.bg }
    },

    /**
     * 按养殖场编号加载完整档案视图（养殖场名称 + 档案模块列表）
     */
    async loadView()
    {
      const result = await uni.$g.api.getArchiveView(this.farmNo)
      this.farmName = result.farmName
      this.modules = result.modules
    },

    /**
     * 点击「查看」跳转对应档案详情变体页（每个模块卡片跳转到其对应阶段的详情页）
     * @param {Object} mod - 档案模块（含 page 详情页路由 / moduleKey 模块标识 / farmNo 养殖场）
     */
    viewModule(mod)
    {
      uni.navigateTo({
        url: `${mod.page || '/pages/archive/archiveDetail'}?module=${encodeURIComponent(mod.moduleKey || mod.key)}&farmNo=${encodeURIComponent(this.farmNo)}&batch=${encodeURIComponent(this.batch)}`
      })
    }
  }
}
</script>
