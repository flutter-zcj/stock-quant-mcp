<style lang="scss" scoped>
.bs-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.bs-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.bs-link-line { display: flex; align-items: center; padding: 20rpx 24rpx; border: 1rpx solid #d4e3f7; background: linear-gradient(90deg, #eff5ff, #f5f9ff); font-size: 28rpx; font-weight: 600; color: #2a2e37; border-radius: 14rpx; }
.bs-link-line .ll-ico { margin-right: 10rpx; font-size: 30rpx; }
.bs-link-line .cur-link { font-weight: 700; color: #1558a8; }
.bs-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.bs-row { display: flex; align-items: center; gap: 16rpx; padding: 24rpx 28rpx; border-bottom: 1rpx solid #f0f3f8; }
.bs-row:last-child { border-bottom: none; }
.bs-row:active { background: #fafbfc; }
.bs-row .br-main { flex: 1; min-width: 0; }
.bs-row .br-n { font-size: 28rpx; font-weight: 600; color: #262626; word-break: break-all; }
.bs-row .br-d { margin-top: 6rpx; font-size: 23rpx; color: #8c8c8c; word-break: break-all; }
.bs-row .br-arrow { flex-shrink: 0; font-size: 32rpx; line-height: 1; color: #c0c4cc; }
.bs-row .br-step { margin-top: 6rpx; font-size: 22rpx; color: #9a6414; word-break: break-all; }
.bs-card .empty { padding: 60rpx; font-size: 26rpx; color: #8c8c8c; text-align: center; }
.bs-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 16rpx 24rpx; border: 1rpx solid #dceafb; background: #f2f8ff; font-size: 24rpx; line-height: 1.5; color: #1558a8; border-radius: 12rpx; }
.bs-tip .tip-ico { flex-shrink: 0; font-size: 24rpx; }
</style>

<template>
  <view class="bs-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">选择加工批次</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="bs-content">
      <!-- 当前环节标识 -->
      <view class="bs-link-line">
        <text class="ll-ico">⚙</text>
        <text>当前环节 · <text class="cur-link">{{ linkName }}</text></text>
      </view>

      <!-- 过滤口径提示：只显示已流转到本环节、且本环节尚未完成的批次 -->
      <view class="bs-tip">
        <text class="tip-ico">ⓘ</text>
        <text>{{ filterTip }}</text>
      </view>

      <!-- 搜索：批次号 / 产品 / 原料批次 -->
      <view class="ds-search">
        <text style="flex-shrink: 0;">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索批次号 / 产品 / 原料批次"
          confirm-type="search"
          @confirm="handleSearch"
          @input="handleSearch"
        />
        <text class="s-btn" @tap="handleSearch">查询</text>
      </view>

      <!-- 批次列表 -->
      <view class="bs-card" v-if="list.length">
        <view
          class="bs-row"
          :key="b.no"
          v-for="b in list"
          @tap="pickBatch(b)"
        >
          <view class="br-main">
            <view class="br-n">{{ b.no }}</view>
            <view class="br-d" v-if="b.sub">{{ b.sub }}</view>
            <!-- 本环节录入情况：已录入 → 进入可编辑；未录入 → 新增 -->
            <view class="br-step" v-if="b.stepStatus">本环节：{{ b.stepStatus }}（{{ b.stepStatus === '已完成' ? '可查看/修改' : '待填写' }}）</view>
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
        <text class="e-txt">暂无「{{ linkName }}」环节的加工批次</text>
        <text class="e-sub">{{ emptyTip }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：BatchSelect
 * 功能说明：加工批次选择页。加工数据各流程环节（清洗/开壳/消毒/速冻/杀菌/净化）录入前，
 *           先在本页选择所属加工批次，选中后携带 batch 参数进入对应的录入页，
 *           避免每次在表单里手工输入批次号。
 *
 * 路由参数：
 * @param {String} link   - 当前加工环节名称（如 清洗/开壳/消毒/速冻/杀菌/净化），用于页面提示与回传
 * @param {String} target - 目标录入页标识，白名单：processLinkAdd（加工环节录入）| purifyEdit（净化记录录入）
 *
 * 数据来源（按 target 取对应录入页自身的批次源，保证回填值能匹配目标页下拉选项）：
 * - target=processLinkAdd → uni.$g.api.getProcessTaskList(link)  加工批次（PR-* 格式）
 * - target=purifyEdit     → uni.$g.api.getPurifyBatches(link) 净化关联批次
 * 两者都按当前环节过滤，只保留「本环节」的批次：
 *   本环节记录表（proc_step_*）内已列入该批次 + 前置环节已完成流转（首环节「清洗」无前置）。
 * 口径见 utils/ProcessStep.js，与门户端一致。
 *
 * 参数说明：
 * @prop {String} linkName - 当前加工环节名称
 * @prop {String} target   - 目标录入页标识
 * @prop {String} keyword  - 搜索关键字
 * @prop {Array}  allRows  - 全量批次列表（只请求一次）
 * @prop {Array}  list     - 按关键字过滤后的批次列表（{no, sub, status, tag}）
 *
 * 事件说明：
 * @event onLoad      - 页面加载，解析路由参数并拉取批次列表
 * @event loadList    - 按 target + 当前环节拉取对应批次源（含本环节清单过滤）
 * @event applyFilter - 按关键字本地过滤批次列表
 * @event handleSearch- 触发关键字查询
 * @event pickBatch   - 选中批次后携带 batch/link 跳转目标录入页
 * @event onProcLinkRefresh - 收到录入页保存通知后重查批次列表（本环节完成状态随之刷新）
 * @event handleBack  - 返回上一页
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/10/12     毛健康      初始创建：加工环节录入前置的批次选择页
 * 2026/10/12     毛健康      批次源接口改名为 getProcessTaskList / getProcessTaskStatusTag（避免与司机任务同名方法互相覆盖）
 * 2026/10/13     毛健康      批次列表按当前环节过滤：只显示上一环节已完成、已流转到当前环节的批次
 * 2026/10/13     毛健康      过滤口径补「本环节尚未完成」——首环节「清洗」同样过滤，
 *                         已完成清洗（已进入后续环节）的批次不再出现在清洗列表；提示/空态文案同步区分
 * 2026/10/13     毛健康      过滤口径改为「本环节记录表内已列入 + 前置已完成」（清单以本环节记录表为准），
 *                         提示/空态文案同步改为按「本环节」表述
 * 2026/10/14     毛健康      跳录入页由 redirectTo 改为 navigateTo：原来本页被替换掉，
 *                         录入页返回会直接退回入口页（工作台/首页），现在正确返回本页可继续换批次
 * 2026/10/14     毛健康      补监听 refresh-proc-link-list：录入页保存后返回本页，批次列表与
 *                         「本环节完成状态」重新拉取（此前录入页 emit 了该事件但无人监听，
 *                         返回后状态一直停留在「待填写」）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册（加工批次 + 净化关联批次）
import '../../http/ProcessTask.js'
import '../../http/PurifyEdit.js'
// 环节顺序与上一环节映射（过滤口径、提示文案共用，与门户端一致）
import { getPrevStepNames } from '../../utils/ProcessStep.js'

/** 目标录入页白名单：标识 → 页面路径 */
const TARGET_PAGES = {
  processLinkAdd: '/pages/processing/processLinkAdd',
  purifyEdit: '/pages/processing/purifyEdit'
}

export default
{
  name: 'BatchSelect',

  data()
  {
    return {
      linkName: '清洗',
      target: 'processLinkAdd',
      keyword: '',
      allRows: [],
      list: []
    }
  },

  computed:
  {
    /**
     * 上一环节名（用于提示文案），首环节为空串
     * @returns {String} 如「消毒」，包装为「杀菌 / 速冻」
     */
    prevStepTip()
    {
      return getPrevStepNames(this.linkName).join(' / ')
    },

    /**
     * 过滤口径提示文案
     * 口径见 utils/ProcessStep.js：本环节记录表内已列入该批次 + 前置环节已完成
     * @returns {String} 提示文字（首环节「清洗」无前置）
     */
    filterTip()
    {
      if (this.prevStepTip)
      {
        return '清单来自本环节记录：仅显示「' + this.prevStepTip + '」已完成、已流转到本环节的批次'
      }
      return '清单来自本环节记录：清洗为起始环节，已列入清洗的批次都会显示'
    },

    /**
     * 空态说明文案（区分「本就没有批次」与「被环节过滤掉」两种情况）
     * @returns {String} 空列表时的提示
     */
    emptyTip()
    {
      // 1) 有关键字但没命中
      if (this.keyword && this.allRows.length)
      {
        return '没有匹配「' + this.keyword + '」的批次，换个关键字试试'
      }
      // 2) 系统里还没有加工批次
      if (!this.allRows.length)
      {
        return this.prevStepTip
          ? '暂无已流转到本环节的批次，请先完成「' + this.prevStepTip + '」环节'
          : '还没有纳入本环节的批次，请先在「原料来源」登记原料'
      }
      // 3) 有批次，但都不满足本环节的清单条件
      return this.prevStepTip
        ? '暂无「' + this.prevStepTip + '」已完成、已流转到本环节的批次'
        : '暂无纳入本环节的批次'
    }
  },

  /**
   * 页面加载：解析路由参数并拉取批次列表
   * @param {Object} options - 路由传参对象（link 环节名 / target 目标页标识）
   */
  onLoad(options)
  {
    if (options && options.link)
    {
      this.linkName = decodeURIComponent(options.link)
    }
    if (options && options.target && TARGET_PAGES[decodeURIComponent(options.target)])
    {
      this.target = decodeURIComponent(options.target)
    }
    this.loadList()
    // 录入页（processLinkAdd）保存成功后会 emit refresh-proc-link-list，
    // 此处监听以便返回本页时「本环节完成状态」是最新的（未监听时一直停留在「待填写」）
    uni.$on('refresh-proc-link-list', this.onProcLinkRefresh)
  },

  /**
   * 页面卸载：移除刷新监听，避免重复绑定
   */
  onUnload()
  {
    uni.$off('refresh-proc-link-list', this.onProcLinkRefresh)
  },

  methods:
  {
    /**
     * 按 target 拉取对应批次源（只请求一次，关键字过滤走本地）
     * 批次源按当前环节过滤：只保留「本环节」的批次
     * （本环节记录表内已列入 + 前置环节已完成；首环节「清洗」无前置。
     *   口径见 utils/ProcessStep.js）
     */
    async loadList()
    {
      let rows = []

      if (this.target === 'purifyEdit')
      {
        // 净化：取净化录入页自身的关联批次下拉选项（{value,text}），按本环节清单过滤
        const options = await uni.$g.api.getPurifyBatches(this.linkName)
        rows = (options || []).map(function (o)
        {
          const parts = String(o.text || '').split('·')
          return {
            no: o.value,
            sub: parts.length > 1 ? parts[1].trim() : '',
            status: '',
            tag: '',
            stepStatus: ''
          }
        })
      }
      else
      {
        // 加工环节：取加工批次（proc_processing_record 301/2），按本环节清单过滤
        const tasks = await uni.$g.api.getProcessTaskList(this.linkName)
        rows = (tasks || []).map(function (r)
        {
          const sub = [
            r.product,
            r.ylbatch ? ('原料批次 ' + r.ylbatch) : '',
            r.farm,
            r.latestStep ? ('已完成 ' + r.latestStep) : ''
          ]
            .filter(Boolean)
            .join(' · ')
          return {
            no: r.no,
            sub: sub,
            status: r.status || '',
            tag: uni.$g.api.getProcessTaskStatusTag ? uni.$g.api.getProcessTaskStatusTag(r.status) : '',
            stepStatus: r.stepStatus || ''
          }
        })
      }

      this.allRows = rows
      this.applyFilter()
    },

    /**
     * 按关键字本地过滤（匹配批次号 / 副标题）
     */
    applyFilter()
    {
      const kw = (this.keyword || '').trim().toLowerCase()
      this.list = kw
        ? this.allRows.filter(function (b)
        {
          return String(b.no).toLowerCase().indexOf(kw) > -1 ||
            String(b.sub).toLowerCase().indexOf(kw) > -1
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
     * 收到录入页（processLinkAdd）的保存通知后重新拉取批次列表
     * 数据已变化 → 需重查一次（本环节完成状态、批次清单都可能变）
     */
    onProcLinkRefresh()
    {
      this.loadList()
    },

    /**
     * 选中批次：携带 batch（及 link）跳转目标录入页
     * 用 navigateTo 压栈（不要用 redirectTo）：录入页返回时要能回到本页继续换批次，
     * redirectTo 会把本页从栈里替换掉，录入页返回就退到了更早的入口页（工作台/首页）。
     * @param {Object} b - 选中的批次项（含 no）
     */
    pickBatch(b)
    {
      const base = TARGET_PAGES[this.target] || TARGET_PAGES.processLinkAdd
      let url = base + '?batch=' + encodeURIComponent(b.no)
      if (this.linkName)
      {
        url += '&link=' + encodeURIComponent(this.linkName)
      }
      uni.navigateTo({
        url: url,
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
