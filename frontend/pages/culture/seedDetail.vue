<style lang="scss" scoped>
.detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.detail-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 160rpx; }
.detail-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 10rpx; }
</style>

<template>
  <view class="detail-page">
    <!-- 顶部导航（蓝渐变 · 含返回 / 右侧编辑入口） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">种苗投放详情</view>
      <view class="ds-nav-right" @click="goEdit">编辑</view>
    </view>

    <view class="detail-content">
      <!-- 详情信息（还原原型 kv 信息行） -->
      <view class="detail-card" v-if="detail">
        <view
          class="ds-kv"
          :key="i"
          v-for="(f, i) in fields"
        >
          <text class="k">{{ f.k }}</text>
          <text class="v" :class="f.mono ? 'mono' : ''">{{ f.v }}</text>
        </view>
      </view>

      <!-- 空状态（无数据或批次不存在） -->
      <view class="ds-empty" v-else>
        <view class="e-ico">
          <text>🐚</text>
        </view>
        <text class="e-txt">暂无投放详情</text>
        <text class="e-sub">未查询到该批次投放记录</text>
      </view>
    </view>

    <!-- 底部删除入口 -->
    <view class="ds-btn-bar" v-if="detail">
      <view class="ds-btn danger block" @click="handleDelete">删除该批次</view>
    </view>
  </view>
</template>

<script>
import '../../http/SeedDetail.js'

/**
 * 组件名称：SeedDetail
 * 功能说明：「种苗投放详情」页，还原原型 种苗投放详情.html。
 *   - 顶部蓝渐变导航「种苗投放详情」+ 返回 + 编辑
 *   - 详情 kv 信息卡片：批次/养殖场/养殖阶段/苗种来源/品种/投放数量/总串数/密度/
 *                      检疫编号/养殖设施/投放日期/投放人
 *   - 列表页点卡片带 ?id=批次号 进入，onLoad 读取展示
 *   - 底部「删除该批次」二次确认后删除；右上「编辑」跳转编辑页
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} detail - 投放详情对象（batch/farm/stage/source/variety/qty/strings/density/quarantine/rafts/date/user）
 *
 * 事件说明：
 * @event onLoad - 页面加载，读取批次号并加载详情
 * @event goBack - 返回上一页
 * @event goEdit - 跳转编辑页
 * @event handleDelete - 二次确认后删除该批次
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「种苗投放详情」页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'SeedDetail',

  data()
  {
    return {
      batch: '',
      detail: null
    }
  },

  computed:
  {
    /**
     * 详情 kv 字段行（对齐原型 kv，含单位/等宽展示）
     * @returns {Array<Object>} [{k,v,mono}] 键值信息行数组
     */
    fields()
    {
      const d = this.detail
      if (!d) return []
      return [
        { k: '批次', v: d.batch, mono: true },
        { k: '养殖场', v: d.farm, mono: false },
        { k: '养殖阶段', v: d.stage, mono: false },
        { k: '苗种来源', v: d.source, mono: false },
        { k: '品种', v: d.variety, mono: false },
        { k: '投放数量', v: `${d.qty} 万尾`, mono: false },
        { k: '总串数', v: `${d.strings} 串`, mono: false },
        { k: '密度', v: `${d.density} 条/㎡`, mono: false },
        { k: '检疫编号', v: d.quarantine, mono: true },
        { k: '养殖设施', v: d.rafts, mono: true },
        { k: '投放日期', v: d.date, mono: false },
        { k: '投放人', v: d.user, mono: false }
      ]
    }
  },

  /**
   * 页面加载：读取列表页带入的批次号并加载详情
   * @param {Object} options - 页面路由参数
   */
  onLoad(options)
  {
    this.batch = (options && options.id) ? decodeURIComponent(options.id) : ''
    this.loadDetail()
  },

  methods:
  {
    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack(
      {
        delta: 1
      })
    },

    /**
     * 加载种苗投放详情
     * @returns {Promise<void>}
     */
    async loadDetail()
    {
      try
      {
        this.detail = await uni.$g.api.getSeedDetailByBatch(this.batch)
      }
      catch (e)
      {
        console.error('加载种苗投放详情失败:', e)
        this.detail = null
      }
    },

    /**
     * 右上角编辑：跳转编辑页（携带批次号）
     */
    goEdit()
    {
      if (!this.batch) return
      const query = `?id=${encodeURIComponent(this.batch)}`
      uni.navigateTo(
      {
        url: '/pages/culture/seedEdit' + query
      })
    },

    /**
     * 删除该批次（二次确认）
     * @returns {Promise<void>}
     */
    handleDelete()
    {
      uni.showModal(
      {
        title: '提示',
        content: `确定删除投放批次 ${this.batch}？`,
        confirmColor: '#f5222d',
        success: async (res) =>
        {
          if (!res.confirm) return
          try
          {
            await uni.$g.api.removeSeedByBatch(this.batch)
            uni.showToast(
            {
              title: '已删除',
              icon: 'none'
            })
            setTimeout(() => uni.navigateBack(), 500)
          }
          catch (e)
          {
            console.error('删除投放记录失败:', e)
            uni.showToast(
            {
              title: '操作失败，请重试',
              icon: 'none'
            })
          }
        }
      })
    }
  }
}
</script>
