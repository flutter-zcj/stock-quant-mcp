<style lang="scss" scoped>
.seed-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.seed-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 16rpx 32rpx 160rpx; }
.ds-search { display: flex; flex-shrink: 0; align-items: center; gap: 20rpx; padding: 20rpx 28rpx; border: 1rpx solid #e4e9f0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-search .s-ico { flex-shrink: 0; font-size: 30rpx; color: #8c8c8c; }
.ds-search .s-input { flex: 1; min-width: 0; font-size: 28rpx; }
.seed-page-list { display: flex; flex-direction: column; gap: 24rpx; }
.sd-li-card { overflow: hidden; border-radius: 18rpx; }
.load-all { padding: 16rpx; font-size: 24rpx; color: #8c8c8c; text-align: center; }
</style>

<template>
  <view class="seed-page">
    <!-- 顶部导航（蓝渐变 · 含返回） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">种苗投放</view>
      <!-- 右侧留空占位，保持标题居中（不再提供「导出」入口） -->
      <view class="ds-nav-right"></view>
    </view>

    <view class="seed-content">
      <!-- 搜索 -->
      <view class="ds-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          :value="keyword"
          placeholder="搜索批次号 / 品种 / 养殖设施"
          placeholder-class="s-ph"
          @input="onSearchInput"
        >
      </view>

      <!-- 列表 -->
      <view class="cards-wrap" v-if="curList.length">
        <view class="seed-page-list">
          <cx2-ismcard
            class="sd-li-card"
            :key="item.batch"
            v-for="item in curList"
            :attValue="item"
            :fldList="seedFldList"
            :comTools="seedTools"
            :title="item.batch"
            :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
            :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
            :elevation="4"
            @action-click="handleCardAction($event, item)"
          >
            <template #rightTop>
              <text class="ds-tag" :class="stageTagClass(item.stage)">{{ item.stage }}</text>
            </template>
          </cx2-ismcard>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico">
          <text>🐚</text>
        </view>
        <text class="e-txt">暂无投放记录</text>
        <text class="e-sub">点击下方按钮新增</text>
      </view>

      <!-- 底部加载提示 -->
      <view class="load-all">{{ loadTitle }}</view>
    </view>

    <!-- 底部新增入口 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="goCreate">＋ 新建投放</view>
    </view>
  </view>
</template>

<script>
import '../../http/SeedList.js'
// 引入 SeedEdit.js 以注册 releaseSeedFacility：删除投放记录时联动释放其占用的养殖设施
import '../../http/SeedEdit.js'

/**
 * 组件名称：SeedList
 * 功能说明：「种苗投放」列表页，还原原型 种苗投放.html（E-02）。
 *   - 顶部蓝渐变导航「种苗投放」（右侧留空占位以保持标题居中）
 *   - 关键字搜索（批次号 / 品种 / 养殖设施）
 *   - 投放批次卡片（cx2-ismcard）：批次号/阶段标签/品种日期/数量串数密度/苗源检疫/关联设施
 *   - 卡片操作：详情 / 编辑 / 删除（演示）
 *   - 底部「＋ 新建投放」→ 跳转编译页；操作「详情」→ 跳转详情页
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} keyword - 搜索关键字（批次号 / 品种 / 养殖设施）
 * @prop {Array} allList - 一次全量查询的投放批次记录（进页面只查一次）
 * @prop {Array} list - 同 allList，用于展示总数
 * @prop {Array} curList - 按关键字本地过滤后展示的投放批次记录列表
 *
 * 事件说明：
 * @event goBack - 返回上一页
 * @event loadData - 加载全部投放批次记录（只查一次）
 * @event onSearchInput - 搜索框输入（本地过滤，不查库）
 * @event applyFilter - 依据关键字本地过滤投放记录
 * @event onSeedRefresh - 收到编辑页保存通知后重查一次列表
 * @event stageTagClass - 返回养殖阶段标签样式类
 * @event handleCardAction - 分发卡片工具按钮（详情/编辑/删除）
 * @event goDetail - 点击卡片跳转详情页
 * @event goEdit - 点击编辑跳转编辑页
 * @event goCreate - 新增投放跳转编辑页
 * @event handleDelete - 删除单条投放记录（二次确认）
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「种苗投放」列表页
 * 2026/10/13     毛健康      去掉顶部导航右侧「导出」按钮（保留空占位以维持标题居中）
 * 2026/10/13     毛健康      搜索占位与「关联浮排/浮筏」文案改为「养殖设施」；
 *                         跳转编辑页的 URL 参数名改为 aqu_culture_batch 真实列名
 * 2026/10/14     毛健康      跳转编辑页的 current_stage 改传阶段**编码**（item.stageCode）而不是中文文本，
 *                         修复编辑页「当前阶段」下拉回显空白的问题
 * 2026/10/14     毛健康      去掉重复全量查询：进页面只查一次（loadData），
 *                         搜索改为本地过滤并去掉 200ms 防抖（原来进页面查两遍、每敲一键又查一遍）
 * 2026/10/14     毛健康      补监听 refresh-seed-list：编辑页保存后返回本页重新加载列表
 *                         （此前编辑页 emit 了该事件但无人监听，返回后列表仍是旧数据）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'SeedList',

  data()
  {
    return {
      keyword: '',
      // allList 保存一次全量查询的结果，list 保存按关键字过滤后的结果（过滤一律在内存里做）
      allList: [],
      list: [],
      curList: [],

      /**
       * 卡片字段配置（colname 与投放记录 item 属性一致）
       */
      seedFldList: [
        { colname: 'variety', namec: '品种' },
        { colname: 'date', namec: '日期' },
        { colname: 'qty', namec: '数量', unit: '万尾' },
        { colname: 'strings', namec: '总串' },
        { colname: 'density', namec: '密度', unit: '条/㎡' },
        { colname: 'source', namec: '苗源' },
        { colname: 'quarantine', namec: '检疫' },
        { colname: 'rafts', namec: '关联' }
      ],

      /**
       * 卡片底部工具按钮配置
       */
      seedTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff' },
        { title: '编辑', color: '#1890ff', textColor: '#1890ff' },
        { title: '删除', color: '#ff4d4f', textColor: '#ff4d4f' }
      ]
    }
  },

  computed:
  {
    /**
     * 底部加载提示文案
     * @returns {String} 加载状态文案
     */
    loadTitle()
    {
      const kw = this.keyword.trim()
      return kw ? `匹配 ${this.curList.length} 条` : `已加载全部 · 共 ${this.list.length} 条`
    }
  },

  onLoad()
  {
    this.loadData()
    // 投放编辑/新增页保存成功后会 emit refresh-seed-list，
    // 此处监听以便返回本页时列表是最新的（此前该事件无人监听，返回后列表仍是旧数据）
    uni.$on('refresh-seed-list', this.onSeedRefresh)
  },

  /**
   * 页面卸载：移除刷新监听，避免重复绑定
   */
  onUnload()
  {
    uni.$off('refresh-seed-list', this.onSeedRefresh)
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
     * 加载全部投放批次记录（进页面只查一次），随后按当前关键字本地过滤
     * @returns {Promise<void>}
     */
    async loadData()
    {
      try
      {
        this.allList = await uni.$g.api.getSeedList()
        this.list = this.allList
        this.applyFilter()
      }
      catch (e)
      {
        console.error('加载种苗投放记录失败:', e)
      }
    },

    /**
     * 搜索框输入（本地过滤，无需防抖：不查库）
     * @param {Object} e - 输入事件对象
     */
    onSearchInput(e)
    {
      this.keyword = e.detail.value
      this.applyFilter()
    },

    /**
     * 收到投放编辑页的保存通知后重新加载列表
     * 数据已变化 → 需重查一次（一行只查一次，不违反「本地筛选」口径）
     * @returns {Promise<void>}
     */
    onSeedRefresh()
    {
      this.loadData()
    },

    /**
     * 依据关键字过滤投放记录（本地过滤 allList，不查库）
     * @returns {void}
     */
    applyFilter()
    {
      this.curList = uni.$g.api.filterSeed(this.allList, this.keyword)
    },

    /**
     * 养殖阶段标签样式（对应 ds-tag 色系）
     * @param {String} stage - 养殖阶段
     * @returns {String} 标签样式类名
     */
    stageTagClass(stage)
    {
      return uni.$g.api.getStockStageTag(stage)
    },

    /**
     * 处理卡片工具按钮点击（详情 / 编辑 / 删除）
     * @param {Object} action - 被点击的按钮配置对象（title 区分行为）
     * @param {Object} item - 当前投放记录
     */
    handleCardAction(action, item)
    {
      if (action.title === '详情')
      {
        this.goDetail(item)
      }
      else if (action.title === '编辑')
      {
        this.goEdit(item)
      }
      else if (action.title === '删除')
      {
        this.handleDelete(item)
      }
    },

    /**
     * 点击卡片：跳转详情页
     * @param {Object} r - 投放记录
     */
    goDetail(r)
    {
      const query = `?id=${encodeURIComponent(r.batch)}`
        + `&back=${encodeURIComponent('/pages/culture/seedList')}`
      uni.navigateTo(
      {
        url: '/pages/culture/seedDetail' + query
      })
    },

    /**
     * 点击编辑：跳转编辑页并预填数据
     * @param {Object} r - 投放记录
     */
    goEdit(r)
    {
      // 跳转参数名即 aqu_culture_batch 的真实列名（列表行的短名在此映射一次）
      // current_stage 必须传**编码**（stageCode）而不是中文文本，否则编辑页下拉取不到选项、回显空白
      const query =
        `?id=${encodeURIComponent(r.batch)}`
        + `&variety=${encodeURIComponent(r.variety)}`
        + `&current_stage=${encodeURIComponent(r.stageCode)}`
        + `&seedling_time=${encodeURIComponent(r.date)}`
        + `&seedling_qty=${encodeURIComponent(r.qty)}`
        + `&total_strings=${encodeURIComponent(r.strings)}`
        + `&seedling_source=${encodeURIComponent(r.source)}`
        + `&quarantine_no=${encodeURIComponent(r.quarantine)}`
        + `&facility_name=${encodeURIComponent(r.rafts)}`
        + `&back=${encodeURIComponent('/pages/culture/seedList')}`
      uni.navigateTo(
      {
        url: '/pages/culture/seedEdit' + query
      })
    },

    /**
     * 新增投放：跳转编辑页
     */
    goCreate()
    {
      uni.navigateTo(
      {
        url: '/pages/culture/seedEdit'
      })
    },

    /**
     * 删除单条投放记录（二次确认）
     * @param {Object} r - 投放记录
     * @returns {Promise<void>}
     */
    handleDelete(r)
    {
      uni.showModal(
      {
        title: '提示',
        content: `确定删除投放批次 ${r.batch}？`,
        confirmColor: '#f5222d',
        success: async (res) =>
        {
          if (!res.confirm) return
          try
          {
            await uni.$g.api.removeSeed(r.batch)
            uni.showToast(
            {
              title: '已删除',
              icon: 'none'
            })
            await this.loadData()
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
