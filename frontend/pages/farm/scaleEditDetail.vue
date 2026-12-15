<style lang="scss" scoped>
.scale-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 160rpx; }
.form-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.form-card .form-inner { padding: 8rpx 24rpx; }
.detail-card { padding: 6rpx 32rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.detail-card .f-unit { font-size: 24rpx; color: #8c8c8c; }
.grp-title { display: flex; align-items: center; gap: 16rpx; width: 100%; padding: 20rpx 24rpx; margin: 0; background: #fff; font-size: 30rpx; font-weight: 600; line-height: 1; color: #333; }
.grp-title::before { flex-shrink: 0; width: 8rpx; height: 32rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
</style>

<template>
  <view class="scale-edit-page">
    <!-- 顶部蓝渐变导航栏 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">编辑规模详情</view>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="content-wrapper">

      <!-- 查看模式：详情摘要 -->
      <view class="grp-title" v-if="isViewMode"><span class="cur-link">规模详情</span></view>
      <view class="detail-card" v-if="isViewMode">
        <view class="ds-kv">
          <text class="k">养殖场</text>
          <text class="v">{{ detail.farmName }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">养殖品种</text>
          <text class="v">{{ detail.breed }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">养殖密度</text>
          <text class="v">{{ detail.density }} <text class="f-unit">条/㎡</text></text>
        </view>
        <view class="ds-kv">
          <text class="k">浮排面积（㎡）</text>
          <text class="v">{{ formatNumber(detail.float_area) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">浮排数量</text>
          <text class="v">{{ formatNumber(detail.float_count) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">沉排面积（㎡）</text>
          <text class="v">{{ formatNumber(detail.sink_area) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">沉排数量</text>
          <text class="v">{{ formatNumber(detail.sink_count) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">延绳吊养面积（㎡）</text>
          <text class="v">{{ formatNumber(detail.rope_area) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">延绳吊养数量</text>
          <text class="v">{{ formatNumber(detail.rope_count) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">滩涂插柱面积（㎡）</text>
          <text class="v">{{ formatNumber(detail.mudflat_area) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">滩涂插柱数量</text>
          <text class="v">{{ formatNumber(detail.mudflat_count) }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">备注</text>
          <text class="v plain">{{ detail.remark || '—' }}</text>
        </view>
        <view class="ds-kv">
          <text class="k">最后更新</text>
          <text class="v mono">{{ detail.updateTime }}</text>
        </view>
      </view>

      <!-- 编辑模式：登记 / 更新规模 -->
      <template v-else>
        <view class="grp-title"><span class="cur-link">登记 / 更新规模</span></view>

        <!-- 属性表单（直接使用 cx2-form：mode/attMap/fldList/hintTextMap， -->
        <!-- 与工作正常的 scaleEdit/growthEdit 一致） -->
        <view class="form-card">
          <view class="form-inner">
            <cx2-form
              ref="mainForm"
              :mode="formMode"
              :fldList="fldList"
              :attMap="attMap"
              :hintTextMap="hintTextMap"
              @fld-change="handleFldChange"
            />
          </view>
        </view>
      </template>
    </view>

    <!-- 底部操作栏：取消 / 保存规模 -->
    <view class="ds-btn-bar" v-if="!isViewMode">
      <view
        class="ds-btn primary block"
        style="flex: 1; background: #EEF1F6; color: #595959; box-shadow: none;"
        @click="handleCancel"
      >
        <text>取消</text>
      </view>
      <view
        class="ds-btn primary block"
        style="flex: 2;"
        @click="handleSave"
      >
        <text>保存规模</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：ScaleEditDetail
 * 功能说明：养殖场规模编辑详情页，100%还原原型 养殖场规模编辑详情.html。
 *           默认展示「登记 / 更新规模」表单（底部取消/保存），URL 带 ?mode=view 时仅展示
 *           「规模详情」摘要。通过 ?id=xx 读取并回填记录，保存后返回。
 *           表单字段的**中文名/显示类型/必填一律取自数据库字段配置表 cx_fld 的 aqu_farm 配置**
 *           （经 utils/DbFields.js），页面只指定本页需要的列集合（规模字段在库中 disporder=0，
 *           不属于养殖场主表单）；其中浮排面积/数量库配置为只读，本页为规模登记页需可录入，故置为可编辑。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number} pageId - 规模记录ID（新增时为空）
 * @prop {Object} detail - 规模详情数据
 * @prop {Object} attMap - 表单数据对象（键为 aqu_farm 的库列名，字段集合由本页 keep 列表决定，配置来自 cx_fld）
 * @prop {Array} fldList - 自定义字段列表
 * @prop {Object} hintTextMap - 自定义提示文字映射
 * @prop {Boolean} isViewMode - 是否仅查看模式
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析参数并拉取详情回填
 * @event handleBack - 返回上一页
 * @event handleCancel - 取消并返回上一页
 * @event handleFldChange - 处理字段值变化
 * @event handleSave - 校验并提交规模数据
 * @event doSubmit - 调用更新接口并返回刷新
 * @event formatNumber - 千分位格式化数字
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与样式
 * 2026/10/13     毛健康      规模字段改用四种真实类型（浮排/沉排/延绳吊养/滩涂插柱）的面积与数量，
 *                         中文名与 cx_fld 一致；弃用遗留兼容列 raft_area/raft_count（cx_fld 中
 *                         disporder=0、editable=0，文案「浮筏面积（兼容）」）；
 *                         查看模式去掉虚构的「已分配/可用」行，改为展示四种类型与备注
 * 2026/10/14     毛健康      字段配置改为「数据库驱动」：删除页面写死的 9 字段表，改由
 *                         utils/DbFields.js 的 queryFormFields 按 keep 列表取 cx_fld 配置
 *                         （中文名/类型/顺序/必填来自库）；必填与提交转型用 validateRequired/toCols；
 *                         库中 float_area/float_count 配为只读，本页需可录入故置 editable=1
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/ScaleEditDetail.js'
// 表单字段「数据库驱动」工具：字段配置一律读 cx_fld（本页规模列库配均可空，无字段级必填拦截，
// 只保留「面积/数量成对填写、至少一种」两条业务规则）
import { queryFormFields, toFormValues, toCols } from '../../utils/DbFields.js'

/** 规模字段所属表（aqu_farm 养殖场实体） */
const SCALE_TAB = 'aqu_farm'
/**
 * 本页表单列集合（顺序即表单顺序）
 * 注：库中这些列 disporder=0（不属于养殖场主表单），故不能按 disporder 过滤，
 *     改由页面显式指定列集合、配置仍全部取自 cx_fld。
 */
const SCALE_KEEP = [
  'float_area', 'float_count',
  'sink_area', 'sink_count',
  'rope_area', 'rope_count',
  'mudflat_area', 'mudflat_count',
  'remark'
]
/** 库里配为只读、但本页为规模登记页需可录入的列 */
const FORCE_EDITABLE = ['float_area', 'float_count']

export default
{
  name: 'ScaleEditDetail',

  data()
  {
    return {
      pageId: 0,
      detail: {},
      // 表单数据对象（键为 aqu_farm 库列名，字段集合由 fldList 决定，在 loadData 中按库配置回填）
      attMap: {},
      isViewMode: false,
      // 表单字段配置：在 onLoad 的 buildFields() 中按 cx_fld 构建（避免在 data() 阶段引用 uni.cxapp）
      fldList: [],
      // 字段提示文字（placeholder）
      hintTextMap: {
        remark: '如 新增浮排20个（选填）'
      }
    }
  },

  computed:
  {
    /**
     * 表单模式（7-添加，5-修改）
     * @returns {Number} 表单模式
     */
    formMode()
    {
      return this.pageId ? 5 : 7
    }
  },

  /**
   * 页面加载：解析参数并拉取详情
   * @param {Object} options - 路由参数
   */
  async onLoad(options)
  {
    // 从底部 Tab 或直接进入时无 id，则默认为新增
    if (options && options.id)
    {
      this.pageId = parseInt(options.id)
    }
    // 是否仅查看模式
    if (options && options.mode === 'view')
    {
      this.isViewMode = true
    }
    await this.buildFields()
    this.loadData()
  },

  methods:
  {
    /**
     * 按 cx_fld 构建表单字段配置（在 onLoad 中调用，此时 uni.cxapp 已就绪）
     * 列集合由本页 SCALE_KEEP 指定（规模列在库中 disporder=0，不属于养殖场主表单）；
     * 中文名/显示类型/顺序/必填全部取自库配置，只把库中配为只读的浮排面积/数量置为可录入。
     */
    async buildFields()
    {
      this.fldList = await queryFormFields(SCALE_TAB, {
        keep: SCALE_KEEP,
        patch: (fld) =>
        {
          if (FORCE_EDITABLE.indexOf(fld.colname) > -1)
          {
            fld.editable = 1
          }
          return fld
        }
      })
    },

    /**
     * 加载详情数据并按库字段配置回填表单
     */
    async loadData()
    {
      let data = null
      if (this.pageId)
      {
        data = await uni.$g.api.getScaleEdit(this.pageId)
      }
      else
      {
        data = await uni.$g.api.getEmptyScale()
      }
      // 兜底：未匹配到记录则使用空白对象
      this.detail = data || {}
      // 只取字段配置里的真实列回填
      this.attMap = toFormValues(this.detail, this.fldList)
    },

    /**
     * 处理字段值变化
     * @param {Object} attMap - 变化后的表单数据
     * @param {String} colName - 变化的字段名
     */
    handleFldChange(attMap, colName)
    {
      this.attMap = Object.assign({}, attMap)
    },

    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack()
    },

    /**
     * 取消并返回上一页
     */
    handleCancel()
    {
      uni.navigateBack()
    },

    /**
     * 校验并提交规模数据
     * 规则：每种设施类型的「面积 / 数量」需成对填写（都填或都空），且至少填写一种类型
     */
    async handleSave()
    {
      const attMap = this.attMap
      const types = [
        { name: '浮排', area: 'float_area', count: 'float_count' },
        { name: '沉排', area: 'sink_area', count: 'sink_count' },
        { name: '延绳吊养', area: 'rope_area', count: 'rope_count' },
        { name: '滩涂插柱', area: 'mudflat_area', count: 'mudflat_count' }
      ]

      /**
       * 判断是否已填写（空串 / null / undefined 视为未填）
       * @param {*} v - 字段值
       * @returns {Boolean} 是否已填
       */
      const filled = function (v) { return v !== null && v !== undefined && String(v).trim() !== '' }

      let anyType = false
      for (let i = 0; i < types.length; i++)
      {
        const t = types[i]
        const hasArea = filled(attMap[t.area])
        const hasCount = filled(attMap[t.count])
        if (hasArea !== hasCount)
        {
          uni.showToast({ title: t.name + '的面积与数量需成对填写', icon: 'none' })
          return
        }
        if (!hasArea) continue
        const a = parseFloat(attMap[t.area])
        const c = parseInt(attMap[t.count])
        if (isNaN(a) || a < 0 || isNaN(c) || c < 0)
        {
          uni.showToast({ title: t.name + '的面积与数量需为非负数字', icon: 'none' })
          return
        }
        if (a > 0) anyType = true
      }
      if (!anyType)
      {
        uni.showToast({ title: '请至少填写一种规模类型的面积与数量', icon: 'none' })
        return
      }

      // 提交数据：按库字段配置出可提交列（键即库列名，非表单字段会被丢弃），再补记录ID
      const payload = Object.assign(toCols(attMap, this.fldList), { id: this.pageId })
      await this.doSubmit(payload)
    },

    /**
     * 调用 mock 更新接口并返回刷新
     * @param {Object} payload - 提交的规模数据
     */
    async doSubmit(payload)
    {
      const result = await uni.$g.api.updateScaleEdit(payload)
      if (result)
      {
        uni.showToast({
          title: '规模已保存并留痕',
          icon: 'success'
        })
        uni.navigateBack()
      }
      else
      {
        uni.showToast({
          title: '保存失败',
          icon: 'none'
        })
      }
    },

    /**
     * 千分位格式化数字
     * @param {Number} num - 需要格式化的数字
     * @returns {String} 格式化后的字符串
     */
    formatNumber(num)
    {
      if (num === null || num === undefined || num === '')
      {
        return '-'
      }
      return Number(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }
  }
}
</script>
