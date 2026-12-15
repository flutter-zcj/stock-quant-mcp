<style lang="scss" scoped>
.facility-reg-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.fac-nav-back { font-weight: 400; }
.fac-reg-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.fac-reg-card { padding: 8rpx 8rpx 8rpx 16rpx; }
.fac-fl-unit { font-size: 26rpx; color: #8c8c8c; }
</style>

<template>
  <view class="facility-reg-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题（登记动作由底部按钮承载） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack"><text class="fac-nav-back">‹</text></view>
      <text class="ds-nav-title">登记养殖设施</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 🚀 设施信息表单区 -->
    <view class="fac-reg-content">
      <view class="ds-grp-title">设施信息</view>

      <view class="ds-card pad fac-reg-card">
        <cx2-form
          :mode="formMode"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        >
          <!-- 字段后置插入：面积单位后缀 -->
          <template #field-append="{ fld }">
            <text class="fac-fl-unit" v-if="fld.colname === 'area'">㎡</text>
          </template>
        </cx2-form>
      </view>
    </view>

    <!-- 🚀 底部操作栏：保存登记 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @tap="handleSave">
        <text>保存登记</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：FacilityReg
 * 功能说明：大蚝产业基础信息平台移动端「养殖设施登记」页（新增表单页），100%还原原型 养殖设施登记.html。
 *           顶部蓝渐变导航 + 「设施信息」表单卡片，表单通过 cx2-form/cx2-fld 渲染。
 *
 *           字段口径（重要）：表单字段**全部由数据库字段配置驱动**——
 *           由 uni.$g.api.getFacilityFormFields(false) 从 cx_fld（99/5）取 aqu_facility_structure 的
 *           真实字段（列名/中文名/展示类型/顺序/是否必填/默认值都按库配置），页面不再硬编码字段表，
 *           也不额外补充库里没有的字段；仅「所属养殖场」按业务特殊处理为可选下拉（选项来自 aqu_farm）。
 *           下拉选项与默认值同样来自库：设施类型/材质/使用状态取 cx_fldvalue 字典，
 *           默认值取 cx_fld.defval（如使用状态 0、投放/安装时间 {today}）。
 *           必填校验按库配置的 nullable 判定。
 *
 *           提交时把表单值交给 uni.$g.api.addFacility（接口层只写数据库真实列，
 *           并按所属养殖场补 farm_id / sea_area_name），成功后返回上页。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number} formMode - 表单模式（7-新增）
 * @prop {Object} attMap - 表单数据对象（键为数据库真实列，由字段配置生成）
 * @prop {Array} fldList - 表单字段配置列表（来自 cx_fld）
 * @prop {Object} hintTextMap - 字段提示文字映射
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，加载字段配置与下拉选项
 * @event loadForm - 取字段配置/空表单/养殖场选项并初始化表单
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event validateForm - 按库配置的必填（nullable=0）校验
 * @event handleSave - 校验并执行保存登记
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 * @slot field-append - 在字段后插入面积单位后缀（㎡）
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原养殖设施登记页
 * 2026/10/13     毛健康      「所属养殖场」由文本框改为下拉：选项取 aqu_farm.farm_name（当前养殖场在前），
 *                         默认选中首页的当前养殖场；设施类型/状态仍走 cx_fldvalue 字典
 * 2026/10/13     毛健康      字段全部改用数据库真实列名（facility_no/facility_type/spec_size/area/
 *                         farm_name/use_status），去掉无对应列的 remark
 * 2026/10/13     毛健康      表单字段改为完全由 cx_fld 驱动（页面删掉硬编码字段表），
 *                         必填校验按库配置 nullable、默认值按库配置 defval；
 *                         保存结果按接口返回值判定，修复接口返回 null 仍提示「登记成功」
 * 2026/10/13     毛健康      所属养殖场变更时把该场海域透传到只读的「所属海域」（与 PC 端口径一致）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 设施登记数据接口（字段配置 / 养殖场选项 / 新增设施的唯一提供方）
import '../../http/FacilityReg.js'
// 下拉选项注册工具：底层 cx2-fld 只按 (tabname, colname) 取字典，页面传的 options 会被重置
import { registerFldValues } from '../../utils/CxFldValue.js'
// 「所属养殖场」选项挂在页面级字典表名上；空表单按库配置的默认值生成
import { buildFacilityAttMap, FACILITY_FARM_DICT_TAB } from '../../utils/FacilityFields.js'

export default
{
  name: 'FacilityReg',

  data()
  {
    return {
      formMode: 7,
      // 键为数据库真实列，由字段配置生成（见 loadForm）
      attMap: {},
      fldList: [],
      // 所属养殖场下拉选项（含 farm_id / sea_area_name，用于海域透传）
      farmOptions: [],
      hintTextMap: {
        facility_no: '如 FP-QZ01-007',
        spec_size: '如 6m×4m',
        area: '如 24'
      },
      isSubmitting: false
    }
  },

  /**
   * 页面加载：加载字段配置与下拉选项
   */
  onLoad()
  {
    this.loadForm()
  },

  methods:
  {
    /**
     * 加载表单字段配置、空表单与「所属养殖场」选项
     * 字段与下拉选项都由数据库驱动：
     *   - 字段：cx_fld（99/5）中 aqu_facility_structure 已配置的字段（disporder>0）；
     *   - 设施类型/材质/使用状态：cx_fldvalue 字典，cx2-fld 按字段自带的 tabname+colname 自动取；
     *   - 所属养殖场：选项来自 aqu_farm，需注册到页面级字典表名后再给字段用。
     */
    async loadForm()
    {
      const fields = await uni.$g.api.getFacilityFormFields(false)
      this.fldList = fields
      // 空表单键=数据库真实列，值取库配置的默认值
      this.attMap = buildFacilityAttMap(fields)

      // 所属养殖场：下拉选择 aqu_farm.farm_name，默认取首页选中的当前养殖场
      const farmOptions = await uni.$g.api.getFacilityFarmOptions()
      this.farmOptions = farmOptions
      registerFldValues(FACILITY_FARM_DICT_TAB, 'farm_name', farmOptions)
      const cur = uni.getStorageSync('currentFarm')
      if (cur && cur.name)
      {
        this.attMap.farm_name = cur.name
        const hit = farmOptions.find((o) => o.value === cur.name)
        if (hit)
        {
          this.attMap.sea_area_name = hit.sea_area_name || ''
        }
      }
    },

    /**
     * 同步 cx2-form 字段变化到本地
     * 特殊处理：「所属养殖场」变更时把所选养殖场的海域透传到「所属海域」
     * （所属海域在库配置里是只读列，移动端只作展示，与 PC 端“海域经 farm 透传”一致）
     * @param {Object} attMap - cx2-form 返回的表单数据
     * @param {String} colName - 触发变化的字段名
     */
    onFieldChange(attMap, colName)
    {
      Object.assign(this.attMap, attMap)
      if (colName === 'farm_name')
      {
        const hit = this.farmOptions.find((o) => o.value === this.attMap.farm_name)
        this.attMap.sea_area_name = hit ? (hit.sea_area_name || '') : ''
      }
    },

    /**
     * 按库配置的必填（nullable=0）校验表单
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const miss = (this.fldList || []).find((fld) =>
      {
        const v = this.attMap[fld.colname]
        return fld.nullable === 0 && (v === null || v === undefined || String(v).trim() === '')
      })
      if (miss)
      {
        uni.showToast({ title: miss.namec + '不能为空', icon: 'none' })
        return false
      }
      return true
    },

    /**
     * 表单校验并执行保存登记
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
      let success = false
      try
      {
        // 提交值键即数据库真实列；接口层会剔除库里没有的键并补 farm_id/sea_area_name
        const ret = await uni.$g.api.addFacility(this.attMap)
        success = !!ret
      }
      catch (e)
      {
        console.error('登记养殖设施失败:', e)
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '登记成功', icon: 'success' })
        // 通知列表页刷新
        uni.$emit('refresh-facility-list')
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 800)
      }
      else
      {
        uni.showToast({ title: '登记失败，请重试', icon: 'none' })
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
