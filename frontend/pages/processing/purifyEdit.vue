<style lang="scss" scoped>
.purify-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.form-card { overflow: visible; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.fld-unit { font-size: 26rpx; color: #8c8c8c; }
</style>

<template>
  <view class="purify-edit-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">{{ isEdit ? '编辑净化记录' : '新增净化记录' }}</view>
      <view class="ds-nav-right" @click="handleSave">保存</view>
    </view>

    <!-- 🚀 表单内容区（还原原型“净化参数”分组） -->
    <view class="content-wrapper">
      <view class="ds-grp-title">净化参数</view>
      <view class="ds-card pad form-card">
        <cx2-form
          :mode="formMode"
          :attMap="attMap"
          :fldList="formList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        >
          <!-- 字段后置插入：展示单位后缀 / 时长自动计算提示 -->
          <template #field-append="{ fld }">
            <text class="fld-unit" v-if="fld.colname === 'salinity'">‰</text>
            <text class="fld-unit" v-else-if="fld.colname === 'water_temp'">℃</text>
            <text class="fld-unit" v-else-if="fld.colname === 'end_time'">时长自动计算</text>
          </template>
        </cx2-form>
      </view>
    </view>

    <!-- 🚀 底部操作栏：保存 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>{{ isEdit ? '保存修改' : '保存净化' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：purifyEdit
 * 功能说明：净化记录编辑页（新增/编辑共用一个表单），100%还原原型 净化记录编辑.html。
 *           新增模式下展示空白表单，编辑模式下按 url 参数 id 回填净化记录。
 *           表单通过 cx2-form/cx2-fld 渲染，**字段集合与全部配置（中文名/显示类型/顺序/必填）
 *           一律取自数据库字段配置表 cx_fld 的 proc_step_purification 配置**（经 utils/DbFields.js），
 *           页面不再手写字段表、不再写死必填（要增减字段或改必填，改库配置即可）。
 *           仅「加工批次号」是运行时查出来的选项（cx_fldvalue 里没有），页面注册到页面级虚拟表名后渲染下拉。
 *           PH 值校验 0~14、盐度 > 0、水温 ≥ 0 属页面业务规则；结束时间展示"时长自动计算"提示。
 *           提交前做必填校验，保存时调用 uni.$g.api 的对应接口，成功返回列表页并 emit 刷新。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Boolean} isEdit - 是否编辑模式（url 带 id 时为 true）
 * @prop {String}  purifyId - 编辑模式下的净化记录 id
 * @prop {String}  incomingBatch - 批次选择页带入的加工批次（新增模式预填「关联批次」）
 * @prop {Number}  formMode - 表单模式（5-编辑，7-新增）
 * @prop {Object}  attMap   - 表单数据对象（键为 proc_step_purification 的库列名，字段集合由 cx_fld 配置决定）
 * @prop {Array}   formList - 「净化参数」字段配置列表
 * @prop {Object}  hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析路由参数并初始化表单
 * @event buildFields - 加载关联批次下拉选项并构建字段配置
 * @event loadRecord - 编辑模式下按 id 加载净化记录回填
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSave - 表单校验并执行保存
 * @event validateForm - 校验必填字段与业务规则
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 * @slot field-append - 在字段后插入单位后缀 / 时长自动计算提示
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/12     毛健康      新增模式下支持 url 参数 batch 预填关联批次（由批次选择页带入）
 * 2026/10/13     毛健康      字段全部改用数据库真实列名（batch_id/purification_method/start_time/
 *                         end_time/water_temp/salinity/ph_value/operator/remark）；
 *                         净化方式不再用 aliasFldValues 别名，字段名与库列一致后由 tabname 直接取字典
 * 2026/10/13     毛健康      卡片 overflow 改 visible，修复下拉弹层被卡片裁切
 * 2026/10/14     毛健康      必填与库配置对齐：备注 remark 在 cx_fld 中可空（nullable=1），
 *                         页面 nullable 由 0 改为 1
 * 2026/10/14     毛健康      字段集合与全部配置改为「数据库驱动」：删除页面写死的 9 字段表与 9 条
 *                         必填校验，改由 utils/DbFields.js 的 queryFormFields 读 cx_fld
 *                         （column 集合/中文名/类型/顺序/必填全部来自库），必填用 validateRequired；
 *                         提交用 toCols 按库配置转型；仅保留「加工批次号」运行时下拉选项注册
 *                         与 PH/盐度/水温三条取值范围业务规则
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/05     毛健康      保存时显式置 completion_status=已完成（该列 disporder=0 会被 toCols 丢弃，
 *                         原实现新增/编辑后记录一直停留「待录入」，导致后续环节批次清单查不到该批次）；
 *                         新增模式按关联批次自动带入原料批次号
 */

// 引入接口 mock 注册
import '../../http/PurifyEdit.js'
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
// 环节完成状态字典值：保存后统一置「已完成」，后续环节据此流转
import { STATUS_DONE } from '../../utils/ProcessStep.js'

/** 净化环节表名（cx_fld 字段配置、cx_fldvalue 字典均以该表为主键） */
const TABNAME = 'proc_step_purification'
/** 运行时选项（加工批次号）注册用的页面级字典表名 */
const PURIFY_FORM_TAB = 'purify_edit_form'

export default
{
  name: 'purifyEdit',

  data()
  {
    return {
      isEdit: false,
      purifyId: '',
      // 批次选择页带入的加工批次（新增模式下预填「关联批次」）
      incomingBatch: '',
      formMode: 7,
      // 表单数据：键为 proc_step_purification 的库列名，字段集合由 cx_fld 决定（buildFields 时填充）
      attMap: {},
      formList: [],
      hintTextMap: {
        remark: '循环水式净化，换水时间等'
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
    // 从净化记录列表页跳转时，编辑带 id 进入回填
    if (options && options.id)
    {
      this.isEdit = true
      this.purifyId = decodeURIComponent(options.id)
      this.formMode = 5
    }
    else
    {
      this.isEdit = false
      this.formMode = 7
      // 批次选择页带入 batch 时预填「关联批次」
      if (options && options.batch)
      {
        this.incomingBatch = decodeURIComponent(options.batch)
        this.attMap.batch_id = this.incomingBatch
      }
    }
    this.buildFields()
  },

  methods:
  {
    /**
     * 构建「净化参数」字段配置
     * 字段集合与全部配置（中文名/显示类型/顺序/必填）**一律取自 cx_fld 的 proc_step_purification 配置**：
     *   batch_id 加工批次号 / material_batch_id 原料批次号 / purification_method 净化方式 /
     *   start_time 净化开始时间 / end_time 净化结束时间 / water_temp 水温(℃) / salinity 海水盐度(‰) /
     *   ph_value PH值 / operator 操作人 / remark 备注。
     * 库中 disporder=0 的列（completion_status/created_at）不进表单，无需页面声明。
     * 加工批次号是运行时查出来的列表（库中无字典），需先注册进字典缓存再把该字段指向虚拟表名；
     * 其余下拉（如净化方式）库中已有字典，字段带上 tabname 即可自动取。
     */
    async buildFields()
    {
      let batchOptions = await uni.$g.api.getPurifyBatches()

      // 批次选择页带入的批次若不在下拉选项中，补一条，避免表单显示为空
      if (this.incomingBatch && !batchOptions.some((o) => o.value === this.incomingBatch))
      {
        batchOptions = [{ value: this.incomingBatch, text: this.incomingBatch }].concat(batchOptions)
      }
      registerFldValues(PURIFY_FORM_TAB, 'batch_id', batchOptions)

      this.formList = await queryFormFields(TABNAME, {
        patch: (fld) =>
        {
          // 加工批次号：选项来自运行时查询，指向页面级虚拟表名并渲染为下拉（不改字段集合与必填）
          if (fld.colname === 'batch_id')
          {
            fld.tabname = PURIFY_FORM_TAB
            fld.disptype = uni.cxapp.CxConst.DISP_LIST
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
        // 新增模式：按字段配置生成空表单（值取库默认值），并保留 onLoad 预填的批次
        this.attMap = Object.assign(buildAttMap(this.formList), this.attMap)
        // 原料批次号随关联批次自动带入（与加工环节录入页口径一致，避免手填 RM-* 批次号）
        if (this.incomingBatch && this.formList.some(function (f) { return f.colname === 'material_batch_id' }))
        {
          const info = await uni.$g.api.getPurifyBatchInfo(this.incomingBatch)
          if (info)
          {
            this.attMap.batch_id = info.batch_id || this.incomingBatch
            this.attMap.material_batch_id = info.material_batch_id || ''
          }
        }
      }
    },

    /**
     * 编辑模式下按 id 加载净化记录回填（只取字段配置里的真实列，按库配置格式化）
     */
    async loadRecord()
    {
      const record = await uni.$g.api.getPurifyById(this.purifyId)
      this.attMap = Object.assign({}, toFormValues(record, this.formList))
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
     * 校验必填字段与业务规则
     * 必填一律跟 cx_fld.nullable 对齐（validateRequired）；PH/盐度/水温的取值范围为页面业务规则
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const d = this.attMap
      const miss = validateRequired(this.formList, d)
      if (miss)
      {
        toastRequired(miss)
        return false
      }
      const ph = parseFloat(d.ph_value)
      if (isNaN(ph) || ph < 0 || ph > 14)
      {
        uni.showToast({ title: '请填写正确的 PH 值', icon: 'none' })
        return false
      }
      const sal = parseFloat(d.salinity)
      if (isNaN(sal) || sal <= 0)
      {
        uni.showToast({ title: '请填写海水盐度', icon: 'none' })
        return false
      }
      const temp = parseFloat(d.water_temp)
      if (isNaN(temp) || temp < 0)
      {
        uni.showToast({ title: '请填写水温', icon: 'none' })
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
      // 提交数据：按库字段配置转型（键即库列名，非表单字段会被丢弃；编辑态可空列清空置 null）
      const data = toCols(this.attMap, this.formList, { clearEmpty: true })
      // 保存即视为本环节录入完成：completion_status 在 cx_fld 中 disporder=0、不进表单，
      // toCols 会丢弃该列，这里显式置「已完成」，与加工环节录入页口径一致，
      // 否则记录停留「待录入」，后续环节（速冻等）的批次清单会因前置未完成而查不到该批次
      data.completion_status = STATUS_DONE

      let success = true
      try
      {
        if (this.isEdit)
        {
          const ret = await uni.$g.api.updatePurify(this.purifyId, data)
          success = !!ret
        }
        else
        {
          await uni.$g.api.addPurify(data)
        }
      }
      catch (e)
      {
        success = false
        console.error('保存净化记录失败:', e)
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '保存成功', icon: 'success' })
        // 通知净化记录列表页刷新数据
        uni.$emit('refresh-purify')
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
