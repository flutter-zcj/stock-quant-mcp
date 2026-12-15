<style lang="scss" scoped>
.proc-add-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 480rpx; }
.form-card { overflow: visible; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-nav-ph { flex-shrink: 0; width: 64rpx; }
.params-divider { height: 1rpx; margin: 4rpx 0 12rpx; background: #eef2f8; }
.status-tip { padding: 4rpx 8rpx 12rpx; font-size: 24rpx; line-height: 1.5; color: #8c8c8c; }
.link-line { display: flex; align-items: center; padding: 20rpx 24rpx; border: 1rpx solid #d4e3f7; background: linear-gradient(90deg, #eff5ff, #f5f9ff); font-size: 28rpx; font-weight: 600; color: #2a2e37; border-radius: 14rpx; }
.link-line .ll-ico { margin-right: 10rpx; font-size: 30rpx; }
.link-line .cur-link { font-weight: 700; color: #1558a8; }
.mode-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 16rpx 24rpx; border: 1rpx solid #dceafb; margin-top: -8rpx; background: #f2f8ff; font-size: 24rpx; line-height: 1.5; color: #1558a8; border-radius: 12rpx; }
.mode-tip .mt-ico { flex-shrink: 0; }
</style>

<template>
  <view class="proc-add-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题（保存统一走底部操作栏） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">{{ linkName }}录入</text>
      <view class="ds-nav-ph"></view>
    </view>

    <!-- 表单内容区（分「基本信息 / 生产信息 / 质检信息」三组，还原原型字段） -->
    <view class="content-wrapper">
      <!-- 当前环节标识 -->
      <view class="link-line">
        <text class="ll-ico">⚙</text>
        <text>当前环节 · <text class="cur-link">{{ linkName }}</text></text>
      </view>

      <!-- 录入情况提示：该批次本环节已录入 → 带入已有数据编辑；未录入 → 新增填写 -->
      <view class="mode-tip" v-if="incomingBatch || isEdit">
        <text class="mt-ico">{{ isEdit ? '✎' : '＋' }}</text>
        <text>{{ isEdit
          ? (hasExisting ? '该批次本环节已录入，已带入已有数据，保存后更新原记录' : '正在编辑该批次的环节记录')
          : '该批次本环节尚未录入，填写后保存为新增记录' }}</text>
      </view>

      <!-- 基本信息（批次关联，由所选批次带入且不可编辑） -->
      <view class="ds-grp-title">基本信息</view>
      <view class="ds-card pad form-card">
        <cx2-form
          :mode="formMode"
          :major="major"
          :minor="stepMinor"
          :attMap="attMap"
          :fldList="baseFieldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
      </view>

      <!-- 环节参数（字段由 cx_fld 配置决定，各环节不同） -->
      <view class="ds-grp-title">环节参数</view>
      <view class="ds-card pad form-card">
        <cx2-form
          ref="prodForm"
          :mode="formMode"
          :major="major"
          :minor="stepMinor"
          :attMap="attMap"
          :fldList="prodFieldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
        <!-- 完成情况：库中 completion_status 的 disporder=0（不参与表单渲染），
             保存时由页面统一置为「已完成」，与门户端 StageEntryDetail 的提交口径一致 -->
        <view class="params-divider" v-if="prodFieldList.length"></view>
        <view class="status-tip">保存后本环节完成状态自动置为「已完成」</view>
      </view>
    </view>

    <!-- 底部操作栏：保存 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @tap="handleSave">
        <text>{{ isEdit ? '保存修改' : '保存' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：processLinkAdd
 * 功能说明：加工环节录入页，还原原型 加工环节录入.html 字段。
 *           分「基本信息 / 环节参数」两组，字段全部取 cx_fld 配置的真实列。
 *           基本信息（加工批次号 / 原料批次号）由批次选择页所选加工批次带入并**只读不可改**；
 *           环节参数可填写，必填项按 cx_fld 的 nullable=0 判定。
 *           完成状态（completion_status）在库中 disporder=0、不渲染成表单项，保存时统一置「已完成」，
 *           与门户端一致（加工批次的 latest_step 由库触发器回写）。
 *           录入方式按「该批次在本环节是否已有记录」自动判定：
 *             - 已录入（本环节记录表内已有该批次记录，含门户预置的「待录入」）→ 带入已有数据编辑；
 *             - 未录入 → 新增（带入加工批次主表的批次基本信息后空白填写）。
 *           表单通过 cx2-form/cx2-fld 渲染，提交前必填校验，保存成功返回上一页并 emit 刷新。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Boolean} isEdit         - 是否编辑模式（url 带 id 或命中已有记录时为 true）
 * @prop {String}  procNo         - 编辑模式下的加工批次号（用于回填与更新）
 * @prop {String}  linkName       - 当前加工环节名称（url link 参数）
 * @prop {String}  incomingBatch  - 批次选择页带入的加工批次号
 * @prop {Boolean} hasExisting    - 是否因「本环节已录入」自动转入编辑（提示文案用）
 * @prop {Number}  formMode       - 表单模式（5-编辑，7-新增）
 * @prop {Object}  attMap         - 表单数据对象（键为环节表真实列名）
 * @prop {Array}   baseFieldList  - 「基本信息」字段配置列表（只读带入）
 * @prop {Array}   prodFieldList  - 「环节参数」字段配置列表
 * @prop {Array}   qcFieldList    - 「完成情况」字段配置列表（completion_status，库中 disporder=0 不渲染，
 *                                  仅用于回填与提交时带上该列）
 * @prop {Object}  hintTextMap    - 字段提示文字映射
 * @prop {Boolean} isSubmitting   - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad        - 页面加载，解析路由参数并初始化表单
 * @event buildFields   - 加载当前环节的字段配置并构建三组字段
 * @event fillBaseInfo  - 未录入时按所选批次带入基本信息（加工批次号/原料批次号）
 * @event useExistingIfAny - 本环节已有记录时带入已有数据并转为编辑
 * @event loadRecord    - 按环节 + 批次号加载记录回填
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSave    - 表单校验并执行保存（新增/编辑）
 * @event validateForm  - 校验必填字段
 * @event handleBack    - 返回上一页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/13     毛健康      字段改由 cx_fld 驱动（三组：基本信息/环节参数/完成情况）
 * 2026/10/13     毛健康      基本信息（加工批次号/原料批次号）由所选批次带入且只读；
 *                         卡片 overflow 改 visible，修复完成状态下拉弹层被卡片裁切
 * 2026/10/13     毛健康      新增模式下若该批次在本环节已有记录（门户预置的「待录入」）则转为编辑，
 *                         避免同一批次同一环节被重复新增
 * 2026/10/13     毛健康      明确「已录入→带入编辑、未录入→新增」的分支（先判已有记录再补基本信息），
 *                         页面新增录入情况提示行
 * 2026/10/13     毛健康      去掉顶部导航栏「保存」（统一走底部操作栏）；「完成情况」不再单独成卡，
 *                         移到「环节参数」卡片最底部并用分隔线区分；
 *                         加大内容区下内边距，修复完成状态下拉弹层被底部操作栏背景遮挡
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/30     毛健康      修复「清洗录入等环节录入完成后状态仍不是已完成」：completion_status 在 cx_fld 中
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 *                         disporder=0（cx2-fld 不渲染），页面之前既取不到值也不会写「已完成」，
 *                         导致环节记录一直停在「待录入」、加工批次 latest_step 也不回写。
 *                         改为保存时统一置「已完成」（与门户端 StageEntryDetail.submitEdit 一致，
 *                         触发器 fn_step_completion_update 据此回写 proc_processing_record.latest_step），
 *                         并去掉不会渲染的「完成情况」表单块，加一行说明文案。
 */

// 引入接口 mock 注册
import '../../http/ProcessLinkAdd.js'
// 日期列统一格式化为 YYYY-MM-DD
import { toDateText } from '../../utils/DateText.js'
// 环节 → 实体子类型（cx_entity 中 proc_step_* 的 minor）
import { getStepMinor } from '../../utils/ProcessStep.js'

/** 环节完成状态（cx_fldvalue: 待录入 / 已完成）。保存即置「已完成」，与门户端口径一致 */
const DONE_STATUS = '已完成'

export default
{
  name: 'processLinkAdd',

  data()
  {
    return {
      isEdit: false,
      procNo: '',
      linkName: '清洗',
      incomingBatch: '',
      /** 是否因「该批次本环节已录入」而自动转入编辑（用于页面提示文案） */
      hasExisting: false,
      formMode: 7,
      // 环节表实体主类型（加工业务线 major=301；minor 由当前环节决定，见 computed.stepMinor）
      major: 301,
      // 表单数据（键为环节表的真实列名，由 cx_fld 配置动态决定）
      attMap: {},
      baseFieldList: [],
      prodFieldList: [],
      qcFieldList: [],
      // 必填字段（来自 cx_fld 的 nullable=0）
      requiredFields: [],
      hintTextMap: {
        batch_id: '如 PR-20260821-4916',
        material_batch_id: '如 RM-20260820-GX-5819',
        remark: '环节情况、异常说明等'
      },
      isSubmitting: false
    }
  },

  computed:
  {
    /**
     * 当前环节对应的实体子类型（proc_step_* 在 cx_entity 中的 minor）
     * @returns {Number} minor，未知环节返回 0
     */
    stepMinor()
    {
      return getStepMinor(this.linkName)
    }
  },

  /**
   * 页面加载：解析路由参数并初始化表单
   * @param {Object} options - 路由传参对象（编辑带 id，新增带 link/batch）
   */
  onLoad(options)
  {
    const no = (options && options.id) || ''
    if (no)
    {
      this.isEdit = true
      this.procNo = decodeURIComponent(no)
      this.formMode = 5
    }
    else
    {
      this.isEdit = false
      this.formMode = 7
    }
    // 当前环节名称（批次选择页/工作台带入 link 参数）
    if (options && options.link)
    {
      this.linkName = decodeURIComponent(options.link)
    }
    // 批次选择页带入 batch 时带入基本信息（加工批次号 + 原料批次号，只读）
    if (options && options.batch)
    {
      this.incomingBatch = decodeURIComponent(options.batch)
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 按当前环节构建三组字段配置（字段来自 cx_fld 配置），编辑模式再回填数据
     */
    async buildFields()
    {
      const groups = await uni.$g.api.getStepFields(this.linkName)
      this.baseFieldList = groups.base || []
      this.prodFieldList = groups.params || []
      this.qcFieldList = groups.status || []
      // 必填字段来自 cx_fld 的 nullable=0
      this.requiredFields = [].concat(this.baseFieldList, this.prodFieldList, this.qcFieldList)
        .filter(function (f) { return f.nullable === 0 })

      if (this.isEdit)
      {
        await this.loadRecord()
        return
      }
      // 新增模式：先看该批次在本环节是否已有记录 —— 有则带入已有数据转为编辑，没有才新增
      const existing = await this.useExistingIfAny()
      if (!existing)
      {
        await this.fillBaseInfo()
      }
      // 完成状态由保存逻辑统一置「已完成」（该列 disporder=0，不参与表单渲染）
      this.attMap.completion_status = DONE_STATUS
    },

    /**
     * 新增模式：查该批次在本环节是否已有记录（门户端会预置「待录入」记录）
     * - 已有记录 → 带入已录入的数据进入编辑（不再新增，避免同一批次同一环节重复插入）
     * - 没有记录 → 返回 false，由调用方按新增处理（带入批次基本信息后空白填写）
     * @returns {Promise<Boolean>} 是否转为编辑已有记录
     */
    async useExistingIfAny()
    {
      if (!this.incomingBatch)
      {
        return false
      }
      const record = await uni.$g.api.getProcLinkById(this.linkName, this.incomingBatch)
      if (!record || !record.id)
      {
        return false
      }
      this.isEdit = true
      this.procNo = this.incomingBatch
      this.formMode = 5
      this.hasExisting = true
      this.loadRecord(record)
      return true
    },

    /**
     * 新增模式：把所选加工批次的基本信息带入表单
     * 「加工批次号 / 原料批次号」由批次选择页带入 + 加工批次主表补全，字段在表单里只读不可改
     */
    async fillBaseInfo()
    {
      if (!this.incomingBatch)
      {
        return
      }
      this.attMap.batch_id = this.incomingBatch
      const info = await uni.$g.api.getStepBatchInfo(this.incomingBatch)
      if (info)
      {
        this.attMap.batch_id = info.batch_id || this.incomingBatch
        this.attMap.material_batch_id = info.material_batch_id || ''
      }
    },

    /**
     * 编辑模式下按环节 + 加工批次号加载记录回填
     * @param {Object} [record] - 已取到的环节记录（可选，避免重复查询）
     */
    async loadRecord(record)
    {
      const data = record || await uni.$g.api.getProcLinkById(this.linkName, this.procNo)
      if (!data)
      {
        return
      }
      // 带上主键：cx2-form 的文件控制器按 attMap.id 关联记录（编辑态图片查询/上传入库）
      const att = { id: data.id }
      this.allFields().forEach(function (f)
      {
        const v = data[f.colname]
        if (v == null)
        {
          att[f.colname] = ''
        }
        else if (Number(f.disptype) === 3)
        {
          // 日期字段：统一格式化为 YYYY-MM-DD
          att[f.colname] = toDateText(v)
        }
        else
        {
          att[f.colname] = String(v)
        }
      })
      this.attMap = att
    },

    /**
     * 当前表单的全部字段配置
     * @returns {Array} 字段配置数组
     */
    allFields()
    {
      return [].concat(this.baseFieldList, this.prodFieldList, this.qcFieldList)
    },

    /**
     * 同步 cx2-form 字段变化到本地
     * @param {Object} attMap - cx2-form 返回的表单数据
     */
    onFieldChange(attMap)
    {
      Object.assign(this.attMap, attMap)
    },

    /**
     * 校验必填字段（必填项来自 cx_fld 的 nullable=0 配置）
     * completion_status 由保存逻辑自动置位，不参与必填拦截
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const d = this.attMap
      const miss = this.requiredFields.find(function (f)
      {
        if (f.colname === 'completion_status') return false
        const v = d[f.colname]
        return v === undefined || v === null || String(v).trim() === ''
      })
      if (miss)
      {
        uni.showToast({ title: '请填写' + miss.namec, icon: 'none' })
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
      // 提交字段 = 当前环节表单里出现的真实列
      const data = {}
      const self = this
      this.allFields().forEach(function (f)
      {
        const v = self.attMap[f.colname]
        data[f.colname] = v === undefined || v === null ? '' : v
      })
      // 保存即视为本环节录入完成：置「已完成」，触发器据此回写加工批次的 latest_step / latest_op_time
      data.completion_status = DONE_STATUS

      let success = true
      try
      {
        if (this.isEdit)
        {
          const ret = await uni.$g.api.updateProcLink(this.linkName, this.procNo, data)
          success = !!ret
        }
        else
        {
          const saved = await uni.$g.api.addProcLink(this.linkName, data)
          // 新增记录拿到主键后，把表单里已上传的临时图片/附件补存到媒体表
          const form = this.$refs.prodForm
          if (form && typeof form.afterCommit === 'function')
          {
            await form.afterCommit(saved || {})
          }
        }
      }
      catch (e)
      {
        success = false
        console.error('保存加工环节失败:', e)
        uni.showToast({ title: (e && e.message) || '保存失败，请重试', icon: 'none' })
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '保存成功', icon: 'success' })
        // 通知加工批次列表页刷新数据
        uni.$emit('refresh-proc-link-list')
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 800)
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
