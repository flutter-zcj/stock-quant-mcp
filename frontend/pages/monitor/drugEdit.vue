<style lang="scss" scoped>
.drug-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.batch-val { font-weight: 600; color: #2a2e37; }
.fld-unit { font-size: 26rpx; color: #8c8c8c; }
</style>

<template>
  <view class="drug-edit-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题 + 保存（全局类） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">{{ isEdit ? '编辑用药记录' : '新增用药记录' }}</view>
      <view class="ds-nav-right" @click="handleSave">保存</view>
    </view>

    <!-- 表单内容区（还原原型分组「用药信息」） -->
    <view class="content-wrapper">
      <view class="ds-grp-title">用药信息</view>
      <view class="ds-card pad form-card">
        <cx2-form
          :mode="formMode"
          :attMap="attMap"
          :fldList="formList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        >
          <!-- 批次字段：只读且加粗强调展示 -->
          <template #value="{ fld }">
            <text class="batch-val" v-if="fld.colname === 'batch_no_disp'">{{ attMap.batch_no_disp }}</text>
          </template>

          <!-- 用量字段后置插入：单位后缀 g/mL -->
          <template #field-append="{ fld }">
            <text class="fld-unit" v-if="fld.colname === 'dose'">g/mL</text>
          </template>
        </cx2-form>
      </view>

      <!-- 留痕提示条（全局设计系统类） -->
      <view class="ds-warnline info">
        <text>📜</text>
        <text>修改将在用药记录留痕，记录操作人 / 原值 / 新值</text>
      </view>
    </view>

    <!-- 底部操作栏：保存（全局类） -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>保存修改</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：drugEdit
 * 功能说明：用药记录编辑页（新增/编辑共用一个表单），100%还原原型 用药记录编辑.html。
 *           表单通过 cx2-form/cx2-fld 渲染，按原型「用药信息」分组顺序还原字段，
 *           批次只读加粗展示、用法为下拉选项、用量带 g/mL 单位后缀。
 *           编辑模式按 url 参数 id 回填用药记录；提交前做必填校验（用药时间/药品名称/用量/用法），
 *           保存时调用 uni.$g.api 的对应接口，成功返回上一页并 emit 刷新。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Boolean} isEdit - 是否编辑模式（url 带 id 时为 true）
 * @prop {String}  drugId - 编辑模式下的用药记录 id
 * @prop {Number}  formMode - 表单模式（5-编辑，7-新增）
 * @prop {Object}  attMap - 表单数据对象（键为 aqu_medication_record 的真实列名，由字段配置生成）
 * @prop {Array}   formList - 字段配置列表（来自 cx_fld）
 * @prop {Object}  hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由参数并初始化表单
 * @event buildFields - 取数据库字段配置（cx_fld）并构建字段配置
 * @event loadRecord - 编辑模式下按 id 加载用药记录回填
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSave - 表单校验并执行保存
 * @event validateForm - 按字段配置（cx_fld.nullable=0）校验必填字段
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 * @slot value - 自定义字段值渲染（批次只读加粗）
 * @slot field-append - 在字段后插入单位后缀
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/12     毛健康      数据源改真实实体 aqu_medication_record(201/10)；「用法」在表中无对应列，去掉
 * 2026/10/13     毛健康      字段全部改用数据库真实列名（batch_no_disp/medication_time/drug_name/
 *                         dose/operator/remark）；新增记录由 DrugAdd.js 的 addDrug 提供，故额外 import
 * 2026/10/14     毛健康      必填与库配置对齐：施药人员 operator 在 cx_fld 中必填（nullable=0），
 *                         页面 nullable 由 1 改为 0
 * 2026/10/14     毛健康      字段配置改为「数据库驱动」：字段集合 / 中文名 / 显示类型 / 顺序 / 必填 /
 *                         可编辑 / 默认值全部取自 cx_fld（utils/DbFields.js），页面不再手写字段表；
 *                         回填与提交按字段配置转换（toFormValues / toCols），必填校验走 validateRequired
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口真实数据注册（触发 uni.$g.api 注册）
import '../../http/DrugEdit.js'
// 新增记录（无 id 进入时）由 DrugAdd.js 统一提供 addDrug，避免两文件同名注册互相覆盖
import '../../http/DrugAdd.js'
import { queryFormFields, buildAttMap, toFormValues, toCols, validateRequired, toastRequired } from '../../utils/DbFields.js'

/** 用药记录表名（字段配置、字典都以该表名为主键） */
const TABNAME = 'aqu_medication_record'

export default
{
  name: 'drugEdit',

  data()
  {
    return {
      isEdit: false,
      drugId: '',
      formMode: 7,
      // 表单值：键即 aqu_medication_record 的真实列名，由字段配置（cx_fld）生成
      attMap: {},
      formList: [],
      hintTextMap: {
        drug_name: '如 生石灰',
        dose: '如 500',
        operator: '如 李大海',
        remark: '休药期 / 用药说明（选填）'
      },
      isSubmitting: false
    }
  },

  /**
   * 页面加载：解析路由参数并初始化表单
   * @param {Object} options - 路由传参对象
   */
  onLoad(options)
  {
    // 从用药记录详情/列表跳转时，编辑带 id 进入回填
    if (options && options.id)
    {
      this.isEdit = true
      this.drugId = decodeURIComponent(options.id)
      this.formMode = 5
    }
    else
    {
      this.isEdit = false
      this.formMode = 7
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 构建「用药信息」字段配置
     * 字段集合 / 中文名 / 显示类型 / 顺序 / 是否必填 / 是否可编辑 / 默认值一律来自数据库字段配置表
     * cx_fld（utils/DbFields.js），页面不再手写字段表；下拉选项由 cx2-fld 按 (tabname, colname)
     * 自动取 cx_fldvalue 字典（病害类型等库中已有字典，页面无需注册）。
     */
    async buildFields()
    {
      this.formList = await queryFormFields(TABNAME)

      if (this.isEdit)
      {
        // 编辑模式：按 id 加载记录回填
        await this.loadRecord()
      }
      else
      {
        // 新增模式：库默认值打底
        this.attMap = buildAttMap(this.formList)
      }
    },

    /**
     * 编辑模式下按 id 加载用药记录回填
     * 回填列即字段配置里的列（cx_fld），值按库配置格式化
     */
    async loadRecord()
    {
      const record = await uni.$g.api.getDrugById(this.drugId)
      if (record)
      {
        this.attMap = Object.assign({}, toFormValues(record, this.formList))
      }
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
     * 校验必填字段（必填一律按字段配置 cx_fld.nullable=0 且可编辑判定，页面不再写死）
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
      // 提交数据：按字段配置（cx_fld）产出「键即 aqu_medication_record 真实列名」的对象
      const data = toCols(this.attMap, this.formList)

      let success = true
      try
      {
        if (this.isEdit)
        {
          const ret = await uni.$g.api.updateDrug(this.drugId, data)
          success = !!ret
        }
        else
        {
          await uni.$g.api.addDrug(data)
        }
      }
      catch (e)
      {
        success = false
        console.error('保存用药记录失败:', e)
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '保存成功', icon: 'success' })
        // 通知用药记录详情/列表页刷新数据
        uni.$emit('refresh-drug-record')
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
