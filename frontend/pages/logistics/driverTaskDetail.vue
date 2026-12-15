<style lang="scss" scoped>
.task-detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.detail-content { position: relative; display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.group-title { padding: 12rpx 4rpx 0; font-size: 32rpx; font-weight: 700; color: #2a2e37; }
.detail-card { overflow: hidden; padding: 24rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 24rpx; }
.detail-card--thin { padding: 20rpx 24rpx 24rpx; }
.detail-card--flush { padding: 8rpx 0; }
.task-head { display: flex; align-items: center; padding: 2rpx 4rpx; }
.task-no { flex: 1; min-width: 0; font-size: 34rpx; font-weight: 700; color: #262626; word-break: break-all; }
.task-route { padding: 8rpx 4rpx 0; font-size: 24rpx; color: #909399; }
.detail-mono { font-family: monospace; letter-spacing: 1rpx; }
.kv-tag-row { display: inline-flex; align-items: center; gap: 12rpx; min-width: 0; }
.pg-row { display: flex; align-items: center; gap: 16rpx; }
.pg-bar { flex: 1; overflow: hidden; height: 14rpx; background: #eef1f6; border-radius: 7rpx; }
.pg-bar-in { height: 100%; background: linear-gradient(90deg, #4e8cf0, #1058c2); border-radius: 7rpx; }
.pg-pct { flex-shrink: 0; font-size: 25rpx; font-weight: 600; color: #1890ff; }
.detail-timeline { position: relative; padding: 8rpx 4rpx; }
.tl-item { position: relative; padding: 0 0 44rpx 52rpx; }
.tl-item:last-child { padding-bottom: 8rpx; }
.tl-item::before { position: absolute; left: 14rpx; top: 36rpx; bottom: -4rpx; width: 4rpx; background: #e8e8e8; content: ''; }
.tl-item:last-child::before { display: none; }
.tl-dot { position: absolute; left: 0; top: 8rpx; width: 32rpx; height: 32rpx; border: 6rpx solid #fff; background: #c9d2e1; box-shadow: 0 0 0 3rpx #e8e8e8; border-radius: 50%; }
.tl-item.done .tl-dot { background: #52c41a; box-shadow: 0 0 0 3rpx #f6ffed; }
.tl-item.current .tl-dot { background: #1890ff; box-shadow: 0 0 0 3rpx #e6f7ff; }
.tl-item.pending .tl-dot { background: #c9d2e1; box-shadow: 0 0 0 3rpx #e8e8e8; }
.tl-tit { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; font-size: 28rpx; font-weight: 600; color: #262626; }
.tl-addr { margin-top: 6rpx; font-size: 23rpx; color: #909399; }
.tl-time { margin-top: 8rpx; font-size: 23rpx; line-height: 1.6; color: #595959; }
.tl-time .tl-k { color: #a8adb8; }
.tl-time .tl-act { font-family: monospace; color: #262626; }
.tl-time .tl-plan { font-family: monospace; color: #909399; }
.detail-btn-bar .ds-btn { flex: 1; }
</style>

<template>
  <view class="task-detail-page">
    <!-- 顶部蓝渐变导航：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <text class="ds-nav-title">任务详情</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="detail-content">
      <view v-if="task">
        <!-- 任务概要 -->
        <view class="detail-card detail-card--thin">
          <view class="task-head">
            <text class="task-no detail-mono">{{ task.taskNo }}</text>
            <text class="ds-tag" :class="task.statusTag">{{ task.statusText }}</text>
          </view>
          <view class="task-route">{{ task.routeName || '—' }}</view>
        </view>

        <!-- 任务信息 -->
        <view class="group-title">任务信息</view>
        <view class="detail-card detail-card--flush">
          <view class="ds-kv">
            <text class="k">任务编号</text>
            <text class="v detail-mono">{{ task.taskNo }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">车牌号</text>
            <text class="v detail-mono">{{ task.plateNo || '—' }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">司机</text>
            <text class="v">{{ task.driverName || '—' }}</text>
          </view>
          <view class="ds-kv" v-if="task.driverPhone">
            <text class="k">联系电话</text>
            <text class="v detail-mono">{{ task.driverPhone }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">路线名称</text>
            <text class="v">{{ task.routeName || '—' }}</text>
          </view>
          <view class="ds-kv" v-if="task.planLoadTime">
            <text class="k">计划装车</text>
            <text class="v detail-mono">{{ task.planLoadTime }}</text>
          </view>
          <view class="ds-kv" v-if="task.actualLoadTime">
            <text class="k">实际装车</text>
            <text class="v detail-mono">{{ task.actualLoadTime }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">预计到达</text>
            <text class="v detail-mono">{{ task.eta || '—' }}</text>
          </view>
          <view class="ds-kv" v-if="task.currentNode">
            <text class="k">当前节点</text>
            <text class="v">{{ task.currentNode }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">行程进度</text>
            <view class="v">
              <view class="pg-row">
                <view class="pg-bar"><view class="pg-bar-in" :style="{ width: task.progress + '%' }"></view></view>
                <text class="pg-pct">{{ task.progress }}%</text>
              </view>
            </view>
          </view>
          <view class="ds-kv">
            <text class="k">延误等级</text>
            <view class="v">
              <view class="kv-tag-row">
                <text class="ds-tag" :class="task.delayTag">{{ task.delayText }}</text>
              </view>
            </view>
          </view>
          <view class="ds-kv" v-if="task.remark">
            <text class="k">备注</text>
            <text class="v">{{ task.remark }}</text>
          </view>
        </view>

        <!-- 行程节点 -->
        <view class="group-title">行程节点</view>
        <view class="detail-card">
          <view class="detail-timeline" v-if="nodes.length">
            <view
              class="tl-item"
              :class="n.state"
              :key="i"
              v-for="(n, i) in nodes"
            >
              <view class="tl-dot"></view>
              <view class="tl-tit">
                <text>{{ n.nodeName }}</text>
                <text class="ds-tag gray" v-if="n.nodeType">{{ n.nodeType }}</text>
              </view>
              <view class="tl-addr" v-if="n.address">{{ n.address }}</view>
              <view class="tl-time" v-if="n.planLoadTime || n.actLoadTime">
                <text class="tl-k">装车 </text>
                <text class="tl-act">{{ n.actLoadTime || '待打卡' }}</text>
                <text class="tl-plan">（计划 {{ n.planLoadTime || '—' }}）</text>
              </view>
              <view class="tl-time" v-if="n.planArriveTime || n.actArriveTime">
                <text class="tl-k">到达 </text>
                <text class="tl-act">{{ n.actArriveTime || '待打卡' }}</text>
                <text class="tl-plan">（计划 {{ n.planArriveTime || '—' }}）</text>
              </view>
              <view class="tl-time" v-if="n.planDepartTime || n.actDepartTime">
                <text class="tl-k">出发 </text>
                <text class="tl-act">{{ n.actDepartTime || '待打卡' }}</text>
                <text class="tl-plan">（计划 {{ n.planDepartTime || '—' }}）</text>
              </view>
              <view class="tl-time" v-if="n.operTime">
                <text class="tl-k">作业时长 </text>
                <text class="tl-act">{{ n.operTime }}</text>
              </view>
            </view>
          </view>
          <view class="ds-empty" v-else>
            <text class="e-txt">暂无行程节点</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🚚</text></view>
        <text class="e-txt">{{ loading ? '任务加载中…' : '暂无任务详情' }}</text>
        <text class="e-sub">{{ loading ? '正在查询运输任务' : '未查询到该运输任务' }}</text>
      </view>
    </view>

    <!-- 底部操作栏：位置打卡 -->
    <view class="ds-btn-bar detail-btn-bar" v-if="task">
      <view class="ds-btn primary" @click="goCheckin">前往位置打卡</view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：DriverTaskDetail
 * 功能说明：「任务详情」页。数据取自真实实体：
 *   - log_transport_task (202/9)  运输任务：任务编号/车牌/司机/路线/计划与实际装车/预计到达/进度/当前节点/延误等级/备注
 *   - log_task_node_time (202/17) 任务节点时间 + log_node_info (202/2) 节点信息 → 行程节点时间线
 *   节点状态：已出发=done（绿）/ 已到达未出发=current（蓝）/ 未到达=pending（灰）。
 *   底部提供「前往位置打卡」入口，携带任务编号进入位置打卡页。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String}  taskNo  - 任务编号（路由参数，如 YS20260923001）
 * @prop {Object}  task    - 运输任务对象
 * @prop {Array}   nodes   - 行程节点数组（按 seq 升序）
 * @prop {Boolean} loading - 是否正在加载
 *
 * 事件说明：
 * @event onLoad      - 页面加载，读取任务编号并加载任务与节点
 * @event goBack      - 返回上一页
 * @event loadDetail  - 加载运输任务详情
 * @event loadNodes   - 加载行程节点
 * @event goCheckin   - 前往位置打卡
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「司机任务详情」页
 * 2026/10/12     毛健康      详情接口改名为 getDriverTaskDetail；修复详情查不到数据的问题
 *                         （原 mock 仅有 RW-260826-001 一条，与列表的 PS-* 编号对不上，页面恒为空状态）
 * 2026/10/12     毛健康      数据源改为真实实体（任务 202/9 + 节点 202/17 + 节点信息 202/2），
 *                         页面改为「任务详情」，去掉无效占位按钮，底部改为「前往位置打卡」
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
import '../../http/DriverTransportTask.js'

export default
{
  name: 'DriverTaskDetail',

  data()
  {
    return {
      taskNo: '',
      task: null,
      nodes: [],
      loading: true
    }
  },

  onLoad(options)
  {
    /**
     * 页面加载：读取任务编号并加载任务详情与行程节点
     * @param {Object} options - 页面路由参数（taskNo 任务编号，兼容旧的 id）
     */
    this.taskNo = (options && (options.taskNo || options.id))
      ? decodeURIComponent(options.taskNo || options.id)
      : ''
    if (!this.taskNo)
    {
      this.loading = false
      uni.showToast({ title: '缺少任务编号', icon: 'none' })
      return
    }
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
     * 加载运输任务详情与行程节点（真实实体 202/9、202/17、202/2）
     */
    async loadDetail()
    {
      this.loading = true
      try
      {
        this.task = await uni.$g.api.getTransportTaskByNo(this.taskNo)
        if (this.task)
        {
          this.nodes = await uni.$g.api.getTransportTaskNodes(this.task)
        }
      }
      catch (e)
      {
        console.error('加载运输任务详情失败:', e)
        this.task = null
        this.nodes = []
        uni.showToast({ title: '任务详情加载失败', icon: 'none' })
      }
      this.loading = false
    },

    /**
     * 前往位置打卡（携带任务编号）
     */
    goCheckin()
    {
      uni.navigateTo({
        url: '/pages/logistics/driverCheckinEdit?taskNo=' + encodeURIComponent(this.taskNo),
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    }
  }
}
</script>
