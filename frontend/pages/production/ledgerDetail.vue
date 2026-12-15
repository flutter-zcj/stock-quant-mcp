<style lang="scss" scoped>
.ledger-detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.ld-mono { font-family: monospace; letter-spacing: 1rpx; }
.ld-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.ld-head-card { overflow: hidden; padding: 24rpx 28rpx 20rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 4rpx 16rpx rgba(31, 45, 61, 0.06); border-radius: 24rpx; }
.ld-hd-row { display: flex; align-items: center; padding: 12rpx 0; font-size: 28rpx; }
.ld-hd-row + .ld-hd-row { border-top: 1rpx dashed #e5eaf2; }
.ld-hd-row .k { flex-shrink: 0; width: 192rpx; color: #9094a0; }
.ld-hd-row .v { flex: 1; min-width: 0; font-weight: 500; color: #2a2e37; text-align: right; word-break: break-all; }
.ld-process-list { display: flex; flex-direction: column; gap: 24rpx; }
.ld-tl-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 4rpx 16rpx rgba(31, 45, 61, 0.06); border-radius: 24rpx; }
.ld-tl-head { display: flex; align-items: center; gap: 20rpx; padding: 28rpx 28rpx 24rpx; }
.ld-tl-arw { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 48rpx; height: 48rpx; background: #f2f5fa; color: #9094a0; border-radius: 50%; transition: background 0.2s ease, color 0.2s ease; }
.ld-tl-arw::before { width: 10rpx; height: 10rpx; border-right: 4rpx solid currentColor; border-bottom: 4rpx solid currentColor; margin-top: -4rpx; content: ''; transform: rotate(45deg); transition: transform 0.25s ease; }
.ld-tl-card.open .ld-tl-arw { background: #1890ff; color: #ffffff; }
.ld-tl-card.open .ld-tl-arw::before { margin-top: 4rpx; transform: rotate(225deg); }
.ld-tl-main { flex: 1; min-width: 0; }
.ld-tl-tit { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; font-size: 32rpx; font-weight: 500; color: #2a2e37; }
.ld-tl-tit .ds-tag { flex-shrink: 0; margin-left: auto; }
.ld-tl-time { margin-top: 8rpx; font-size: 28rpx; color: #6b7080; }
.ld-tl-body { display: none; padding: 24rpx 28rpx 28rpx; border-top: 1rpx dashed #e5eaf2; }
.ld-tl-card.open .ld-tl-body { display: block; }
.ld-kv-grid { display: grid; gap: 12rpx 64rpx; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.ld-kv-grid > view { display: flex; align-items: baseline; min-width: 0; }
.ld-kv-grid .nc-k { flex-shrink: 0; font-size: 28rpx; color: #9094a0; }
.ld-kv-grid .nc-v { flex: 1; min-width: 0; font-size: 28rpx; font-weight: 500; line-height: 1.5; color: #2a2e37; word-break: break-all; }
.ld-kv-grid > .gx-wide { grid-column: 1 / -1; }
.ld-info-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 4rpx 16rpx rgba(31, 45, 61, 0.06); border-radius: 24rpx; }
.ld-info-head { display: flex; align-items: center; gap: 16rpx; padding: 28rpx 28rpx 22rpx; border-bottom: 1rpx solid #f0f4f9; }
.ld-info-bar { flex-shrink: 0; width: 8rpx; height: 32rpx; background: #1890ff; border-radius: 4rpx; }
.ld-info-tit { font-size: 32rpx; font-weight: 600; color: #2a2e37; }
.ld-info-body { padding: 4rpx 28rpx 28rpx; }
.ld-sub + .ld-sub { padding-top: 20rpx; border-top: 1rpx dashed #e5eaf2; margin-top: 8rpx; }
.ld-sub-tit { display: flex; align-items: center; gap: 10rpx; padding: 20rpx 0 12rpx; font-size: 28rpx; font-weight: 500; color: #1f6fd0; }
.ld-sub-tit::before { flex-shrink: 0; width: 12rpx; height: 12rpx; background: #1890ff; content: ''; border-radius: 3rpx; }
.ld-sub-blk + .ld-sub-blk { padding-top: 16rpx; border-top: 1rpx dashed #eef2f7; margin-top: 16rpx; }
.ld-blk-tit { display: flex; align-items: center; gap: 12rpx; margin-bottom: 12rpx; font-size: 28rpx; font-weight: 600; color: #2a2e37; }
.ld-blk-tit > text:first-child { min-width: 0; word-break: break-all; }
.ld-blk-tit .ds-tag { flex-shrink: 0; margin-left: auto; }
.ld-blk-empty, .ld-sub-empty { padding: 8rpx 0 12rpx; font-size: 26rpx; color: #9094a0; }
</style>

<template>
  <view class="ledger-detail-page">
    <!-- 顶部蓝渐变导航栏 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">生产台账详情</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="ld-content">
      <template v-if="detail">
        <!-- 顶部信息卡：批次 + 基础信息 -->
        <view class="ld-head-card">
          <view class="ld-hd-row"><text class="k">加工批次号</text><text class="v ld-mono">{{ detail.no }}</text></view>
          <view class="ld-hd-row"><text class="k">原料批次号</text><text class="v ld-mono">{{ detail.rawNo }}</text></view>
          <view class="ld-hd-row"><text class="k">产品名称</text><text class="v">{{ detail.product }}</text></view>
          <view class="ld-hd-row"><text class="k">批次</text><text class="v ld-mono">{{ detail.batchNo }}</text></view>
          <view class="ld-hd-row"><text class="k">规格</text><text class="v">{{ detail.spec }}</text></view>
          <view class="ld-hd-row"><text class="k">关联养殖场</text><text class="v">{{ detail.farm }}</text></view>
          <view class="ld-hd-row"><text class="k">生产日期</text><text class="v">{{ detail.produceDate }}</text></view>
          <view class="ld-hd-row">
            <text class="k">质检状态</text>
            <text class="v"><text class="ds-tag" :class="detail.qualityTag">{{ detail.quality }}</text></text>
          </view>
        </view>

        <!-- 养殖场与原料信息卡（位于加工信息卡与加工环节卡之间） -->
        <view class="ld-info-card">
          <view class="ld-info-head">
            <view class="ld-info-bar"></view>
            <text class="ld-info-tit">养殖场与原料信息</text>
          </view>
          <view class="ld-info-body">
            <!-- 养殖场信息（可多个养殖场） -->
            <view class="ld-sub">
              <view class="ld-sub-tit"><text>养殖场信息</text></view>
              <view
                class="ld-sub-blk"
                :key="f.name"
                v-for="f in detail.farms"
              >
                <view class="ld-blk-tit"><text>{{ f.name }}</text></view>
                <view class="ld-kv-grid" v-if="f.items.length">
                  <view
                    :class="{ 'gx-wide': it.wide }"
                    :key="it.k"
                    v-for="it in f.items"
                  >
                    <text class="nc-k">{{ it.k }}：</text>
                    <text class="nc-v">{{ it.v }}</text>
                  </view>
                </view>
                <view class="ld-blk-empty" v-else><text>该养殖场暂无档案信息</text></view>
              </view>
              <view class="ld-sub-empty" v-if="!detail.farms.length"><text>暂无养殖场信息</text></view>
            </view>

            <!-- 原料信息（一个原料批次一个子块） -->
            <view class="ld-sub">
              <view class="ld-sub-tit"><text>原料信息</text></view>
              <view
                class="ld-sub-blk"
                :key="m.no"
                v-for="m in detail.materials"
              >
                <view class="ld-blk-tit">
                  <text class="ld-mono">{{ m.no }}</text>
                  <text
                    class="ds-tag"
                    :class="m.complianceTag"
                    v-if="m.compliance"
                  >{{ m.compliance }}</text>
                </view>
                <view class="ld-kv-grid">
                  <view
                    :class="{ 'gx-wide': it.wide }"
                    :key="it.k"
                    v-for="it in m.items"
                  >
                    <text class="nc-k">{{ it.k }}：</text>
                    <text class="nc-v">{{ it.v }}</text>
                  </view>
                </view>
              </view>
              <view class="ld-sub-empty" v-if="!detail.materials.length"><text>暂无原料信息</text></view>
            </view>
          </view>
        </view>

        <!-- 六张工序卡片（折叠展开样式） -->
        <view class="ld-process-list">
          <view
            class="ld-tl-card"
            :class="{ open: p.open }"
            :key="p.name"
            v-for="p in detail.processes"
          >
            <view class="ld-tl-head" @tap="toggleProcess(p)">
              <view class="ld-tl-arw"></view>
              <view class="ld-tl-main">
                <view class="ld-tl-tit">
                  <text>{{ p.name }}</text>
                  <text class="ds-tag" :class="p.tag">{{ p.state }}</text>
                </view>
                <view class="ld-tl-time"><text>{{ p.time }}</text></view>
              </view>
            </view>
            <view class="ld-tl-body">
              <view class="ld-kv-grid">
                <view :key="it.k" v-for="it in p.items">
                  <text class="nc-k">{{ it.k }}：</text>
                  <text class="nc-v">{{ it.v }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </template>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🗂</text></view>
        <text class="e-txt">暂无台账详情</text>
        <text class="e-sub">该生产台账不存在或已被删除</text>
      </view>
    </view>

    <!-- 底部操作栏：编辑 -->
    <view class="ds-btn-bar" v-if="detail">
      <view class="ds-btn primary" @tap="goEdit"><text>✎ 编辑</text></view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：LedgerDetail
 * 功能说明：大蚝产业基础信息平台移动端「生产台账详情」页，100%还原原型 生产台账详情.html。
 *           顶部蓝渐变导航（右侧编辑）+ 批次概要信息卡（加工批次号/原料批次号/产品名称/
 *           批次/规格/关联养殖场/生产日期/质检状态标签）
 *           + 养殖场与原料信息卡（养殖场档案按名称反查 aqu_farm；原料按台账的原料批次号
 *           逐条取 proc_raw_material_ledger，字段中文名/顺序/日期/字典均来自库配置）
 *           + 六张工序折叠卡片（清洗/开壳/消毒/净化/速冻/包装，含状态标签与展开隐藏，
 *           首张默认展开），底部固定「✎编辑」操作栏。由生产台账列表点击卡片携带 id 进入，
 *           onLoad 读取展示；编辑跳转生产台账编辑页。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} detail - 生产台账详情数据（no/rawNo/product/batchNo/spec/farm/produceDate/
 *                         quality/qualityTag/farms/materials/processes）
 *
 * 事件说明：
 * @event onLoad - 页面加载，读取路由参数 id 并加载详情
 * @event loadDetail - 根据批次号调用接口加载并赋值详情数据
 * @event goBack - 返回上一页
 * @event goEdit - 跳转生产台账编辑页（带 id）
 * @event toggleProcess - 点击工序头部折叠/展开对应工序卡片
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与样式
 * 2026/10/13     毛健康      接口改接真实实体，工序卡片改为按 batch_id 动态生成
 * 2026/10/13     毛健康      在加工信息卡与加工环节卡之间新增「养殖场与原料信息」卡片
 *                         （养殖场档案 + 原料信息，支持多批次/多养殖场，空态给提示）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/LedgerDetail.js'

export default
{
  name: 'LedgerDetail',

  data()
  {
    return {
      detail: null
    }
  },

  /**
   * 页面加载：读取路由参数 id 并加载详情
   * @param {Object} options - 路由参数（含 id）
   */
  onLoad(options)
  {
    this.loadDetail(options.id)
  },

  methods:
  {
    /**
     * 根据批次号调用接口加载并赋值详情数据
     * @param {String} no - 加工批次号/编号
     */
    async loadDetail(no)
    {
      if (!no)
      {
        return
      }
      this.detail = await uni.$g.api.getLedgerDetailById(no)
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 跳转生产台账编辑页（带 id）
     */
    goEdit()
    {
      if (!this.detail)
      {
        return
      }
      uni.navigateTo({ url: '/pages/production/ledgerEdit?id=' + encodeURIComponent(this.detail.id) })
    },

    /**
     * 点击工序头部折叠/展开对应工序卡片
     * @param {Object} p - 工序卡片对象
     */
    toggleProcess(p)
    {
      p.open = !p.open
    }
  }
}
</script>
