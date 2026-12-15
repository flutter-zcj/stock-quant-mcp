<style lang="scss" scoped>
.tv-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.tv-content { position: relative; display: flex; flex: 1; flex-direction: column; gap: 20rpx; padding: 24rpx 32rpx 60rpx; }
.tv-seg { margin-bottom: 4rpx; }
.tv-list { display: flex; flex-direction: column; gap: 24rpx; }
.tv-card { padding: 24rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.tv-card:active { background: #fafbfc; }
.tv-head { display: flex; align-items: center; gap: 16rpx; }
.tv-no { flex: 1; min-width: 0; font-family: monospace; font-size: 30rpx; font-weight: 700; color: #262626; letter-spacing: 1rpx; word-break: break-all; }
.tv-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; margin-top: 14rpx; font-size: 24rpx; color: #595959; }
.tv-sub .dot { color: #d9d9d9; }
.tv-kv { display: flex; align-items: flex-start; gap: 16rpx; margin-top: 12rpx; font-size: 25rpx; line-height: 1.5; }
.tv-kv .k { flex-shrink: 0; width: 140rpx; color: #8c8c8c; }
.tv-kv .v { flex: 1; min-width: 0; color: #262626; word-break: break-all; }
.tv-kv .v.mono { font-family: monospace; }
.tv-prog { display: flex; align-items: center; gap: 16rpx; margin-top: 16rpx; }
.tv-prog .bar { flex: 1; overflow: hidden; height: 12rpx; background: #eef1f6; border-radius: 6rpx; }
.tv-prog .bar-in { height: 100%; background: linear-gradient(90deg, #4e8cf0, #1058c2); border-radius: 6rpx; }
.tv-prog .pct { flex-shrink: 0; font-size: 23rpx; font-weight: 600; color: #1890ff; }
.tv-foot { display: flex; align-items: center; justify-content: flex-end; gap: 6rpx; padding-top: 16rpx; border-top: 1rpx solid #f3f5f9; margin-top: 18rpx; font-size: 25rpx; font-weight: 600; color: #1890ff; }
</style>

<template>
  <view class="tv-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack"><text>‹</text></view>
      <text class="ds-nav-title">任务查看</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="tv-content">
      <!-- Tab 切换：进行中的任务 / 历史任务 -->
      <view class="ds-seg tv-seg">
        <view
          class="ds-seg-item"
          :class="{ active: curTab === t.value }"
          :key="t.value"
          v-for="t in tabs"
          @click="switchTab(t.value)"
        >
          <text>{{ t.label }}</text>
        </view>
      </view>

      <!-- 任务搜索 -->
      <view class="ds-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索任务编号 / 车牌 / 司机 / 路线"
          confirm-type="search"
          @input="handleSearch"
        />
        <text class="s-btn" @click="handleSearch">查询</text>
      </view>

      <!-- 任务列表 -->
      <view class="tv-list" v-if="list.length">
        <view
          class="tv-card"
          :key="t.taskNo"
          v-for="t in list"
          @tap="goDetail(t)"
        >
          <view class="tv-head">
            <text class="tv-no">{{ t.taskNo }}</text>
            <text class="ds-tag" :class="t.statusTag">{{ t.statusText }}</text>
          </view>

          <view class="tv-sub">
            <text v-if="t.plateNo">{{ t.plateNo }}</text>
            <text class="dot" v-if="t.plateNo && t.driverName">·</text>
            <text v-if="t.driverName">{{ t.driverName }}</text>
            <text class="ds-tag" :class="t.delayTag">{{ t.delayText }}</text>
          </view>

          <view class="tv-kv">
            <text class="k">路线名称</text>
            <text class="v">{{ t.routeName || '—' }}</text>
          </view>

          <view class="tv-kv">
            <text class="k">预计到达</text>
            <text class="v mono">{{ t.eta || '—' }}</text>
          </view>

          <view class="tv-kv" v-if="t.currentNode">
            <text class="k">当前节点</text>
            <text class="v">{{ t.currentNode }}</text>
          </view>

          <view class="tv-prog">
            <view class="bar"><view class="bar-in" :style="{ width: t.progress + '%' }"></view></view>
            <text class="pct">{{ t.progress }}%</text>
          </view>

          <view class="tv-foot">
            <text>查看任务详情</text>
            <text>›</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>📋</text></view>
        <text class="e-txt">{{ loading ? '任务加载中…' : (curTab === 'active' ? '暂无进行中任务' : '暂无历史任务') }}</text>
        <text class="e-sub">{{ loading ? '正在查询运输任务' : '上下滑动刷新或调整筛选条件' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：TaskView
 * 功能说明：大蚝产业基础信息平台移动端「任务查看」页。数据取自真实实体
 *           log_transport_task（_major=202 / _minor=9）：
 *           进行中 = task_status 10 待执行 / 20 执行中；历史 = task_status 30 已完成。
 *           顶部蓝渐变导航 + 进行中/历史分段 + 搜索框，下方展示运输任务卡片
 *           （任务编号/状态标签/车牌·司机/延误等级/路线/预计到达/当前节点/行程进度），
 *           点击卡片进入任务详情。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array}   tabs    - 任务分段选项（进行中的任务/历史任务）
 * @prop {String}  curTab  - 当前任务分段（active=进行中 / history=历史）
 * @prop {String}  keyword - 搜索关键词（任务编号/车牌/司机/路线）
 * @prop {Array}   list    - 当前展示的运输任务列表
 * @prop {Boolean} loading - 是否正在加载
 *
 * 事件说明：
 * @event onLoad        - 页面加载，初始化任务列表（并监听 refresh-transport-task）
 * @event onUnload      - 页面卸载，移除刷新事件监听
 * @event goBack        - 返回上一页
 * @event switchTab     - 切换进行中/历史任务分段
 * @event handleSearch  - 关键词输入触发筛选
 * @event refreshList   - 按当前分段/关键词刷新列表
 * @event goDetail      - 跳转任务详情页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「任务查看」页
 * 2026/10/12     毛健康      列表筛选接口改名为 filterDriverTask（原 filterTask 与加工任务模块同名互相覆盖）
 * 2026/10/12     毛健康      数据源由本地 mock 改为真实实体 log_transport_task(202/9)，
 *                         卡片字段改为 任务编号/车牌·司机/延误等级/路线/预计到达/当前节点/进度
 * 2026/10/14     毛健康      监听 refresh-transport-task：位置打卡提交会推进任务当前节点与状态，
 *                         返回本页时需重新拉取列表
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
import '../../http/DriverTransportTask.js'

export default
{
  name: 'TaskView',

  data()
  {
    return {
      tabs: [
        { value: 'active', label: '进行中的任务' },
        { value: 'history', label: '历史任务' }
      ],
      curTab: 'active',
      keyword: '',
      list: [],
      loading: true
    }
  },

  /**
   * 页面加载：初始化运输任务列表
   */
  onLoad()
  {
    // 位置打卡提交后会推进任务当前节点/状态，返回本页需刷新
    uni.$on('refresh-transport-task', this.refreshList)
    this.refreshList()
  },

  /**
   * 页面卸载：移除刷新事件监听，避免重复监听
   */
  onUnload()
  {
    uni.$off('refresh-transport-task', this.refreshList)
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
     * 切换进行中/历史任务分段
     * @param {String} tab - 任务分段（active/history）
     */
    switchTab(tab)
    {
      this.curTab = tab
      this.refreshList()
    },

    /**
     * 关键词输入触发筛选
     */
    handleSearch()
    {
      this.refreshList()
    },

    /**
     * 按当前分段/关键词刷新列表（真实实体 202/9）
     */
    async refreshList()
    {
      this.loading = true
      try
      {
        this.list = await uni.$g.api.getTransportTaskList(this.curTab, this.keyword)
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
     * 点击卡片跳转任务详情
     * @param {Object} item - 运输任务对象
     */
    goDetail(item)
    {
      uni.navigateTo({
        url: '/pages/logistics/driverTaskDetail?taskNo=' + encodeURIComponent(item.taskNo),
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    }
  }
}
</script>
