<style lang="scss" scoped>
.dd-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.dd-content { position: relative; display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.dd-title { padding: 12rpx 4rpx 0; font-size: 32rpx; font-weight: 700; color: #2a2e37; }
.dd-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 24rpx; }
.dd-mono { font-family: monospace; letter-spacing: 1rpx; }
.dd-summary { padding: 28rpx 28rpx 12rpx; }
.df-head { display: flex; align-items: center; gap: 16rpx; }
.df-no { flex: 1; min-width: 0; font-size: 36rpx; font-weight: 700; color: #262626; word-break: break-all; }
.df-route { padding: 16rpx 4rpx 6rpx; font-size: 25rpx; color: #909399; }
.dd-kv-card { padding: 12rpx 8rpx; }
.goods-card { padding: 0 24rpx 20rpx; }
.goods-head { display: flex; align-items: center; gap: 16rpx; padding: 20rpx 8rpx; font-size: 25rpx; color: #909399; }
.goods-head .g-variety { flex: 1; }
.goods-row { display: flex; align-items: center; gap: 16rpx; padding: 22rpx 8rpx; border-top: 1rpx solid #f3f5f9; font-size: 28rpx; color: #262626; }
.goods-row .g-variety { flex: 1; min-width: 0; }
.goods-row .g-spec { color: #595959; }
.goods-row .g-qty { font-weight: 600; color: #1890ff; }
.trace-card { padding: 16rpx 24rpx 20rpx; }
.tl { position: relative; padding: 0 0 40rpx 56rpx; }
.tl:last-child { padding-bottom: 8rpx; }
.tl::before { position: absolute; left: 18rpx; top: 40rpx; bottom: -4rpx; width: 3rpx; background: #e8e8e8; content: ''; }
.tl:last-child::before { display: none; }
.tl-ic { position: absolute; display: flex; align-items: center; justify-content: center; left: 0; top: 6rpx; width: 40rpx; height: 40rpx; border: 1rpx solid #d9e6fb; background: #e6f7ff; font-size: 24rpx; color: #1890ff; border-radius: 50%; }
.tl.done .tl-ic { border-color: #d2ebdd; background: #f6ffed; color: #52c41a; }
.tl-cur .tl-ic { border-color: #f0ddbb; background: #fff7e6; color: #fa8c16; }
.tl-tit { display: flex; align-items: center; gap: 12rpx; font-size: 28rpx; font-weight: 600; color: #262626; }
.tl-pill { padding: 0 10rpx; border: 1rpx solid #d9e6fb; background: #e6f7ff; font-size: 20rpx; font-weight: 500; color: #1890ff; border-radius: 8rpx; }
.tl-time { margin-top: 6rpx; font-size: 22rpx; color: #909399; }
.tl-desc { margin-top: 6rpx; font-size: 25rpx; line-height: 1.5; color: #595959; }
.punch-card { padding: 0 24rpx; }
.punch-row { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 4rpx; border-bottom: 1rpx solid #f3f5f9; }
.punch-row:last-child { border-bottom: none; }
.punch-ic { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 56rpx; height: 56rpx; background: #e6f7ff; font-size: 26rpx; color: #1890ff; border-radius: 16rpx; }
.punch-main { flex: 1; min-width: 0; }
.punch-t { display: flex; align-items: center; gap: 12rpx; font-size: 28rpx; font-weight: 600; color: #262626; }
.punch-s { margin-top: 6rpx; font-size: 24rpx; line-height: 1.4; color: #909399; }
.punch-arw { flex-shrink: 0; font-size: 32rpx; color: #c0c4cc; }
.map-card { padding: 16rpx 24rpx 20rpx; }
.mapbox { position: relative; overflow: hidden; height: 220rpx; border: 1rpx solid #e4e9f0; background: linear-gradient(180deg, #eef4ff, #f7f9fb); border-radius: 16rpx; }
.mb-pin { position: absolute; display: flex; align-items: center; justify-content: center; left: 50%; top: 50%; width: 48rpx; height: 48rpx; background: #1890ff; font-size: 24rpx; color: #fff; opacity: 0.12; border-radius: 50%; transform: translate(-50%, -50%); }
.tk { position: absolute; width: 18rpx; height: 18rpx; border: 3rpx solid #fff; background: #1890ff; box-shadow: 0 1rpx 6rpx rgba(10, 32, 81, 0.3); border-radius: 50%; }
.tk-done { background: #52c41a; }
.tk-cur { background: #fa8c16; }
.mb-label { position: absolute; left: 0; right: 0; bottom: 0; padding: 8rpx; font-size: 22rpx; color: #595959; text-align: center; }
.dd-btn-bar .ds-btn { flex: 1; }
</style>

<template>
  <view class="dd-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack"><text>‹</text></view>
      <text class="ds-nav-title">送货单详情</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="dd-content">
      <view v-if="detail">
        <!-- 送货单概要 -->
        <view class="dd-card dd-summary">
          <view class="df-head">
            <text class="df-no">{{ detail.no }}</text>
            <text class="ds-tag" :class="detail.tag">{{ detail.status }}</text>
          </view>
          <view class="df-route">{{ detail.route }}</view>
        </view>

        <!-- 基本信息 -->
        <view class="dd-title">基本信息</view>
        <view class="dd-card dd-kv-card">
          <view class="ds-kv">
            <text class="k">送货单号</text>
            <text class="v dd-mono">{{ detail.no }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">所属批次</text>
            <text class="v dd-mono">{{ detail.batch }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">发货方</text>
            <text class="v">{{ detail.sender }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">收货方</text>
            <text class="v">{{ detail.receiver }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">司机</text>
            <text class="v">{{ detail.driver }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">车牌</text>
            <text class="v dd-mono">{{ detail.plate }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">装车时间</text>
            <text class="v dd-mono">{{ detail.load }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">送达时间</text>
            <text class="v dd-mono">{{ detail.arrive }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">状态</text>
            <view class="v">
              <text class="ds-tag" :class="detail.tag">{{ detail.status }}</text>
            </view>
          </view>
        </view>

        <!-- 货物明细 -->
        <view class="dd-title">货物明细</view>
        <view class="dd-card goods-card">
          <view class="goods-head">
            <text class="g-variety">品种</text>
            <text class="g-spec">规格</text>
            <text class="g-qty">数量</text>
          </view>
          <view
            class="goods-row"
            :key="g.variety + g.spec"
            v-for="g in detail.goods"
          >
            <text class="g-variety">{{ g.variety }}</text>
            <text class="g-spec">{{ g.spec }}</text>
            <text class="g-qty">{{ g.qty }} {{ g.unit }}</text>
          </view>
        </view>

        <!-- 送货溯源 · 司机出发起打卡点 -->
        <view class="dd-title">送货溯源 · 司机出发起打卡点</view>
        <view class="dd-card trace-card">
          <view
            class="tl"
            :class="[t.done ? 'done' : 'tl-cur']"
            :key="i"
            v-for="(t, i) in detail.trace"
          >
            <view class="tl-ic"><text>{{ t.ico }}</text></view>
            <view class="tl-tit">
              <text>{{ t.key }}</text>
              <text class="tl-pill">{{ t.pill }}</text>
            </view>
            <view class="tl-time">{{ t.time }}</view>
            <view class="tl-desc">{{ t.desc }}</view>
          </view>
        </view>

        <!-- 司机位置打卡记录 -->
        <view class="dd-title">司机位置打卡记录</view>
        <view class="dd-card punch-card">
          <view
            class="punch-row"
            :key="idx"
            v-for="(p, idx) in detail.punches"
          >
            <view class="punch-ic"><text>卡</text></view>
            <view class="punch-main">
              <view class="punch-t">
                <text>{{ p.key }}</text>
                <text class="ds-tag" :class="p.tag">{{ p.tagText }}</text>
              </view>
              <view class="punch-s">{{ p.desc }}</view>
            </view>
            <text class="punch-arw">›</text>
          </view>
        </view>

        <!-- 运输轨迹点位 -->
        <view class="dd-title">运输轨迹点位</view>
        <view class="dd-card map-card">
          <view class="mapbox">
            <view class="mb-pin"><text>定</text></view>
            <view class="tk tk-done" style="left: 24%; top: 38%;"></view>
            <view class="tk tk-done" style="left: 48%; top: 48%;"></view>
            <view class="tk tk-cur" style="left: 72%; top: 40%;"></view>
            <view class="mb-label"><text>{{ detail.track }}</text></view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🚫</text></view>
        <text class="e-txt">暂无送货单详情</text>
        <text class="e-sub">未查询到该送货单</text>
      </view>
    </view>

    <!-- 底部操作：查看轨迹 / 确认送达 -->
    <view class="ds-btn-bar dd-btn-bar" v-if="detail">
      <view class="ds-btn plain" @click="viewTrack"><text>查看轨迹</text></view>
      <view class="ds-btn primary" @click="confirmDelivery"><text>确认送达</text></view>
    </view>
  </view>
</template>

<script>
import '../../http/DeliveryDetail.js'

/**
 * 组件名称：DeliveryDetail
 * 功能说明：大蚝产业基础信息平台移动端「送货单详情」页，还原原型 送货单详情.html。
 *           顶部蓝渐变导航「送货单详情」+ 返回；展示送货单概要、基本信息 kv、
 *           货物明细、送货溯源时间线、司机位置打卡记录与运输轨迹点位，
 *           底部固定「查看轨迹 / 确认送达」操作栏。
 *           列表页点卡片带 ?id=送货单ID 进入，onLoad 读取展示。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number} id     - 送货单ID（路由参数）
 * @prop {Object} detail - 送货单详情对象
 *         (no/status/batch/sender/receiver/driver/plate/load/arrive/route/tag/
 *          goods[{variety,spec,qty,unit}]/trace[{ico,key,pill,time,desc,done}]/
 *          punches[{key,tag,tagText,desc}]/track)
 *
 * 事件说明：
 * @event onLoad          - 页面加载，读取送货单ID并加载详情
 * @event goBack          - 返回上一页
 * @event loadDetail      - 加载送货单详情
 * @event viewTrack       - 点击「查看轨迹」跳转轨迹查看
 * @event confirmDelivery - 点击「确认送达」更新状态并提示
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「送货单详情」页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/19     毛健康      兼容列表「编辑」只带单号进入：按 id 查不到时再用 no 查询，避免详情空白
 */
export default
{
  name: 'DeliveryDetail',

  data()
  {
    return {
      id: '',
      no: '',
      detail: null
    }
  },

  onLoad(options)
  {
    /**
     * 页面加载：读取列表页带入的送货单ID（兼容只带单号的旧链接）
     * @param {Object} options - 页面路由参数
     */
    const opt = options || {}
    this.id = opt.id ? decodeURIComponent(opt.id) : ''
    this.no = opt.no ? decodeURIComponent(opt.no) : ''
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
     * 加载送货单详情
     * @returns {Promise<void>}
     */
    async loadDetail()
    {
      try
      {
        let detail = null
        if (this.id)
        {
          detail = await uni.$g.api.getDeliveryDetailById(this.id)
        }
        if (!detail && this.no)
        {
          detail = await uni.$g.api.getDeliveryDetailByNo(this.no)
        }
        this.detail = detail
      }
      catch (e)
      {
        console.error('加载送货单详情失败:', e)
        this.detail = null
      }
    },

    /**
     * 点击「查看轨迹」打开司机轨迹查看
     */
    viewTrack()
    {
      uni.navigateTo({
        url: '/pages/logistics/driverTrack?id=' + this.id,
        fail: () =>
        {
          uni.showToast({ title: '轨迹页打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 点击「确认送达」更新送货状态并提示
     */
    async confirmDelivery()
    {
      if (this.detail.status === '已送达' || this.detail.status === '已完成')
      {
        uni.showToast({ title: '该送货单已完成送达', icon: 'none' })
        return
      }
      const ok = await uni.$g.api.confirmDelivery(this.id)
      if (ok)
      {
        uni.showToast({ title: '已确认送达', icon: 'success' })
        this.detail = await uni.$g.api.getDeliveryDetailById(this.id)
      }
      else
      {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    }
  }
}
</script>
