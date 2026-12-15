<style lang="scss" scoped>
.ts-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.ts-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.ts-tip { display: flex; align-items: center; padding: 20rpx 24rpx; border: 1rpx solid rgba(63, 130, 255, 0.16); background: rgba(63, 130, 255, 0.08); font-size: 26rpx; line-height: 1.5; color: #2f66c9; border-radius: 14rpx; }
.ts-tip .tt-ico { margin-right: 10rpx; font-size: 28rpx; }
.ts-list { display: flex; flex-direction: column; gap: 24rpx; }
.ts-card { padding: 24rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ts-card:active { background: #fafbfc; }
.ts-head { display: flex; align-items: center; gap: 16rpx; }
.ts-no { flex: 1; min-width: 0; font-family: monospace; font-size: 30rpx; font-weight: 700; color: #262626; letter-spacing: 1rpx; word-break: break-all; }
.ts-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; margin-top: 14rpx; font-size: 24rpx; color: #595959; }
.ts-sub .dot { color: #d9d9d9; }
.ts-kv { display: flex; align-items: flex-start; gap: 16rpx; margin-top: 12rpx; font-size: 25rpx; line-height: 1.5; }
.ts-kv .k { flex-shrink: 0; width: 140rpx; color: #8c8c8c; }
.ts-kv .v { flex: 1; min-width: 0; color: #262626; word-break: break-all; }
.ts-kv .v.mono { font-family: monospace; }
.ts-prog { display: flex; align-items: center; gap: 16rpx; margin-top: 16rpx; }
.ts-prog .bar { flex: 1; overflow: hidden; height: 12rpx; background: #eef1f6; border-radius: 6rpx; }
.ts-prog .bar-in { height: 100%; background: linear-gradient(90deg, #4e8cf0, #1058c2); border-radius: 6rpx; }
.ts-prog .pct { flex-shrink: 0; font-size: 23rpx; font-weight: 600; color: #1890ff; }
.ts-foot { display: flex; align-items: center; justify-content: flex-end; gap: 6rpx; padding-top: 16rpx; border-top: 1rpx solid #f3f5f9; margin-top: 18rpx; font-size: 25rpx; font-weight: 600; color: #1890ff; }
</style>

<template>
  <view class="ts-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">选择任务</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="ts-content">
      <!-- 说明：本列表只展示当前执行中的运输任务 -->
      <view class="ts-tip">
        <text class="tt-ico">📍</text>
        <text>请选择当前正在执行的运输任务，进入后进行位置打卡</text>
      </view>

      <!-- 任务列表 -->
      <view class="ts-list" v-if="list.length">
        <view
          class="ts-card"
          :key="t.taskNo"
          v-for="t in list"
          @tap="pickTask(t)"
        >
          <!-- 任务号 + 状态 -->
          <view class="ts-head">
            <text class="ts-no">{{ t.taskNo }}</text>
            <text class="ds-tag" :class="t.statusTag">{{ t.statusText }}</text>
          </view>

          <!-- 车牌 · 司机 · 延误等级 -->
          <view class="ts-sub">
            <text v-if="t.plateNo">{{ t.plateNo }}</text>
            <text class="dot" v-if="t.plateNo && t.driverName">·</text>
            <text v-if="t.driverName">{{ t.driverName }}</text>
            <text class="ds-tag" :class="t.delayTag">{{ t.delayText }}</text>
          </view>

          <!-- 路线 -->
          <view class="ts-kv">
            <text class="k">路线名称</text>
            <text class="v">{{ t.routeName || '—' }}</text>
          </view>

          <!-- 预计到达 -->
          <view class="ts-kv">
            <text class="k">预计到达</text>
            <text class="v mono">{{ t.eta || '—' }}</text>
          </view>

          <!-- 当前节点 -->
          <view class="ts-kv" v-if="t.currentNode">
            <text class="k">当前节点</text>
            <text class="v">{{ t.currentNode }}</text>
          </view>

          <!-- 备注 -->
          <view class="ts-kv" v-if="t.remark">
            <text class="k">备注</text>
            <text class="v">{{ t.remark }}</text>
          </view>

          <!-- 行程进度 -->
          <view class="ts-prog">
            <view class="bar"><view class="bar-in" :style="{ width: t.progress + '%' }"></view></view>
            <text class="pct">{{ t.progress }}%</text>
          </view>

          <view class="ts-foot">
            <text>前往位置打卡</text>
            <text>›</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🚚</text></view>
        <text class="e-txt">{{ loading ? '任务加载中…' : '暂无执行中的运输任务' }}</text>
        <text class="e-sub">{{ loading ? '正在查询当前司机任务' : '仅可对「执行中」的任务进行位置打卡' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：DriverTaskSelect
 * 功能说明：司机打卡前置的「选择任务」页。进入后查询当前司机执行中的运输任务
 *           （真实实体 log_transport_task，_major=202 / _minor=9，条件 task_status IN (20)），
 *           展示任务编号/车牌/司机/路线/预计到达/当前节点/行程进度/延误等级，
 *           点击某条任务后携带 taskNo 进入「位置打卡」页。
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array}  list    - 执行中的运输任务列表
 * @prop {Boolean} loading - 是否正在加载
 *
 * 事件说明：
 * @event onLoad     - 页面加载，查询执行中的运输任务（并监听 refresh-transport-task）
 * @event onUnload   - 页面卸载，移除刷新事件监听
 * @event loadTasks  - 调用真实实体查询任务列表
 * @event pickTask   - 选中任务后携带 taskNo 跳转位置打卡页
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/10/12     毛健康      初始创建：司机打卡前置的任务选择页，任务取真实实体 202/9
 * 2026/10/14     毛健康      监听 refresh-transport-task：位置打卡提交会推进任务当前节点与进度，
 *                         返回本页时需重新拉取列表
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入运输任务真实数据接口
import '../../http/DriverTransportTask.js'

export default
{
  name: 'DriverTaskSelect',

  data()
  {
    return {
      list: [],
      loading: true
    }
  },

  /**
   * 页面加载：查询当前执行中的运输任务
   */
  onLoad()
  {
    // 位置打卡提交后会推进任务当前节点/进度，返回本页需刷新
    uni.$on('refresh-transport-task', this.loadTasks)
    this.loadTasks()
  },

  /**
   * 页面卸载：移除刷新事件监听，避免重复监听
   */
  onUnload()
  {
    uni.$off('refresh-transport-task', this.loadTasks)
  },

  methods:
  {
    /**
     * 查询当前司机执行中的运输任务（task_status IN (20)）
     */
    async loadTasks()
    {
      this.loading = true
      try
      {
        this.list = await uni.$g.api.getTransportActiveTasks()
      }
      catch (e)
      {
        console.error('查询运输任务失败:', e)
        this.list = []
        uni.showToast({ title: '任务查询失败，请重试', icon: 'none' })
      }
      this.loading = false
    },

    /**
     * 选中任务：携带任务编号进入位置打卡页
     * @param {Object} t - 运输任务对象
     */
    pickTask(t)
    {
      uni.navigateTo({
        url: '/pages/logistics/driverCheckinEdit?taskNo=' + encodeURIComponent(t.taskNo),
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack()
    }
  }
}
</script>
