<style lang="scss" scoped>
.growth-trend-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.trend-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 48rpx; }
.trend-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 20rpx; }
.trend-card.pad { padding: 28rpx 28rpx 24rpx; }
.batch-kv { display: flex; align-items: baseline; gap: 24rpx; padding: 22rpx 28rpx; }
.batch-kv + .batch-kv { border-top: 1rpx solid #f3f5f9; }
.batch-kv .k { flex-shrink: 0; width: 128rpx; font-size: 26rpx; color: #8c8c8c; }
.batch-kv .v { flex: 1; min-width: 0; font-size: 26rpx; color: #262626; word-break: break-all; }
.summary-row { display: flex; align-items: stretch; }
.summary-item { display: flex; flex: 1; flex-direction: column; align-items: center; gap: 8rpx; padding: 20rpx 4rpx; }
.summary-item + .summary-item { border-left: 1rpx solid #f3f5f9; }
.summary-item .si-label { font-size: 22rpx; color: #8c8c8c; }
.summary-item .si-val { font-size: 36rpx; font-weight: 700; color: #2a2e37; }
.summary-item .si-val .si-unit { margin-left: 4rpx; font-size: 22rpx; font-weight: 400; color: #8c8c8c; }
.summary-item .si-val.up { color: #52c41a; }
.card-cap { display: flex; align-items: center; gap: 8rpx; padding: 4rpx 4rpx 20rpx; font-size: 28rpx; font-weight: 600; color: #262626; }
.card-cap::before { flex-shrink: 0; width: 6rpx; height: 26rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
.chart-box { width: 100%; height: 460rpx; }
.trend-table { width: 100%; font-size: 24rpx; border-collapse: collapse; }
.trend-table-header, .trend-table-row { display: flex; }
.trend-table-header .th, .trend-table-row .td { flex: 1; padding: 18rpx 6rpx; border-bottom: 1rpx solid #f0f0f0; text-align: center; white-space: nowrap; }
.trend-table-header .th { background: #f5f6fa; font-size: 22rpx; font-weight: 600; color: #8c8c8c; }
.trend-table-row .td.label { flex: 1.2; font-weight: 600; color: #262626; text-align: left; }
.trend-table-row .td.cur { background: #eef4ff; }
.trend-table-row .td.cur .td-val { font-weight: 600; color: #1890ff; }
.trend-table-row .td.cur .td-val.good { color: #52c41a; }
.trend-note { padding: 16rpx 4rpx 0; font-size: 22rpx; line-height: 1.6; color: #8c8c8c; }
.tpl-btn { display: flex; align-items: center; justify-content: center; height: 88rpx; border: 1rpx solid #1890ff; margin-top: 8rpx; background: #fff; font-size: 30rpx; font-weight: 600; color: #1890ff; border-radius: 18rpx; }
</style>

<template>
  <view class="growth-trend-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">批次生长趋势</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="trend-content">
      <!-- 批次上下文（还原原型卡片 kv；展示当前所选批次） -->
      <view class="trend-card" v-if="batchCtx">
        <view class="batch-kv">
          <text class="k">养殖批次</text>
          <text class="v">{{ batchCtx.batchFull }}</text>
        </view>
        <view class="batch-kv">
          <text class="k">采集记录</text>
          <text class="v">{{ batchCtx.count }} 次{{ batchCtx.lastDate ? ' · 最近 ' + batchCtx.lastDate : '' }}</text>
        </view>
        <view class="batch-kv">
          <text class="k">指标</text>
          <text class="v">{{ batchCtx.indicators }}</text>
        </view>
      </view>

      <!-- 空态：该批次尚无采集数据 -->
      <view class="trend-card pad" v-if="batchCtx && !hasData">
        <view class="ds-empty">
          <view class="e-ico">
            <text>📈</text>
          </view>
          <text class="e-txt">该批次暂无生长采集数据</text>
          <text class="e-sub">返回采集页提交本批次生长数据后即可查看趋势</text>
        </view>
      </view>

      <!-- 顶部摘要（平均壳长/平均重量/环比） -->
      <view class="trend-card" v-if="summary && hasData">
        <view class="summary-row">
          <view class="summary-item">
            <text class="si-label">平均壳长</text>
            <text class="si-val">{{ summary.avgShell }}<text class="si-unit">cm</text></text>
          </view>
          <view class="summary-item">
            <text class="si-label">平均重量</text>
            <text class="si-val">{{ summary.avgWeight }}<text class="si-unit">g</text></text>
          </view>
          <view class="summary-item">
            <text class="si-label">出肉率环比</text>
            <text class="si-val up">{{ summary.yieldRatio }}<text class="si-unit">%</text></text>
          </view>
        </view>
      </view>

      <!-- 生长趋势图表（qiun-data-charts 折线） -->
      <view class="trend-card pad" v-if="chartData && hasData">
        <view class="card-cap">壳长 / 体重生长趋势</view>
        <view class="chart-box">
          <qiun-data-charts
            type="line"
            :opts="chartOpts"
            :chartData="chartData"
          />
        </view>
      </view>

      <!-- 阶段数据表格（近 5 次采集明细） -->
      <view class="trend-card pad" v-if="tableHeads.length">
        <view class="card-cap">近 5 次采集明细</view>
        <view class="trend-table">
          <view class="trend-table-header">
            <view class="th">日期</view>
            <view
              class="th"
              :class="{ cur: h.cur }"
              :key="h.date"
              v-for="h in tableHeads"
            >{{ h.date }}</view>
          </view>
          <view
            class="trend-table-row"
            :key="row.label"
            v-for="row in tableRows"
          >
            <view class="td label">{{ row.label }}</view>
            <view
              class="td"
              :class="{ cur: cell.cur }"
              :key="i"
              v-for="(cell, i) in row.cells"
            >
              <text class="td-val" :class="{ good: row.good && cell.cur }">{{ cell.v }}</text>
            </view>
          </view>
        </view>
        <view class="trend-note">随每次生长数据采集自动更新 · 已归档至批次全周期档案</view>
      </view>

      <!-- 查看批次档案时间线（临时隐藏：入口保留，showTimeline 置 true 即可恢复） -->
      <view
        class="tpl-btn"
        v-if="showTimeline"
        @click="goTimeline"
      >
        <text>查看批次档案时间线</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：GrowthTrend
 * 功能说明：大蚝小程序「批次生长趋势」页，100%还原原型 生长趋势.html。
 *           顶部蓝渐变导航「批次生长趋势」+ 返回；批次上下文卡片（养殖批次/采集记录/指标），
 *           顶部摘要（平均壳长/平均重量/出肉率环比），生长趋势图表（qiun-data-charts 折线，壳长/体重，
 *           easycom 已配置 qiun），阶段数据表格（近 5 次采集明细，当前列高亮）与趋势说明，
 *           底部「查看批次档案时间线」入口。
 *           **本页数据全部按上一页（采集页）所选批次取数**：路由带 batchId（批次 id）+ batch（批次号），
 *           由 GrowthTrend.js 的 getBatchContext / getTrendSummary / getTrendDetail 按 batch_id 过滤；
 *           未带批次时（无上下文的入口）退回「最近一次有采集数据的批次」；该批次无数据时走空态。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number} batchId   - 当前批次 id（路由参数，aqu_culture_batch.id）
 * @prop {String} batchNo   - 当前批次号（路由参数，展示用）
 * @prop {Object} batchCtx  - 批次上下文（batch/variety/stage/batchFull/indicators/count/lastDate）
 * @prop {Object} summary   - 顶部摘要（avgShell/avgWeight/yieldRatio）
 * @prop {Object} chartData - 折线图表数据（categories/series）
 * @prop {Object} chartOpts - 折线图配置项
 * @prop {Array}  tableHeads - 明细表表头（日期列）
 * @prop {Array}  tableRows  - 明细表行数据（壳长/体重/出肉率）
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由批次参数后加载该批次的上下文/摘要/图表明细
 * @event loadTrend - 按当前批次加载上下文/摘要/图表明细
 * @event goBack - 返回上一页
 * @event goTimeline - 跳转养殖档案时间线（原型链接，暂以提示代替）
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原「批次生长趋势」页
 * 2026/10/13     毛健康      改为按「当前所选批次」取数：onLoad 解析路由 batchId/batch 并透传给
 *                         三个取数接口（原为不传参 → 永远显示最近有数据的批次）；
 *                         批次卡片补「采集记录（次数 · 最近采集）」、批次展示改为完整的
 *                         「批次号 · 品种（阶段）」；该批次无数据时新增空态卡片
 * 2026/10/13     毛健康      临时隐藏底部「查看批次档案时间线」按钮（showTimeline 置 false，
 *                         入口与 goTimeline 逻辑保留，需要时改回 true 即恢复）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/GrowthTrend.js'

export default
{
  name: 'GrowthTrend',

  data()
  {
    return {
      // 当前批次（由采集页带入：batchId 为 aqu_culture_batch.id，batch 为批次号）
      batchId: null,
      batchNo: '',
      batchCtx: null,
      summary: null,
      // 底部「查看批次档案时间线」入口是否展示（临时隐藏，改 true 即恢复）
      showTimeline: false,
      chartData: {
        categories: [],
        series: []
      },
      chartOpts: {
        color: ['#1890ff', '#13c2c2'],
        padding: [15, 8, 5, 5],
        enableScroll: false,
        legend: {
          show: true,
          position: 'bottom',
          fontSize: 12
        },
        xAxis: {
          disableGrid: false,
          axisLabel: { fontSize: 11 }
        },
        yAxis: {
          data: [
            { min: 0, gridType: 'dash' },
            { min: 0, gridType: 'dash' }
          ]
        },
        extra: {
          line: {
            type: 'curve',
            width: 3,
            activeType: 'hollow'
          }
        }
      },
      tableHeads: [],
      tableRows: []
    }
  },

  computed:
  {
    /**
     * 当前批次是否已有采集数据（决定摘要/图表/明细是否展示，空则走空态）
     * @returns {Boolean} 是否有数据
     */
    hasData()
    {
      return !!(this.batchCtx && this.batchCtx.count > 0)
    }
  },

  /**
   * 页面加载：解析上一页带入的批次，加载该批次的趋势数据
   * @param {Object} options - 路由参数（batchId 批次 id / batch 批次号）
   */
  onLoad(options)
  {
    const q = options || {}
    const id = Number(q.batchId)
    this.batchId = (!isNaN(id) && id > 0) ? id : null
    this.batchNo = this.decodeText(q.batch)
    this.loadTrend()
  },

  methods:
  {
    /**
     * 路由文本参数解码（navigateTo 的 query 可能被编码，容错处理）
     * @param {String} v - 原文
     * @returns {String} 解码后的文本
     */
    decodeText(v)
    {
      if (!v) return ''
      try
      {
        return decodeURIComponent(v)
      }
      catch (e)
      {
        return String(v)
      }
    },

    /**
     * 当前批次参数（三个取数接口共用）
     * @returns {Object} { batchId, batchNo }
     */
    batchParam()
    {
      return { batchId: this.batchId, batchNo: this.batchNo }
    },

    /**
     * 加载「当前批次」的上下文/摘要/图表明细，并组建明细表数据
     */
    async loadTrend()
    {
      try
      {
        const batch = this.batchParam()
        const [ctx, sum, detail] = await Promise.all([
          uni.$g.api.getBatchContext(batch),
          uni.$g.api.getTrendSummary(batch),
          uni.$g.api.getTrendDetail(batch)
        ])
        this.batchCtx = ctx
        this.summary = sum
        if (detail && detail.chartData)
        {
          this.chartData = detail.chartData
        }
        if (detail && detail.rows && detail.rows.length)
        {
          this.buildTable(detail.rows)
        }
        else
        {
          this.tableHeads = []
          this.tableRows = []
        }
      }
      catch (e)
      {
        console.error('加载生长趋势失败:', e)
      }
    },

    /**
     * 依据明细行组建表格表头与行数据
     * @param {Array} rows - 采集明细（date/shell/weight/yield/cur）
     */
    buildTable(rows)
    {
      this.tableHeads = rows.map(function (r)
      {
        return { date: r.date, cur: !!r.cur }
      })

      this.tableRows = [
        {
          label: '壳长 (cm)',
          good: false,
          cells: rows.map(function (r)
          {
            return { v: String(r.shell), cur: !!r.cur }
          })
        },
        {
          label: '体重 (g)',
          good: false,
          cells: rows.map(function (r)
          {
            return { v: String(r.weight), cur: !!r.cur }
          })
        },
        {
          label: '出肉率',
          good: true,
          cells: rows.map(function (r)
          {
            return { v: r.yield, cur: !!r.cur }
          })
        }
      ]
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 查看批次档案时间线（原型链接「养殖档案时间线.html」，暂以提示代替跳转）
     */
    goTimeline()
    {
      uni.showToast({ title: '批次档案时间线页面待开放', icon: 'none' })
    }
  }
}
</script>
