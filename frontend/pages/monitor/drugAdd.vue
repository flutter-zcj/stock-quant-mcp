<style lang="scss" scoped>
.drug-add-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.content-wrapper ::v-deep .uni-select--disabled { height: auto; min-height: 70rpx; background: #f7f9fc; }
.content-wrapper ::v-deep .uni-select--disabled .uni-icons { visibility: hidden; }
.content-wrapper ::v-deep .uni-select--disabled .uni-select__input-text { overflow: visible; white-space: normal; text-overflow: clip; word-break: break-all; }
</style>

<template>
  <view class="drug-add-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 + 提交 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">新增用药记录</view>
      <view class="ds-nav-right" @click="handleSave">提交</view>
    </view>

    <!-- 🚀 表单内容区（还原原型「用药信息」分组与全部字段） -->
    <view class="content-wrapper">
      <view class="ds-grp-title">用药信息</view>
      <view class="ds-card pad form-card">
        <cx2-form
          ref="formRef"
          :mode="formMode"
          :attMap="attMap"
          :fldList="formList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
      </view>
    </view>

    <!-- 🚀 底部操作栏：提交记录 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>提交记录</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：drugAdd
 * 功能说明：新增用药记录录入表单页，100%还原原型 新增用药记录.html 的「用药信息」分组与全部字段。
 *           通过 url 参数 batch 预填当前批次（从生产数据采集页进入），**关联批次为只读展示、页内不可改**；
 *           字段用 cx2-form/cx2-fld 渲染，提交前做必填校验，调用 uni.$g.api.addDrug 保存，
 *           成功后返回上一页并 emit 刷新用药记录列表。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} batchParam - 入口传入的批次号（onLoad 从 ?batch 读取，只读带入「关联批次」字段）
 * @prop {Number} formMode - 表单模式（7-新增）
 * @prop {Object} attMap - 表单数据对象（键为 aqu_medication_record 的真实列名，由字段配置生成）
 * @prop {Array} formList - 「用药信息」字段配置列表（来自 cx_fld；可选可编辑性以库配置为准）
 * @prop {Object} hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由参数并加载下拉选项、构建字段配置
 * @event buildFields - 取数据库字段配置（cx_fld）并注册批次下拉选项
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event validateForm - 按字段配置（cx_fld.nullable=0）校验必填字段
 * @event handleSave - 表单校验并执行提交
 * @event handleBack - 返回上一页
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/12     毛健康      数据源改真实实体：批次/药品/病害下拉取库（aqu_culture_batch/aqu_medication_record + cx_fldvalue 字典）
 * 2026/10/13     毛健康      字段全部改用数据库真实列名（batch_no_disp/medication_time/pond_area/
 *                         drug_name/dose/disease_type/prescriber/withdrawal_period/remark）；
 *                         新增：关联批次改为只读（editable=0）——批次在进入本页前已选定并随
 *                         url 参数 batch 带入，表单内不允许改动，避免记录挂到别的批次上
 * 2026/10/14     毛健康      必填与库配置对齐：关联批次 batch_no_disp 在 cx_fld 中可空
 *                         （nullable=1），故字段 nullable 由 0 改为 1，validateForm 同时去掉
 *                         「请选择关联批次」的写死校验——批次本就由上游锁定，不再作为必填拦截
 * 2026/10/14     毛健康      字段配置改为「数据库驱动」：字段集合 / 中文名 / 显示类型 / 顺序 / 必填 /
 *                         可编辑 / 默认值全部取自 cx_fld（utils/DbFields.js），页面不再手写字段表；
 *                         药品名称按库配置为文本（本表无药品字典），病害类型仍走库字典；
 *                         必填校验统一走 validateRequired(formList, attMap)
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      修复新增保存未校验接口返回值：保存失败时不再提示「保存成功」
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口真实数据注册
import '../../http/DrugAdd.js'
// 下拉选项注册工具：底层 cx2-fld 只按 (tabname, colname) 取字典，页面传的 options 会被重置
import { registerFldValues } from '../../utils/CxFldValue.js'
import { queryFormFields, buildAttMap, toCols, validateRequired, toastRequired } from '../../utils/DbFields.js'

/** 用药记录表名（字段配置、字典都以该表名为主键） */
const TABNAME = 'aqu_medication_record'

/** 运行时选项（批次）注册用的页面级字典表名 */
const DRUG_FORM_TAB = 'drug_add_form'

export default
{
  name: 'drugAdd',

  data()
  {
    return {
      batchParam: '',
      formMode: 7,
      // 表单值：键即 aqu_medication_record 的真实列名，由字段配置（cx_fld）生成
      attMap: {},
      formList: [],
      hintTextMap: {
        pond_area: '如 1号蚝排A区',
        drug_name: '如 聚维酮碘',
        dose: '如 5 mg/L',
        prescriber: '如 张兽医'
      },
      isSubmitting: false
    }
  },

  /**
   * 页面加载：解析路由参数并初始化表单
   * @param {Object} options - 路由传参对象（batch 批次号）
   */
  onLoad(options)
  {
    // 从养殖/用药入口跳转时带 batch 预填当前批次
    if (options && options.batch)
    {
      this.batchParam = decodeURIComponent(options.batch)
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 构建字段配置
     * 字段集合 / 中文名 / 显示类型 / 顺序 / 是否必填 / 是否可编辑 / 默认值一律来自数据库字段配置表
     * cx_fld（utils/DbFields.js）；下拉选项由 cx2-fld 按 (tabname, colname) 自动取 cx_fldvalue 字典
     * （病害类型库中已有字典，页面无需注册；药品名称库配为文本，故不再做药名下拉）。
     *
     * 唯一覆盖：「关联批次」batch_no_disp —— 选项是运行时查出来的批次列表（库中无字典），
     * 且要展示成「批次号 · 品种（阶段）」，故注册到页面级字典表名后按下拉渲染；
     * 可编辑性仍按库配置（editable=0，进入本页前批次已锁定），提交值仍是纯批次号。
     */
    async buildFields()
    {
      const batchOptions = await uni.$g.api.getDrugBatchOptions()
      registerFldValues(DRUG_FORM_TAB, 'batch_no_disp', batchOptions)

      this.formList = await queryFormFields(TABNAME, {
        patch: function (fld)
        {
          if (fld.colname === 'batch_no_disp')
          {
            fld.tabname = DRUG_FORM_TAB
            fld.disptype = uni.cxapp.CxConst.DISP_LIST
          }
          return fld
        }
      })

      // 表单值：库默认值打底（用药时间 defval={today}），入口批次覆盖「关联批次」
      this.attMap = Object.assign(buildAttMap(this.formList), { batch_no_disp: this.batchParam || '' })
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
     * 校验必填字段
     * 必填一律按字段配置（cx_fld.nullable=0 且可编辑）判定，页面不再写死
     * 关联批次库配为可空且只读，不参与必填校验
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const miss = validateRequired(this.formList, this.attMap)
      if (miss)
      {
        toastRequired(miss)
        return false
      }
      return true
    },

    /**
     * 表单校验并执行提交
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
      // 提交数据：按字段配置（cx_fld）产出「键即 aqu_medication_record 真实列名」的对象，
      // 值按库配置转型（isnum→数字、日期→YYYY-MM-DD）
      const data = toCols(this.attMap, this.formList)

      let success = true
      try
      {
        const ret = await uni.$g.api.addDrug(data)
        success = !!ret
      }
      catch (e)
      {
        success = false
        console.error('提交用药记录失败:', e)
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '提交成功', icon: 'success' })
        // 通知用药记录列表页刷新数据
        uni.$emit('refresh-drug-list')
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 800)
      }
      else
      {
        uni.showToast({ title: '提交失败，请重试', icon: 'none' })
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
