<style lang="scss" scoped>
.bo-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.bo-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.bo-stat { display: flex; align-items: center; gap: 12rpx; padding: 20rpx 24rpx; border: 1rpx solid #d4e3f7; background: linear-gradient(90deg, #eff5ff, #f5f9ff); font-size: 28rpx; font-weight: 600; color: #2a2e37; border-radius: 14rpx; }
.bo-stat .st-ico { margin-right: 10rpx; font-size: 30rpx; }
.bo-stat .st-num { font-weight: 700; color: #1558a8; }
.bo-stat .st-sub { margin-left: auto; font-size: 22rpx; font-weight: 400; color: #707a8c; }
.bo-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 16rpx 24rpx; border: 1rpx solid #dceafb; margin-top: -8rpx; background: #f2f8ff; font-size: 24rpx; line-height: 1.5; color: #1558a8; border-radius: 12rpx; }
.bo-tip .tip-ico { flex-shrink: 0; }
.bo-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.bo-row { display: flex; align-items: center; gap: 16rpx; padding: 24rpx 28rpx; border-bottom: 1rpx solid #f0f3f8; }
.bo-row:last-child { border-bottom: none; }
.bo-row:active { background: #fafbfc; }
.bo-row .br-main { flex: 1; min-width: 0; }
.bo-row .br-n { font-size: 28rpx; font-weight: 600; color: #262626; word-break: break-all; }
.bo-row .br-d { margin-top: 6rpx; font-size: 23rpx; color: #8c8c8c; word-break: break-all; }
.bo-row .br-step { margin-top: 6rpx; font-size: 22rpx; color: #4a5568; word-break: break-all; }
.bo-row .br-arrow { flex-shrink: 0; font-size: 32rpx; line-height: 1; color: #c0c4cc; }
.bo-card .empty { padding: 60rpx; font-size: 26rpx; color: #8c8c8c; text-align: center; }
</style>

<template>
  <view class="bo-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">加工批次总览</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="bo-content">
      <!-- 统计行 -->
      <view class="bo-stat">
        <text class="st-ico">📊</text>
        <text>共 <text class="st-num">{{ allRows.length }}</text> 个加工批次</text>
        <text class="st-sub" v-if="keyword && allRows.length">已筛选 {{ list.length }} 个</text>
      </view>

      <!-- 说明行 -->
      <view class="bo-tip">
        <text class="tip-ico">ⓘ</text>
        <text>展示全部加工批次，选择批次后进入该批次的基本信息表单进行编辑</text>
      </view>

      <!-- 搜索：批次号 / 产品 / 养殖场 / 原料批次 -->
      <view class="ds-search">
        <text style="flex-shrink: 0;">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索批次号 / 产品 / 养殖场 / 原料批次"
          confirm-type="search"
          @confirm="handleSearch"
          @input="handleSearch"
        />
        <text class="s-btn" @tap="handleSearch">查询</text>
      </view>

      <!-- 批次列表 -->
      <view class="bo-card" v-if="list.length">
        <view
          class="bo-row"
          :key="b.id"
          v-for="b in list"
          @tap="openBatch(b)"
        >
          <view class="br-main">
            <view class="br-n">{{ b.no }}</view>
            <view class="br-d" v-if="b.sub">{{ b.sub }}</view>
            <view class="br-step" v-if="b.meta">{{ b.meta }}</view>
          </view>
          <text
            class="ds-tag"
            :class="b.tag"
            v-if="b.status"
          >{{ b.status }}</text>
          <text class="br-arrow">›</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>📦</text></view>
        <text class="e-txt">{{ allRows.length ? '没有匹配的加工批次' : '暂无加工批次' }}</text>
        <text class="e-sub">{{ allRows.length ? '换个关键字试试' : '请先在「原料来源」登记原料' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：BatchOverview
 * 功能说明：加工批次总览页（工作台「加工录入」分组第一项「总览」的落地页）。
 *           展示**全部**加工批次（proc_processing_record 301/2），支持关键字本地过滤；
 *           选中批次后进入「加工批次基本信息」属性表单页对批次档案进行编辑。
 *
 * 数据来源：
 * - 列表 → uni.$g.api.getProcessTaskList()（不传环节名 = 返回全部批次）
 *
 * 参数说明：
 * @prop {String} keyword - 搜索关键字
 * @prop {Array}  allRows - 全量批次列表（只请求一次）
 * @prop {Array}  list    - 按关键字过滤后的批次列表（{id, no, sub, meta, status, tag}）
 *
 * 事件说明：
 * @event onShow      - 页面显示，拉取全部加工批次（从编辑页返回时也会刷新）
 * @event loadList    - 拉取全部加工批次并映射为列表项
 * @event applyFilter - 按关键字本地过滤批次列表
 * @event handleSearch- 触发关键字查询
 * @event openBatch   - 选中批次后携带 id 跳转批次基本信息编辑页
 * @event handleBack  - 返回上一页
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/10/13     毛健康      初始创建：工作台「加工录入 → 总览」，全部批次列表 → 批次基本信息编辑
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口注册（加工批次列表 / 批次基本信息表单）
import '../../http/ProcessTask.js'

/** 批次基本信息编辑页路径 */
const EDIT_PAGE = '/pages/processing/batchEdit'

export default
{
  name: 'BatchOverview',

  data()
  {
    return {
      keyword: '',
      allRows: [],
      list: [],
      loading: false
    }
  },

  // onShow：页面显示即刷新（从基本信息编辑页返回时同步最新数据）
  onShow()
  {
    this.loadList()
  },

  methods:
  {
    /**
     * 拉取全部加工批次（不传环节名 = 全部），并映射为列表项
     */
    async loadList()
    {
      if (this.loading)
      {
        return
      }
      this.loading = true
      try
      {
        const tasks = await uni.$g.api.getProcessTaskList()
        this.allRows = (tasks || []).map(function (r)
        {
          const sub = [
            r.product,
            r.variety,
            r.ylbatch ? ('原料批次 ' + r.ylbatch) : ''
          ]
            .filter(Boolean)
            .join(' · ')
          const meta = [
            r.farm,
            r.latestStep ? ('最新环节 ' + r.latestStep) : '',
            r.latestOpTime ? ('操作时间 ' + r.latestOpTime) : '',
            r.compliance ? ('原料 ' + r.compliance) : ''
          ]
            .filter(Boolean)
            .join('｜')
          return {
            id: r.id,
            no: r.no,
            sub: sub,
            meta: meta,
            status: r.status || '',
            tag: uni.$g.api.getProcessTaskStatusTag ? uni.$g.api.getProcessTaskStatusTag(r.status) : ''
          }
        })
      }
      catch (e)
      {
        console.error('查询加工批次总览失败:', e)
        this.allRows = []
      }
      this.loading = false
      this.applyFilter()
    },

    /**
     * 按关键字本地过滤（匹配批次号 / 产品 / 品种 / 原料批次 / 养殖场 / 最新环节）
     */
    applyFilter()
    {
      const kw = (this.keyword || '').trim().toLowerCase()
      this.list = kw
        ? this.allRows.filter(function (b)
        {
          const hay = [b.no, b.sub, b.meta].join(' ').toLowerCase()
          return hay.indexOf(kw) > -1
        })
        : this.allRows
    },

    /**
     * 触发关键字查询（搜索框回车或点击查询按钮）
     */
    handleSearch()
    {
      this.applyFilter()
    },

    /**
     * 选中批次：携带主键 id 进入「加工批次基本信息」编辑页
     * @param {Object} b - 选中的批次项（含 id）
     */
    openBatch(b)
    {
      if (!b || b.id === undefined || b.id === null)
      {
        uni.showToast({ title: '该批次缺少主键，无法编辑', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: EDIT_PAGE + '?id=' + encodeURIComponent(b.id),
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
