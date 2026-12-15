<style lang="scss" scoped>
.facility-detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.fac-nav-back { font-weight: 400; }
.fac-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 40rpx; }
.fac-sec-title { display: flex; align-items: center; gap: 16rpx; padding: 12rpx 4rpx; font-size: 32rpx; font-weight: 700; color: #262626; }
.fac-sec-title::before { flex-shrink: 0; width: 6rpx; height: 28rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
.fac-mono { font-family: monospace; letter-spacing: 1rpx; }
</style>

<template>
  <view class="facility-detail-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text class="fac-nav-back">‹</text></view>
      <text class="ds-nav-title">养殖设施详情</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="fac-content">
      <!-- 设施信息 -->
      <template v-if="detail">
        <view class="fac-sec-title">设施信息</view>
        <view class="ds-card">
          <view class="ds-kv">
            <text class="k">设施编号</text>
            <text class="v fac-mono">{{ detail.no }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">类型</text>
            <text class="v">{{ detail.type }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">规格</text>
            <text class="v">{{ detail.spec }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">面积</text>
            <text class="v">{{ detail.size }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">状态</text>
            <text class="v">
              <text class="ds-tag" :class="detail.tag">{{ detail.status }}</text>
            </text>
          </view>
          <view class="ds-kv">
            <text class="k">关联批次</text>
            <text class="v fac-mono">{{ detail.batch || '未投放' }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">养殖区</text>
            <text class="v">{{ detail.area }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">备注</text>
            <text class="v">{{ detail.remark || '—' }}</text>
          </view>
        </view>
      </template>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🛶</text></view>
        <text class="e-txt">暂无设施详情</text>
        <text class="e-sub">该设施不存在或已被删除</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：FacilityDetail
 * 功能说明：大蚝产业基础信息平台移动端「养殖设施详情」页，100%还原原型 养殖设施详情.html。
 *           顶部蓝渐变导航 + 「设施信息」板块（编号/类型/规格/面积/状态标签/关联批次/
 *           养殖区/备注），只读展示。
 *           由养殖设施列表页点击卡片携带 no 进入，onLoad 读取并展示。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} detail - 设施详情数据（no/type/spec/size/status/tag/batch/area/remark）
 *
 * 事件说明：
 * @event onLoad - 页面加载，读取路由参数 no（兼容 id）并加载详情
 * @event loadDetail - 根据编号调用接口加载并赋值详情数据
 * @event goBack - 返回上一页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与样式
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/FacilityDetail.js'

export default
{
  name: 'FacilityDetail',

  data()
  {
    return {
      detail: null
    }
  },

  /**
   * 页面加载：读取路由参数 no（兼容 id）并加载详情
   * @param {Object} options - 路由参数（含 no/id）
   */
  onLoad(options)
  {
    const no = options.no || options.id
    this.loadDetail(no)
  },

  methods:
  {
    /**
     * 根据编号调用接口加载并赋值详情数据
     * @param {String|Number} no - 设施编号
     */
    async loadDetail(no)
    {
      if (!no)
      {
        return
      }
      this.detail = await uni.$g.api.getFacilityDetailById(no)
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    }
  }
}
</script>
