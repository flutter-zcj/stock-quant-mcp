<style lang="scss" scoped>
.detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.detail-content { position: relative; display: flex; flex: 1; flex-direction: column; padding: 24rpx 32rpx; padding-bottom: 80rpx; }
.group-title { padding: 12rpx 4rpx; font-size: 32rpx; font-weight: 700; color: #2a2e37; }
.detail-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 24rpx; }
.detail-mono { font-family: monospace; letter-spacing: 1rpx; }
.detail-kv-value { display: inline-flex; align-items: center; gap: 12rpx; min-width: 0; }
</style>

<template>
  <view class="detail-page">
    <!-- 顶部导航（蓝渐变 · 返回 / 右侧编辑入口） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">净化记录详情</view>
      <view class="ds-nav-right" @click="goEdit">编辑</view>
    </view>

    <view class="detail-content">
      <!-- 净化信息（还原原型 kv 信息行） -->
      <template v-if="detail">
        <view class="group-title">净化信息</view>

        <view class="detail-card">
          <view
            class="ds-kv"
            :key="i"
            v-for="(f, i) in fields"
            :style="{ alignItems: f.alignTop ? 'flex-start' : 'baseline' }"
          >
            <text class="k">{{ f.k }}</text>
            <text class="v" :class="f.mono ? 'detail-mono' : ''">
              <text class="detail-kv-value">{{ f.v }}</text>
              <text
                class="ds-tag"
                :class="f.tag"
                v-if="f.tag"
              >{{ f.tagText }}</text>
            </text>
          </view>
        </view>
      </template>

      <!-- 空状态（无数据或记录不存在） -->
      <view class="ds-empty" v-else>
        <view class="e-ico">
          <text>🧪</text>
        </view>
        <text class="e-txt">暂无净化详情</text>
        <text class="e-sub">未查询到该净化记录</text>
      </view>
    </view>
  </view>
</template>

<script>
import '../../http/PurifyDetail.js'

/**
 * 组件名称：PurifyDetail
 * 功能说明：「净化记录详情」页，还原原型 净化记录详情.html。
 *   - 顶部蓝渐变导航「净化记录详情」+ 返回 + 编辑
 *   - 净化信息 kv 卡片：加工批次号/原料批次号/净化方式/净化开始时间/净化结束时间/
 *     水温/海水盐度/PH值/操作人/备注/完成状态
 *   - 完成状态标签：待录入=灰 / 进行中=蓝 / 已完成=绿
 *   - 列表页点卡片带 ?id=记录ID 进入，onLoad 读取展示
 *   - 右上「编辑」跳转编辑页
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} id     - 净化记录ID（路由参数）
 * @prop {Object} detail - 净化记录详情对象
 *         (id/batch/raw/method/tstart/tend/temp/sal/ph/oper/remark/status)
 *
 * 事件说明：
 * @event onLoad    - 页面加载，读取记录ID并加载详情
 * @event goBack    - 返回上一页
 * @event goEdit    - 跳转编辑页
 * @event loadDetail - 加载净化记录详情
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「净化记录详情」页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'PurifyDetail',

  data()
  {
    return {
      id: '',
      detail: null
    }
  },

  computed:
  {
    /**
     * 详情 kv 字段行（对齐原型 kv，含等宽/单位/行首对齐/状态标签展示）
     * @returns {Array<Object>} [{k,v,mono,alignTop,tag,tagText}] 信息行数组
     */
    fields()
    {
      const d = this.detail
      if (!d) return []
      const statusInfo = this.statusTagInfo(d.status || '待录入')
      const rows =
      [
        { k: '加工批次号', v: d.batch, mono: true, alignTop: false },
        { k: '原料批次号', v: d.raw, mono: true, alignTop: false },
        { k: '净化方式', v: d.method || '—', mono: false, alignTop: false },
        { k: '净化开始时间', v: d.tstart || '—', mono: true, alignTop: false },
        { k: '净化结束时间', v: d.tend || '—', mono: true, alignTop: false },
        { k: '水温', v: (Number(d.temp) ? d.temp + ' ℃' : '—'), mono: false, alignTop: false },
        { k: '海水盐度', v: (Number(d.sal) ? d.sal + ' ‰' : '—'), mono: false, alignTop: false },
        { k: 'PH 值', v: (Number(d.ph) ? String(d.ph) : '—'), mono: false, alignTop: false },
        { k: '操作人', v: d.oper || '—', mono: false, alignTop: false },
        { k: '备注', v: d.remark || '—', mono: false, alignTop: true },
        { k: '完成状态', v: '', mono: false, alignTop: true, tag: statusInfo.cls, tagText: statusInfo.text }
      ]
      return rows
    }
  },

  onLoad(options)
  {
    /**
     * 页面加载：读取列表页带入的记录ID并加载详情
     * @param {Object} options - 页面路由参数
     */
    this.id = (options && options.id) ? decodeURIComponent(options.id) : ''
    this.loadDetail()
  },

  methods:
  {
    /**
     * 状态标签样式映射（待录入=灰 / 进行中=蓝 / 已完成=绿）
     * @param {String} status - 完成状态
     * @returns {Object} {cls, text} 标签类名与展示文本
     */
    statusTagInfo(status)
    {
      if (status === '已完成')
      {
        return { cls: 'green', text: status }
      }
      if (status === '进行中')
      {
        return { cls: 'blue', text: status }
      }
      return { cls: 'gray', text: '待录入' }
    },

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
     * 加载净化记录详情
     * @returns {Promise<void>}
     */
    async loadDetail()
    {
      try
      {
        this.detail = await uni.$g.api.getPurifyDetailById(this.id)
      }
      catch (e)
      {
        console.error('加载净化记录详情失败:', e)
        this.detail = null
      }
    },

    /**
     * 右上角编辑：跳转编辑页（携带记录ID）
     */
    goEdit()
    {
      if (!this.id) return
      const query = `?id=${encodeURIComponent(this.id)}`
      uni.navigateTo(
      {
        url: '/pages/processing/purifyEdit' + query
      })
    }
  }
}
</script>
