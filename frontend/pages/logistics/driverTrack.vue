<style lang="scss" scoped>
.track-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.tk-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 56rpx; }
.tk-task-card { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 28rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 14rpx; }
.tk-task-card .tk-ico { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; background: linear-gradient(135deg, #4E8CF0, #1058C2); border-radius: 16rpx; }
.tk-task-card .tk-main { display: flex; flex: 1; flex-direction: column; gap: 8rpx; min-width: 0; }
.tk-task-card .tk-t { font-size: 30rpx; font-weight: 600; color: #262626; }
.tk-task-card .tk-s { font-size: 24rpx; line-height: 1.5; color: #8c8c8c; }
.tk-task-card .tk-meta { display: flex; flex-wrap: wrap; gap: 8rpx 16rpx; font-size: 22rpx; color: #595959; }
.tk-task-card .tk-meta .mk { color: #8c8c8c; }
.tk-task-card .tk-arw { flex-shrink: 0; font-size: 34rpx; color: #bfbfbf; }
.tk-mapbox { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16rpx; overflow: hidden; min-height: 320rpx; border: 1rpx solid #cfe3fa; background: linear-gradient(180deg, #f0f7ff, #e6f2ff); background-image: url('data:image/svg+xml;charset=utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Cpath d=%22M40 0H0v40h40z%22 fill=%22none%22/%3E%3Cpath d=%22M0 20h40M20 0v40%22 stroke=%22%23dbe9fb%22 stroke-width=%221%22/%3E%3C/svg%3E'); border-radius: 14rpx; }
.tk-mapbox .tk-pin { font-size: 56rpx; filter: drop-shadow(0 6rpx 10rpx rgba(30, 114, 222, 0.35)); }
.tk-mapbox .tk-label { padding: 8rpx 20rpx; border: 1rpx solid #dbe9fb; background: #fff; font-size: 26rpx; font-weight: 600; color: #262626; box-shadow: 0 2rpx 10rpx rgba(10, 32, 81, 0.1); border-radius: 24rpx; }
.tk-timeline-box { position: relative; overflow: hidden; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 14rpx; }
.tk-tl-tit { display: flex; align-items: center; gap: 12rpx; padding-right: 12rpx; }
.tk-tl-tit .tt-ic { font-size: 30rpx; }
.tk-tl-tit .tt-txt { font-size: 28rpx; font-weight: 600; color: #262626; }
.tk-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 400; background: rgba(0, 0, 0, 0.45); }
.tk-sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 401; padding: 20rpx 32rpx calc(32rpx + env(safe-area-inset-bottom)); background: #f5f5f5; box-shadow: 0 -12rpx 40rpx rgba(23, 33, 58, 0.18); border-radius: 24rpx 24rpx 0 0; }
.tk-sheet .tk-grab { width: 64rpx; height: 8rpx; margin: 4rpx auto 20rpx; background: #d9dee8; border-radius: 4rpx; }
.tk-sheet .tk-sheet-tit { margin-bottom: 20rpx; font-size: 30rpx; font-weight: 600; color: #262626; text-align: center; }
.tk-play-tbl { overflow: hidden; width: 100%; border: 1rpx solid #e9eef5; background: #fff; border-radius: 14rpx; }
.tk-play-tbl .pt-row { display: flex; align-items: center; border-top: 1rpx solid #e9eef5; font-size: 24rpx; color: #8c8c8c; }
.tk-play-tbl .pt-row.head { border-top: none; background: #f3f5fa; color: #595959; }
.tk-play-tbl .pt-cell { flex: 1; padding: 14rpx 10rpx; text-align: center; white-space: nowrap; }
.tk-play-tbl .pt-cell.label { flex-shrink: 0; width: 108rpx; padding-left: 20rpx; text-align: left; }
.tk-play-tbl .pt-cell.hot { font-weight: 600; color: #1890ff; }
.tk-sheet .tk-warn { display: flex; align-items: flex-start; padding: 20rpx 24rpx; border: 1rpx solid rgba(63, 130, 255, 0.16); margin-top: 20rpx; background: rgba(63, 130, 255, 0.08); font-size: 24rpx; line-height: 1.6; color: #2f66c9; border-radius: 14rpx; }
</style>

<template>
  <view class="track-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">司机轨迹查看</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 🚀 内容区 -->
    <view class="tk-content">
      <!-- 任务概要：司机/车辆/任务信息 -->
      <view
        class="tk-task-card"
        v-if="task"
        @tap="selectTask"
      >
        <view class="tk-ico"><text style="font-size:34rpx;color:#fff">🚚</text></view>
        <view class="tk-main">
          <text class="tk-t">{{ task.no }}</text>
          <text class="tk-s">{{ task.route }} · {{ task.driver }} · {{ task.date }}</text>
          <view class="tk-meta">
            <text><text class="mk">任务单</text> {{ task.task }}</text>
            <text><text class="mk">车牌</text> {{ task.car }}</text>
          </view>
        </view>
        <text class="tk-arw">›</text>
      </view>

      <!-- 运输轨迹（地图占位） -->
      <view class="ds-sec-title">运输轨迹</view>
      <view class="tk-mapbox">
        <view class="tk-pin"><text>📍</text></view>
        <view class="tk-label"><text>{{ task ? task.summary : '钦州港 → 南宁 全程约 156km' }}</text></view>
      </view>

      <!-- 行程点位时间线（可回放） -->
      <view class="ds-sec-title">行程点位（可回放）</view>
      <view class="tk-timeline-box" v-if="points.length">
        <view class="ds-timeline">
          <view
            class="ds-tl"
            :class="p.state"
            :key="p.type"
            v-for="p in points"
            @tap="goPoint(p)"
          >
            <view class="tl-dot"></view>
            <view class="tk-tl-tit">
              <text class="tt-ic">{{ p.icon }}</text>
              <text class="tt-txt">{{ p.title }}</text>
              <text class="ds-tag" :class="p.tagCls">{{ p.tagText }}</text>
            </view>
            <view class="tl-time">{{ p.time }}</view>
            <view class="tl-desc">{{ p.desc }}</view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🛰</text></view>
        <text class="e-txt">暂无轨迹</text>
        <text class="e-sub">该送货单还没有轨迹回放记录</text>
      </view>

      <!-- 底部：轨迹回放 -->
      <view class="ds-btn primary block" @tap="openPlay">
        <text>▶ 轨迹回放</text>
      </view>
    </view>

    <!-- 回放弹层 -->
    <view
      class="tk-mask"
      v-if="showPlay"
      @tap="closePlay"
    ></view>
    <view class="tk-sheet" v-if="showPlay">
      <view class="tk-grab"></view>
      <view class="tk-sheet-tit">轨迹回放</view>
      <view class="tk-play-tbl">
        <view class="pt-row head">
          <view class="pt-cell label">时间</view>
          <view class="pt-cell">08:12</view>
          <view class="pt-cell">09:00</view>
          <view class="pt-cell">10:05</view>
        </view>
        <view class="pt-row">
          <view class="pt-cell label">进度</view>
          <view class="pt-cell">出发</view>
          <view class="pt-cell hot">行驶中</view>
          <view class="pt-cell">停靠</view>
        </view>
      </view>
      <view class="tk-warn">
        <text style="margin-right:10rpx">▶</text>
        <text>拖动进度条即可调整回放位置 · 支持 1× / 2× / 4× 倍速</text>
      </view>
      <view style="height:20rpx"></view>
      <view class="ds-btn gray block" @tap="closePlay">
        <text>关闭</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：driverTrack
 * 功能说明：司机轨迹查看页，100%还原原型 司机轨迹查看.html。
 *           蓝渐变导航 + 返回；顶部手机/车辆/任务概要卡片，下方「运输轨迹」地图占位（📍 图钉 +
 *           路线摘要），「行程点位（可回放）」时间线（出发/途中/到达各点，含时间/地点/状态标签），
 *           底部「轨迹回放」按钮弹出回放时间轴面板。onLoad 读取送货单号并加载轨迹数据。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} no - 送货单号（onLoad 从 ?no 读取，默认 PS-260826-001）
 * @prop {Object} task - 运输任务概要（单号/路线/司机/日期/任务单/车牌/路线摘要）
 * @prop {Array}  points - 行程点位时间线（类型/状态/图标/标题/时间/地点/GPS/标签）
 * @prop {Boolean} showPlay - 是否展示轨迹回放弹层
 *
 * 事件说明：
 * @event handleBack - 返回上一页
 * @event loadTrack - 按送货单号加载运输任务与行程点位
 * @event selectTask - 点击任务概要卡片（选择送货单演示）
 * @event goPoint - 点击点位时间线（回放/查看详情演示）
 * @event openPlay - 打开轨迹回放弹层
 * @event closePlay - 关闭轨迹回放弹层
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原司机轨迹查看页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/DriverTrack.js'

export default
{
  name: 'driverTrack',

  data()
  {
    return {
      no: '',
      task: null,
      points: [],
      showPlay: false
    }
  },

  /**
   * 页面加载：读取送货单号并加载轨迹数据
   * @param {Object} options - onLoad 参数（no 送货单号）
   */
  onLoad(options)
  {
    this.no = (options && options.no) || ''
    this.loadTrack()
  },

  methods:
  {
    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 按送货单号加载运输任务与行程点位
     */
    async loadTrack()
    {
      const task = await uni.$g.api.getTrackTask(this.no)
      this.task = task
      this.points = task.points
    },

    /**
     * 点击任务概要卡片（选择送货单演示）
     */
    selectTask()
    {
      uni.showToast({ title: '选择送货单（演示）', icon: 'none' })
    },

    /**
     * 点击点位时间线（查看打卡详情演示，传参 type/time/loc/gps）
     * @param {Object} p - 点位对象
     */
    goPoint(p)
    {
      console.log('点位:', p.type, p.time, p.loc, p.gps)
      uni.showToast({ title: '查看打卡详情（演示）', icon: 'none' })
    },

    /**
     * 打开轨迹回放弹层
     */
    openPlay()
    {
      this.showPlay = true
    },

    /**
     * 关闭轨迹回放弹层
     */
    closePlay()
    {
      this.showPlay = false
    }
  }
}
</script>
