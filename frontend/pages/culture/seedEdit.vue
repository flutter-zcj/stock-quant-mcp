<style lang="scss" scoped>
.seed-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.fld-unit { font-size: 26rpx; color: #8c8c8c; }
.density-row { display: flex; align-items: center; padding: 0 32rpx 16rpx; font-size: 15px; line-height: 1.4; }
.density-row .d-k { flex-shrink: 0; width: 45px; padding-right: 10rpx; color: #303133; }
.density-row .d-v { flex: 1; min-width: 0; color: #909399; word-break: break-all; }
.density-row .d-v.is-on { font-weight: 500; color: #1890ff; }
.fp-panel { display: flex; flex-direction: column; width: 100%; background: #fff; }
.fp-head { display: flex; align-items: baseline; justify-content: space-between; padding: 28rpx 32rpx 20rpx; }
.fp-title { font-size: 32rpx; font-weight: 600; color: #262626; }
.fp-count { font-size: 24rpx; color: #1890ff; }
.fp-search { display: flex; align-items: center; gap: 16rpx; padding: 14rpx 24rpx; margin: 0 32rpx 16rpx; background: #f5f7fa; border-radius: 14rpx; }
.fp-search-ico { flex-shrink: 0; width: 30rpx; height: 30rpx; background-image: url('data:image/svg+xml;charset=utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%238c8c8c%22 stroke-width=%222%22 stroke-linecap=%22round%22%3E%3Ccircle cx=%2211%22 cy=%2211%22 r=%227%22/%3E%3Cpath d=%22M16.5 16.5 21 21%22/%3E%3C/svg%3E'); background-position: center; background-size: 100% 100%; background-repeat: no-repeat; }
.fp-search-input { flex: 1; min-width: 0; font-size: 28rpx; color: #262626; }
.fp-tools { display: flex; align-items: center; justify-content: space-between; padding: 0 32rpx 12rpx; }
.fp-tool { font-size: 26rpx; color: #1890ff; }
.fp-tool + .fp-tool { margin-left: 36rpx; }
.fp-tool.plain { color: #8c8c8c; }
.fp-item { display: flex; align-items: center; gap: 20rpx; height: 120rpx; padding: 0 32rpx; }
.fp-item + .fp-item { border-top: 1rpx solid #f3f5f9; }
.fp-box { position: relative; flex-shrink: 0; width: 36rpx; height: 36rpx; border: 2rpx solid #c8c9cc; background: #fff; border-radius: 8rpx; }
.fp-box.on { border-color: #1890ff; background: #1890ff; }
.fp-box.on::after { position: absolute; left: 10rpx; top: 2rpx; width: 10rpx; height: 19rpx; border: 3rpx solid #fff; border-top: 0; border-left: 0; content: ''; transform: rotate(45deg); }
.fp-info { flex: 1; min-width: 0; }
.fp-name { display: block; font-size: 28rpx; color: #262626; }
.fp-sub { display: block; margin-top: 4rpx; font-size: 22rpx; color: #8c8c8c; }
.fp-empty { padding: 70rpx 0; font-size: 26rpx; color: #8c8c8c; text-align: center; }
.fp-foot { display: flex; gap: 20rpx; padding: 20rpx 32rpx; padding-bottom: calc(20rpx + env(safe-area-inset-bottom)); border-top: 1rpx solid #f0f0f0; }
.fp-btn { flex: 1; padding: 0; }
</style>

<template>
  <view class="seed-edit-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">{{ isEdit ? '编辑种苗投放' : '新增种苗投放' }}</view>
      <view class="ds-nav-right" @click="handleSave">保存</view>
    </view>

    <!-- 🚀 投放信息表单区 -->
    <view class="content-wrapper">
      <view class="ds-grp-title">投放信息</view>

      <view class="ds-card pad form-card">
        <cx2-form
          :mode="formMode"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          :clickFunction="onFldButtonClick"
          @fld-change="onFieldChange"
        >
          <!-- 字段后置插入：展示单位后缀 -->
          <template #field-append="{ fld }">
            <text class="fld-unit" v-if="fld.colname === 'seedling_qty'">万尾</text>
            <text class="fld-unit" v-else-if="fld.colname === 'total_strings'">串</text>
          </template>

          <!-- 表单底部：密度只读展示（由投放数量自动计算，库里无此列，不落库） -->
          <template #bottom>
            <view class="density-row">
              <text class="d-k">密度:</text>
              <text class="d-v" :class="{ 'is-on': calculatedDensity > 0 }">{{ densityText }}</text>
            </view>
          </template>
        </cx2-form>
      </view>
    </view>

    <!-- 🚀 底部操作栏：保存修改 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>{{ isEdit ? '保存修改' : '保存投放' }}</text>
      </view>
    </view>

    <!-- 🚀 养殖设施多选弹窗：点字段右侧按钮打开，勾选后「确定」回写逗号分隔的设施名 -->
    <up-popup
      :show="facilityPicker.show"
      mode="bottom"
      round="20"
      :safeAreaInsetBottom="false"
      :closeOnClickOverlay="true"
      @close="closeFacilityPicker"
    >
      <view class="fp-panel">
        <view class="fp-head">
          <text class="fp-title">选择养殖设施</text>
          <text class="fp-count">已选 {{ facilityPicker.tmp.length }} 项</text>
        </view>

        <view class="fp-search">
          <view class="fp-search-ico"></view>
          <input
            class="fp-search-input"
            :value="facilityPicker.keyword"
            placeholder="搜索设施名称 / 编号"
            @input="onFacilityKeyword"
          >
        </view>

        <view class="fp-tools">
          <text class="fp-tool" @click="toggleAllFacilities">全选{{ facilityPicker.keyword ? '筛选结果' : '' }}</text>
          <text class="fp-tool plain" @click="clearFacilityPick">清空</text>
        </view>

        <scroll-view
          class="fp-list"
          :style="{ height: facilityListHeight }"
          scroll-y
        >
          <view
            class="fp-item"
            :key="item.value"
            v-for="item in facilityShown"
            @click="toggleFacilityPick(item.value)"
          >
            <view class="fp-box" :class="{ on: isFacilityPicked(item.value) }"></view>
            <view class="fp-info">
              <text class="fp-name">{{ item.name }}</text>
              <text class="fp-sub" v-if="item.sub">{{ item.sub }}</text>
            </view>
          </view>
          <view class="fp-empty" v-if="!facilityShown.length">
            {{ facilityPicker.keyword ? '没有匹配的养殖设施' : '当前养殖场暂无养殖设施' }}
          </view>
        </scroll-view>

        <view class="fp-foot">
          <view class="ds-btn gray fp-btn" @click="closeFacilityPicker">取消</view>
          <view class="ds-btn primary fp-btn" @click="confirmFacilityPick">确定</view>
        </view>
      </view>
    </up-popup>
  </view>
</template>

<script>
/**
 * 组件名称：seedEdit
 * 功能说明：种苗投放编辑页（新增/编辑共用一个表单），100%还原原型 种苗投放编辑.html。
 *           新增模式下展示空白表单，编辑模式下按 url 参数 id（批次号）回填投放记录
 *           （编辑模式还会再按批次号取一次库中权威数据，保证下拉类字段能正确回显）。
 *           表单通过 cx2-form/cx2-fld 渲染，密度根据投放数量自动计算并在表单底部只读展示，
 *           计算公式：密度 = 投放数量(万尾) × 10000 ÷ 8000，取整。
 *           提交前做必填校验，保存时调用 uni.$g.api 的对应接口，成功返回列表页并 emit 刷新。
 *           保存时按「养殖设施」（多选）联动设施：选中的设施置为「使用中」并关联本批次
 *           （编辑时未再选中的原设施自动释放回「空闲」）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Boolean} isEdit - 是否编辑模式（url 带 id 时为 true）
 * @prop {String} batchId - 编辑模式下的批次号
 * @prop {Number} formMode - 表单模式（5-编辑，7-新增）
 * @prop {Object} attMap - 表单数据对象（键为 aqu_culture_batch 真实列名：batch_no/variety/current_stage/
 *                         seedling_time/seedling_qty/total_strings/seedling_source/quarantine_no/facility_name；
 *                         current_stage 存**编码**、facility_name 存**逗号分隔的多个设施名**；
 *                         密度为页面自动计算的展示字段，库里无此列、不进 attMap）
 * @prop {Array} fldList - 表单字段配置列表
 * @prop {Object} hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 * @prop {Object} facilityPicker - 养殖设施多选弹窗状态 { show 是否显示 / keyword 搜索词 /
 *                                 options 全部设施选项 / tmp 弹窗内临时勾选的设施名 }
 * @prop {Number} calculatedDensity - 计算属性：根据投放数量计算的密度（条/㎡）
 * @prop {String} densityText - 计算属性：密度显示文案（无值时展示占位符 —）
 * @prop {Array} facilityShown - 计算属性：弹窗列表按搜索词过滤后的设施选项
 * @prop {String} facilityListHeight - 计算属性：弹窗列表高度（按可见行数计算，最多 7 行）
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由参数并初始化表单
 * @event buildFields - 加载下拉选项并构建字段配置（编辑模式先取库中权威数据，保证下拉正确回显）
 * @event loadRecord - 编辑模式下按批次号加载投放记录回填
 * @event normalizeStage - 把「阶段中文文本」统一成阶段编码（兼容旧路由参数）
 * @event onFldButtonClick - cx2-form 字段右侧按钮回调（养殖设施 → 打开多选弹窗）
 * @event openFacilityPicker - 打开养殖设施多选弹窗（以当前已选值预置勾选状态）
 * @event closeFacilityPicker - 关闭弹窗并放弃本次勾选（字段值不变）
 * @event toggleFacilityPick - 弹窗内单个设施勾选/取消
 * @event toggleAllFacilities - 弹窗内全选/取消全选当前可见项
 * @event clearFacilityPick - 弹窗内清空全部勾选
 * @event confirmFacilityPick - 弹窗内确定：把勾选结果以逗号拼接回写字段
 * @event onFieldChange - 同步 cx2-form 字段变化到本地，重新计算密度
 * @event handleSave - 表单校验并执行保存
 * @event validateForm - 校验必填字段与业务规则（必填按 cx_fld.nullable 判定）
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 * @slot field-append - 在字段后插入单位后缀（万尾 / 串）
 * @slot bottom - 在表单底部插入密度只读展示行
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/13     毛健康      保存时联动养殖设施：命中「关联浮排/浮筏」则占用该设施（使用中 + 关联批次）；
 *                         未匹配到设施时提示但不阻断保存
 * 2026/10/13     毛健康      下拉选项改为底层组件自动取字典：品种/养殖阶段字段补 tabname='aqu_culture_batch'，
 *                         字段 colname 'stage' 对齐库列 'current_stage'；去掉页面侧 options 与字典预加载
 * 2026/10/13     毛健康      字段全部改用 aqu_culture_batch 真实列名（batch_no/seedling_time/seedling_qty/
 *                         total_strings/seedling_source/quarantine_no/facility_name），
 *                         attMap、回填、校验、提交载荷与路由参数同步；密度仍为自动计算的展示字段
 * 2026/10/14     毛健康      修复「当前阶段 / 养殖设施」编辑回显空白：
 *                         ① 编辑模式先按批次号取库中权威数据再建字段，current_stage 统一归一化成编码
 *                         （旧路由参数传的是「保苗期」这类文本，下拉选项是 0~3，故匹配不到而空白）；
 *                         ② 养殖设施按库配置（cx_fld.params.plug=SelTableMulti）改为多选，
 *                         选项补入记录里已存但不在当前养殖场的设施；
 *                         ③ 密度不再是表单字段（原来渲染成一个只读输入框），改为表单底部一行只读展示「密度: xx 条/㎡」
 * 2026/10/14     毛健康      养殖设施多选交互改造：单个养殖场设施可达几十个，内联多选框会把表单撑得很长，
 *                         故改为「输入框 + 右侧按钮」的动态选择（DISP_SELDYNA）：
 *                         点右侧按钮弹出底部多选面板（可搜索 / 全选 / 清空），勾选后「确定」把设施名
 *                         以逗号拼接回写字段（与库列 facility_name 一致）；取消或点遮罩则放弃本次勾选。
 *                         另：validateForm 增加「设施必须在可选列表内」校验，避免手工输入无效设施名落库
 * 2026/10/14     毛健康      必填与库配置对齐：batch_no/current_stage/seedling_qty/seedling_source/quarantine_no
 *                         的 nullable 由 0 改为 1（cx_fld 里本就是可空），并去掉 validateForm 里对应的
 *                         写死校验；validateForm 改为**按 fldList.nullable 统一判定必填**，避免再次写飘
 * 2026/10/14     毛健康      字段配置改为「数据库驱动」：字段集合 / 中文名 / 显示类型 / 顺序 / 必填 /
 *                         可编辑 / 默认值全部取自 cx_fld（utils/DbFields.js），页面不再手写字段表；
 *                         回填与提交同步改为按字段配置转换（toFormValues / toCols），
 *                         必填校验统一走 validateRequired(fldList, attMap)
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/SeedEdit.js'
import { queryFormFields, buildAttMap, toFormValues, toCols, validateRequired, toastRequired } from '../../utils/DbFields.js'

/** 投放记录表名（字段配置、字典都以该表名为主键） */
const TABNAME = 'aqu_culture_batch'

/** 弹窗多选列表：每行固定高度（rpx），用于按可见行数算出 scroll-view 的高度 */
const FACILITY_ROW_H = 120
/** 弹窗多选列表：最多展示的行数（超出由 scroll-view 滚动） */
const FACILITY_MAX_ROWS = 7

export default
{
  name: 'seedEdit',

  data()
  {
    return {
      isEdit: false,
      batchId: '',
      formMode: 7,
      // 表单值：键即 aqu_culture_batch 的真实列名，由字段配置（cx_fld）生成，页面不写死字段
      attMap: {},
      fldList: [],
      hintTextMap: {
        seedling_source: '如 钦州苗种场',
        quarantine_no: '如 QY-2026-0312',
        facility_name: '点右侧按钮选择，可多选'
      },
      /**
       * 养殖设施多选弹窗状态
       * options 由 buildFields 从接口取（当前养殖场设施 + 记录里已存但不在本场的设施）
       * tmp 为弹窗内的临时勾选，只有点「确定」才回写到 facility_name
       */
      facilityPicker: {
        show: false,
        keyword: '',
        options: [],
        tmp: []
      },
      isSubmitting: false
    }
  },

  computed:
  {
    /**
     * 计算后显示的密度值（基于当前数量）
     * @returns {Number} 计算后的密度（条/㎡），数量无效时返回 0
     */
    calculatedDensity()
    {
      const qty = parseFloat(this.attMap.seedling_qty)
      if (qty > 0)
      {
        return Math.round(qty * 10000 / 8000)
      }
      return 0
    },

    /**
     * 密度显示文案（无数量时展示占位符）
     * @returns {String} 密度文案
     */
    densityText()
    {
      return this.calculatedDensity > 0 ? `${this.calculatedDensity} 条/㎡` : '—'
    },

    /**
     * 弹窗列表按搜索词过滤后的设施选项
     * 匹配范围：设施名称 + 副标题（编号 · 使用状态）
     * @returns {Array} 过滤后的选项数组
     */
    facilityShown()
    {
      const kw = (this.facilityPicker.keyword || '').trim().toLowerCase()
      if (!kw) return this.facilityPicker.options
      return this.facilityPicker.options.filter(function (o)
      {
        return String(o.name || o.value).toLowerCase().indexOf(kw) > -1
          || String(o.sub || '').toLowerCase().indexOf(kw) > -1
      })
    },

    /**
     * 弹窗列表高度：按可见行数计算（最多 FACILITY_MAX_ROWS 行），保证 scroll-view 有确定高度可滚动
     * @returns {String} 形如 '848rpx' 的高度值
     */
    facilityListHeight()
    {
      const n = this.facilityShown.length
      const rows = n === 0 ? 2 : Math.min(n, FACILITY_MAX_ROWS)
      return (rows * FACILITY_ROW_H + 8) + 'rpx'
    }
  },

  /**
   * 页面加载：解析路由参数并初始化表单
   * @param {Object} options - 路由传参对象
   */
  onLoad(options)
  {
    // 从 seedList 跳转时，编辑带完整参数回填
    if (options && options.id)
    {
      this.isEdit = true
      this.batchId = decodeURIComponent(options.id)
      this.attMap.batch_no = this.batchId
      this.formMode = 5

      // URL 带参数时直接回填（从列表页跳转编辑带预填参数，参数名即库列名）
      // 注：这只是「秒回显」的预填，buildFields 里还会按批次号取一次库中权威数据覆盖
      if (options.variety) this.attMap.variety = decodeURIComponent(options.variety)
      if (options.current_stage) this.attMap.current_stage = decodeURIComponent(options.current_stage)
      if (options.seedling_time) this.attMap.seedling_time = decodeURIComponent(options.seedling_time)
      if (options.seedling_qty) this.attMap.seedling_qty = decodeURIComponent(options.seedling_qty)
      if (options.total_strings) this.attMap.total_strings = decodeURIComponent(options.total_strings)
      if (options.seedling_source) this.attMap.seedling_source = decodeURIComponent(options.seedling_source)
      if (options.quarantine_no) this.attMap.quarantine_no = decodeURIComponent(options.quarantine_no)
      if (options.facility_name) this.attMap.facility_name = decodeURIComponent(options.facility_name)
    }
    else
    {
      this.isEdit = false
      this.formMode = 7
      // 自动生成批次号：BATCH-YYYYMMDD-XXX
      const now = new Date()
      const ymd = now.getFullYear()
        + String(now.getMonth() + 1).padStart(2, '0')
        + String(now.getDate()).padStart(2, '0')
      this.attMap.batch_no = `BATCH-${ymd}`
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 构建字段配置
     * 字段集合 / 中文名 / 显示类型 / 顺序 / 是否必填 / 是否可编辑 / 默认值一律来自数据库字段配置表
     * cx_fld（utils/DbFields.js）；下拉选项由 cx2-fld 按字段的 tabname + colname 自动查 cx_fldvalue 字典
     * （页面传 options 会被组件重置为空）。
     *
     * 顺序很重要：先取字段配置（才知道回填哪些列）→ 再取库中权威数据 → 最后备好设施弹窗选项。
     */
    async buildFields()
    {
      // 字段配置全部来自 cx_fld
      this.fldList = await queryFormFields(TABNAME, {
        patch: function (fld)
        {
          // 养殖设施：库配置为文本(1)，移动端是多选（库里存逗号分隔的设施名），
          // 故按动态选择渲染（输入框 + 右侧按钮 → 底部多选面板）；只改展示形态，字段名与必填不变
          if (fld.colname === 'facility_name') fld.disptype = uni.cxapp.CxConst.DISP_SELDYNA
          return fld
        }
      })

      // 表单值：库默认值打底，路由预填值优先
      this.attMap = Object.assign(buildAttMap(this.fldList), this.attMap)

      // 编辑模式：再按批次号取库中权威数据覆盖预填（URL 参数可能缺字段）
      if (this.isEdit)
      {
        await this.loadRecord()
        await this.normalizeStage()
      }

      // 养殖设施弹窗选项：当前养殖场的设施 + 记录里已存但不在当前养殖场的设施（保证历史/跨场数据也能回显）
      this.facilityPicker.options = await uni.$g.api.getSeedFacilityOptions(this.attMap.facility_name)
    },

    /**
     * 编辑模式下按批次号加载投放记录回填（库中权威数据，覆盖 URL 预填）
     * 回填列即字段配置里的列（cx_fld），值按库配置格式化
     */
    async loadRecord()
    {
      const record = await uni.$g.api.getSeedById(this.batchId)
      if (record)
      {
        this.attMap = Object.assign(this.attMap, toFormValues(record, this.fldList))
      }
    },

    /**
     * 把「阶段中文文本」归一化成阶段编码（0~3），兼容旧版路由参数传来的「保苗期」这类文本
     * 值本身已是编码（数字或纯数字串）时原样保留，避免多余请求
     */
    async normalizeStage()
    {
      const v = this.attMap.current_stage
      if (v === '' || v === null || v === undefined) return
      if (typeof v === 'number') return
      const s = String(v).trim()
      if (/^\d+$/.test(s))
      {
        this.attMap.current_stage = Number(s)
        return
      }
      try
      {
        // 选项来自 cx_fldvalue 字典 aqu_culture_batch.current_stage，按中文文本反查编码
        const options = await uni.$g.api.getStageOptions()
        const hit = (options || []).find(function (o) { return String(o.text) === s })
        if (hit) this.attMap.current_stage = hit.value
      }
      catch (e)
      {
        console.error('归一化养殖阶段失败:', e)
      }
    },

    /**
     * 同步 cx2-form 字段变化到本地
     * @param {Object} attMap - cx2-form 返回的表单数据
     */
    onFieldChange(attMap)
    {
      Object.assign(this.attMap, attMap)
      // 数量变化后密度会通过 computed 自动更新
    },

    /**
     * 把「逗号分隔的多值串」拆成去空的数组
     * 养殖设施是多选字段，facility_name 在库里就是逗号分隔的多个设施名
     * @param {*} v - 原始值
     * @returns {Array<String>} 拆分结果
     */
    splitNames(v)
    {
      if (v === null || v === undefined || v === '') return []
      return String(v).split(',').map(function (s) { return s.trim() }).filter(function (s) { return s !== '' })
    },

    /**
     * cx2-form 的字段按钮回调（当前只有「养殖设施」用动态选择）
     * 由 cx2-form 的 onValButton 调用，返回值即该字段的新值；返回 undefined 表示保持原值不变。
     * 这里只负责「打开弹窗」，字段值由弹窗点「确定」时回写 attMap 完成
     * （页面改 attMap → cx2-form 的 attMap 监听 → syncFieldValues → fld.value → 输入框刷新）
     * @param {Object} fld - 触发按钮的字段配置
     * @returns {undefined} 恒返回 undefined，不在此处改字段值
     */
    onFldButtonClick(fld)
    {
      if (!fld || fld.colname !== 'facility_name') return undefined
      this.openFacilityPicker()
      return undefined
    },

    /**
     * 打开养殖设施多选弹窗（以当前已选值预置勾选状态）
     */
    openFacilityPicker()
    {
      this.facilityPicker.keyword = ''
      this.facilityPicker.tmp = this.splitNames(this.attMap.facility_name)
      this.facilityPicker.show = true
    },

    /**
     * 关闭弹窗（取消 / 点遮罩）：放弃本次勾选，字段值保持不变
     */
    closeFacilityPicker()
    {
      this.facilityPicker.show = false
    },

    /**
     * 弹窗内单个设施勾选 / 取消
     * @param {String} name - 设施名称
     */
    toggleFacilityPick(name)
    {
      const tmp = this.facilityPicker.tmp.slice()
      const i = tmp.indexOf(name)
      if (i > -1) tmp.splice(i, 1)
      else tmp.push(name)
      this.facilityPicker.tmp = tmp
    },

    /**
     * 判断设施是否已被勾选
     * @param {String} name - 设施名称
     * @returns {Boolean} 是否勾选
     */
    isFacilityPicked(name)
    {
      return this.facilityPicker.tmp.indexOf(name) > -1
    },

    /**
     * 全选 / 取消全选「当前可见（含搜索过滤后）」的设施
     * 有搜索词时只作用于筛选结果，符合「搜出来再全选」的直觉
     */
    toggleAllFacilities()
    {
      const shown = this.facilityShown.map(function (o) { return o.value })
      if (!shown.length) return
      const picked = this.facilityPicker.tmp
      const allOn = shown.every(function (v) { return picked.indexOf(v) > -1 })
      if (allOn)
      {
        this.facilityPicker.tmp = picked.filter(function (v) { return shown.indexOf(v) === -1 })
      }
      else
      {
        const merged = picked.slice()
        shown.forEach(function (v) { if (merged.indexOf(v) === -1) merged.push(v) })
        this.facilityPicker.tmp = merged
      }
    },

    /**
     * 清空弹窗内全部勾选（需点「确定」才生效）
     */
    clearFacilityPick()
    {
      this.facilityPicker.tmp = []
    },

    /**
     * 弹窗搜索框输入
     * @param {Object} e - 输入事件对象
     */
    onFacilityKeyword(e)
    {
      this.facilityPicker.keyword = e.detail.value
    },

    /**
     * 弹窗「确定」：把勾选结果以逗号拼接回写字段（与库列 facility_name 一致）
     */
    confirmFacilityPick()
    {
      this.facilityPicker.show = false
      this.attMap.facility_name = this.facilityPicker.tmp.join(',')
    },

    /**
     * 校验必填字段与业务规则
     * 必填**以字段配置为准**（fldList 直接来自 cx_fld，nullable=0 即必填），页面不再写死哪些字段必填，
     * 避免出现「库配可空、页面强制必填」。
     * 注意：阶段编码 0（保苗期）是有效值，所以只判空串/null/undefined，不能用 falsy 判断。
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const d = this.attMap
      const miss = validateRequired(this.fldList, d)
      if (miss)
      {
        toastRequired(miss)
        return false
      }
      // 业务规则：总串数必须大于 0
      const strings = parseInt(d.total_strings)
      if (!(strings > 0))
      {
        uni.showToast({ title: '总串数需大于 0', icon: 'none' })
        return false
      }
      // 养殖设施是「输入框 + 弹窗勾选」的动态选择字段，输入框理论上可手输，
      // 这里校验勾选/填写的设施必须都在可选列表内，避免把无效设施名写进库
      const known = this.facilityPicker.options.map(function (o) { return String(o.value) })
      const unknown = this.splitNames(d.facility_name).filter(function (n) { return known.indexOf(n) === -1 })
      if (unknown.length)
      {
        uni.showToast({ title: `养殖设施「${unknown[0]}」不可选，请点右侧按钮重新选择`, icon: 'none' })
        return false
      }
      return true
    },

    /**
     * 表单校验并执行保存（新增/编辑）
     */
    async handleSave()
    {
      if (this.isSubmitting)
      {
        return
      }
      if (!this.validateForm())
      {
        return
      }

      this.isSubmitting = true
      // 提交数据：按字段配置（cx_fld）产出「键即 aqu_culture_batch 真实列名」的对象，
      // 值按库配置转型（isnum→数字、日期→YYYY-MM-DD）；清空的列提交为 null（可空列）
      const data = toCols(this.attMap, this.fldList, { clearEmpty: true })

      let saved = null
      try
      {
        saved = this.isEdit
          ? await uni.$g.api.updateSeed(this.batchId, data)
          : await uni.$g.api.addSeed(data)
      }
      catch (e)
      {
        console.error('保存种苗投放失败:', e)
      }

      this.isSubmitting = false

      if (saved)
      {
        // 设施联动结果：未匹配到设施时只提示、不阻断保存
        const linked = saved.facilityLinked !== false
        uni.showToast(
        {
          title: linked ? '保存成功' : '已保存，未匹配到设施',
          icon: linked ? 'success' : 'none'
        })
        // 通知列表页刷新数据
        uni.$emit('refresh-seed-list')
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 800)
      }
      else
      {
        uni.showToast({ title: '保存失败，请重试', icon: 'none' })
      }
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
