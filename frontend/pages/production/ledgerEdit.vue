<style lang="scss" scoped>
.ledger-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.fld-unit { font-size: 26rpx; color: #8c8c8c; }
.ledger-line { display: flex; align-items: center; gap: 12rpx; padding: 18rpx 22rpx; border: 1rpx solid #bae7ff; margin-top: 4rpx; background: #e6f7ff; font-size: 24rpx; line-height: 1.5; color: #1890ff; border-radius: 12rpx; }
.ledger-line .wl-ico { flex-shrink: 0; font-size: 26rpx; }
</style>

<template>
  <view class="ledger-edit-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">{{ isEdit ? '编辑生产台账' : '新增生产台账' }}</view>
      <view class="ds-nav-right" @click="handleSave">保存</view>
    </view>

    <!-- 🚀 台账基本信息表单区 -->
    <view class="content-wrapper">
      <view class="ds-grp-title">台账基本信息</view>

      <view class="ds-card pad form-card">
        <cx2-form
          v-if="formReady"
          ref="form"
          :mode="formMode"
          :major="major"
          :minor="minor"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        >
          <!-- 字段后置插入：产量单位后缀 -->
          <template #field-append="{ fld }">
            <text class="fld-unit" v-if="fld.colname === 'yield'">kg</text>
          </template>
        </cx2-form>
      </view>

      <!-- 台账留痕提示 -->
      <view class="ledger-line">
        <text class="wl-ico">📜</text>
        <text>生产台账信息修改将在台账留痕，记录操作人 / 原值 / 新值</text>
      </view>
    </view>

    <!-- 🚀 底部操作栏：保存修改 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>{{ isEdit ? '保存修改' : '保存' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：LedgerEdit
 * 功能说明：生产台账编辑页（新增/编辑共用一个表单页），100%还原原型 生产台账编辑.html 布局。
 *           新增模式下展示空白表单（批次号自动生成），编辑模式下按 url 参数 id 回填生产台账记录。
 *           表单通过 cx2-form/cx2-fld 渲染，**字段集合与全部配置（中文名/显示类型/顺序/必填）
 *           一律取自数据库字段配置表 cx_fld 的 proc_production_ledger 配置**（经 utils/DbFields.js），
 *           页面不再手写字段表、不再写死必填；必填校验用 validateRequired，提交用 toCols。
 *           其中「加工批次 / 原料批次号」是运行时查出来的选项（库中无字典），页面注册到页面级虚拟表名后
 *           分别渲染为下拉与多选；编辑态「产品批次号」不可改。
 *           保存时调用 uni.$g.api 的 getLedgerById/addLedger/updateLedger 接口，
 *           成功后 emit 刷新列表并返回上一页。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Boolean} isEdit - 是否编辑模式（url 带 id 时为 true）
 * @prop {String} recordId - 编辑模式下的生产台账 id
 * @prop {Number} formMode - 表单模式（5-编辑，7-新增）
 * @prop {Object} attMap - 表单数据对象（键为 proc_production_ledger 的库列名，字段集合由 cx_fld 配置决定）
 * @prop {Array} fldList - 表单字段配置列表
 * @prop {Object} hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由并初始化字段配置
 * @event buildFields - 构建生产台账字段配置（编辑时回填）
 * @event genBatchNo - 新增模式自动生成生产批次号
 * @event loadRecord - 编辑模式下按编号加载生产台账记录回填
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSave - 表单校验并执行保存
 * @event validateForm - 校验必填字段与业务规则
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 * @slot field-append - 在字段后插入单位后缀（产量 kg）
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/13     毛健康      去 mock：字段改为与 proc_production_ledger 列一一对应；
 *                         下拉选项改由底层 cx2-fld 按 tabname 自动取字典（加工批次为运行时列表，注册后用）
 * 2026/10/13     毛健康      「原料批次号」由文本框改为多选：该列可关联多个原料批次（库里逗号分隔），
 *                         选项取 proc_raw_material_ledger.material_batch_id，分隔符指定为逗号
 * 2026/10/14     毛健康      字段集合与全部配置改为「数据库驱动」：删除页面写死的 8 字段表与 8 条
 *                         必填校验，改由 utils/DbFields.js 的 queryFormFields 读 cx_fld
 *                         （列集合/中文名/类型/顺序/必填全部来自库，与库配置恰好一致）；
 *                         必填用 validateRequired，提交用 toCols；仅保留「加工批次/原料批次号」
 *                         运行时选项注册与「编辑态批次号只读」两处必要覆盖
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/04     毛健康      修复新增保存未校验接口返回值：保存失败时不再提示「保存成功」
 */

// 引入接口注册
import '../../http/LedgerEdit.js'
// 下拉选项注册工具：底层 cx2-fld 只按 (tabname, colname) 取字典，页面传的 options 会被重置
import { registerFldValues } from '../../utils/CxFldValue.js'
// 表单字段「数据库驱动」工具：字段集合与配置一律读 cx_fld，必填校验/提交转型同源
import {
  queryFormFields,
  buildAttMap,
  toFormValues,
  toCols,
  validateRequired,
  toastRequired
} from '../../utils/DbFields.js'

/** 生产台账表名（cx_fld 字段配置、cx_fldvalue 字典均以该表为主键） */
const TABNAME = 'proc_production_ledger'
/** 运行时选项（加工批次 / 原料批次号）注册用的页面级字典表名 */
const LEDGER_FORM_TAB = 'ledger_edit_form'

export default
{
  name: 'LedgerEdit',

  data()
  {
    return {
      isEdit: false,
      recordId: '',
      formMode: 7,
      // 生产台账表实体（cx_entity：proc_production_ledger = 301/10），
      // 交给 cx2-form 后图片/附件按真实实体入库
      major: 301,
      minor: 10,
      // 表单数据：键为 proc_production_ledger 的库列名，字段集合由 cx_fld 决定（buildFields 时填充）
      attMap: {},
      fldList: [],
      // 字段配置和回填数据都就绪后再挂载 cx2-form：否则控件会按空值初始化，编辑态显示全空
      formReady: false,
      hintTextMap: {
        batch_no: '如 CP-20260907-001',
        spec: '如 1kg / 袋'
      },
      isSubmitting: false
    }
  },

  /**
   * 页面加载：解析路由参数并初始化字段配置
   * @param {Object} options - 路由传参对象
   */
  onLoad(options)
  {
    if (options && options.id)
    {
      this.isEdit = true
      this.recordId = decodeURIComponent(options.id)
      this.formMode = 5
    }
    else
    {
      this.isEdit = false
      this.formMode = 7
      this.genBatchNo()
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 新增模式自动生成产品批次号：CP-YYYYMMDD
     */
    genBatchNo()
    {
      const now = new Date()
      const ymd = now.getFullYear()
        + String(now.getMonth() + 1).padStart(2, '0')
        + String(now.getDate()).padStart(2, '0')
      this.attMap.batch_no = `CP-${ymd}`
    },

    /**
     * 构建字段配置（编辑模式自动回填）
     * 字段集合与配置一律取自 cx_fld 的 proc_production_ledger 配置：
     *   batch_no 产品批次号 / processing_batch_id 加工批次 / material_batch_id 原料批次号 /
     *   product_type 产品类型 / production_date 生产日期 / status 生产状态 / qc_status 质检状态 / spec 规格。
     * 产品类型/生产状态/质检状态 库中已有字典，字段带上 tabname 即自动取；
     * 加工批次与原料批次号是运行时列表（库中无字典），注册后把字段指向页面级虚拟表名：
     *   加工批次用下拉；原料批次号库列可存多个批次（逗号分隔）故用多选、分隔符指定为逗号；
     * 编辑态产品批次号是记录标识，置为只读。
     */
    async buildFields()
    {
      this.formReady = false
      const batchOptions = await uni.$g.api.getLedgerBatchOptions()
      registerFldValues(LEDGER_FORM_TAB, 'processing_batch_id', batchOptions)
      // 原料批次：库列可存多个批次（逗号分隔），故用多选；选项取 proc_raw_material_ledger
      const matOptions = await uni.$g.api.getLedgerMaterialBatchOptions()
      registerFldValues(LEDGER_FORM_TAB, 'material_batch_id', matOptions)

      this.fldList = await queryFormFields(TABNAME, {
        patch: (fld) =>
        {
          if (fld.colname === 'processing_batch_id')
          {
            fld.tabname = LEDGER_FORM_TAB
            fld.disptype = uni.cxapp.CxConst.DISP_LIST
          }
          else if (fld.colname === 'material_batch_id')
          {
            fld.tabname = LEDGER_FORM_TAB
            // 该列可关联多个原料批次（库里就是逗号分隔），故用多选；
            // params.ms.separator 指定用逗号，与库中存量数据一致（组件默认分隔符是 ':@:'）
            fld.disptype = uni.cxapp.CxConst.DISP_MULTISEL
            fld.params = { ms: { separator: ',' } }
          }
          else if (fld.colname === 'batch_no' && this.isEdit)
          {
            // 产品批次号是记录标识，编辑态不可改
            fld.editable = 0
          }
          return fld
        }
      })

      if (this.isEdit)
      {
        // 编辑模式：按 id 加载记录回填
        await this.loadRecord()
      }
      else
      {
        // 新增模式：按字段配置生成空表单（值取库默认值），并保留 onLoad 生成的批次号
        this.attMap = Object.assign(buildAttMap(this.fldList), this.attMap)
      }
      this.formReady = true
    },

    /**
     * 编辑模式下按 id 加载生产台账记录回填（只取字段配置里的真实列，按库配置格式化）
     */
    async loadRecord()
    {
      const record = await uni.$g.api.getLedgerById(this.recordId)
      if (!record)
      {
        uni.showToast({ title: '记录不存在', icon: 'none' })
        this.attMap = {}
        return
      }
      // 带上主键：cx2-form 的文件控制器按 attMap.id 关联记录（编辑态图片查询/上传入库）
      this.attMap = Object.assign({ id: record.id }, toFormValues(record, this.fldList))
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
     * 校验必填字段（必填一律跟 cx_fld.nullable 对齐）
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const miss = validateRequired(this.fldList, this.attMap)
      if (miss)
      {
        toastRequired(miss)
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
      // 提交数据：按库字段配置转型（键即库列名，非表单字段会被丢弃）
      // attMap.id 只用于 cx2-form 文件控制器关联记录，不是业务列，提交前剔除
      const formValues = Object.assign({}, this.attMap)
      delete formValues.id
      const data = toCols(formValues, this.fldList, { clearEmpty: true })

      let success = true
      try
      {
        if (this.isEdit)
        {
          const ret = await uni.$g.api.updateLedger(this.recordId, data)
          success = !!ret
        }
        else
        {
          const ret = await uni.$g.api.addLedger(data)
          success = !!ret
          // 新增记录拿到主键后，把表单里已上传的临时图片/附件补存到媒体表
          const form = this.$refs.form
          if (success && form && typeof form.afterCommit === 'function')
          {
            await form.afterCommit(ret || {})
          }
        }
      }
      catch (e)
      {
        success = false
        console.error('保存生产台账失败:', e)
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '保存成功', icon: 'success' })
        // 通知列表页刷新数据
        uni.$emit('refresh-ledger-list')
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
