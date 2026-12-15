<style lang="scss" scoped>
.batch-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 200rpx; }
.form-card { overflow: visible; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.batch-line { display: flex; align-items: center; padding: 20rpx 24rpx; border: 1rpx solid #d4e3f7; background: linear-gradient(90deg, #eff5ff, #f5f9ff); font-size: 28rpx; font-weight: 600; color: #2a2e37; border-radius: 14rpx; }
.batch-line .bl-ico { margin-right: 10rpx; font-size: 30rpx; }
.batch-line .bl-no { font-weight: 700; color: #1558a8; word-break: break-all; }
.edit-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 16rpx 24rpx; border: 1rpx solid #dceafb; margin-top: -8rpx; background: #f2f8ff; font-size: 24rpx; line-height: 1.5; color: #1558a8; border-radius: 12rpx; }
.edit-tip .et-ico { flex-shrink: 0; }
</style>

<template>
  <view class="batch-edit-page">
    <!-- 顶部蓝渐变导航栏：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">批次基本信息</text>
      <view class="ds-nav-right" @tap="handleSave">保存</view>
    </view>

    <view class="content-wrapper">
      <!-- 批次标识 -->
      <view class="batch-line">
        <text class="bl-ico">📦</text>
        <text>加工批次 · <text class="bl-no">{{ attMap.batch_id || '—' }}</text></text>
      </view>

      <!-- 说明行 -->
      <view class="edit-tip">
        <text class="et-ico">ⓘ</text>
        <text>字段取自数据库字段配置，修改后保存即更新该加工批次档案</text>
      </view>

      <!-- 基本信息属性表单（字段来自 cx_fld 配置，按 disporder 顺序渲染） -->
      <view class="ds-grp-title">基本信息</view>
      <view class="ds-card pad form-card">
        <cx2-form
          v-if="fldList.length"
          :mode="formMode"
          :major="major"
          :minor="minor"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
        <view class="ds-empty" v-else>
          <text class="e-txt">{{ loading ? '加载中…' : '未取到该批次的字段配置' }}</text>
        </view>
      </view>
    </view>

    <!-- 底部操作栏：保存 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @tap="handleSave">
        <text>保存修改</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：BatchEdit
 * 功能说明：加工批次「基本信息」属性表单页（工作台「加工录入 → 总览」选中批次后进入）。
 *           对单个加工批次（proc_processing_record 301/2）的档案做属性模式编辑：
 *           字段列名/中文名/展示类型/顺序/必填全部来自 cx_fld（99/5）配置，
 *           值来自该批次记录本身；提交前按 nullable=0 做必填校验，保存更新原记录。
 *           仅做编辑（不新增），页面对应属性模式 ATT_EDIT（mode=5）。
 * 研发时间：2026/10/13
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number}  batchId       - 加工批次记录主键 ID（url 参数 id）
 * @prop {Number}  formMode      - 表单模式（固定 5 = 属性编辑）
 * @prop {Array}   fldList       - 字段配置列表（来自 cx_fld 的 proc_processing_record）
 * @prop {Array}   requiredFields- 必填字段（nullable=0）
 * @prop {Object}  attMap        - 表单数据对象（键为批次表真实列名）
 * @prop {Object}  hintTextMap   - 字段提示文字映射
 * @prop {Boolean} loading       - 是否正在加载
 * @prop {Boolean} isSubmitting  - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad        - 页面加载，解析 id 并加载字段配置与批次数据
 * @event loadFields    - 拉取 cx_fld 中加工批次表的字段配置
 * @event loadRecord    - 按主键 ID 取批次记录并回填表单
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event validateForm  - 按库配置 nullable=0 校验必填
 * @event handleSave    - 校验并更新加工批次记录
 * @event handleBack    - 返回上一页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/10/13     毛健康      初始创建：加工批次基本信息属性编辑页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/05     毛健康      保存前按 batch_id 查重（排除自身），避免改成已存在的批次号触发 uniqueViolation
 */

// 引入接口注册（批次字段配置 / 按 ID 查询 / 按 ID 更新）
import '../../http/ProcessTask.js'
// 日期列统一格式化为 YYYY-MM-DD
import { toDateText } from '../../utils/DateText.js'

export default
{
  name: 'BatchEdit',

  data()
  {
    return {
      batchId: '',
      formMode: 5,
      // 加工批次表实体（cx_entity：proc_processing_record = 301/2）
      major: 301,
      minor: 2,
      fldList: [],
      requiredFields: [],
      attMap: {},
      loading: false,
      isSubmitting: false,
      hintTextMap: {
        batch_id: '如 PR-20260821-4916',
        material_batch_id: '多个原料批次用「,」分隔',
        remark: '批次情况、异常说明等'
      }
    }
  },

  /**
   * 页面加载：解析主键 ID 并加载字段配置与批次数据
   * @param {Object} options - 路由传参对象（id 加工批次记录 ID）
   */
  onLoad(options)
  {
    this.batchId = (options && options.id) ? decodeURIComponent(options.id) : ''
    this.loadFields()
  },

  methods:
  {
    /**
     * 拉取 cx_fld 中加工批次表的字段配置（展示顺序即库配置 disporder）
     */
    async loadFields()
    {
      this.loading = true
      try
      {
        this.fldList = await uni.$g.api.getProcBatchFields()
        // 必填字段来自 cx_fld 的 nullable=0
        this.requiredFields = (this.fldList || []).filter(function (f) { return f.nullable === 0 })
        await this.loadRecord()
      }
      catch (e)
      {
        console.error('加载加工批次字段配置失败:', e)
        this.fldList = []
      }
      this.loading = false
    },

    /**
     * 按主键 ID 取加工批次记录并回填表单（只取库中真实列，null 显示为空）
     */
    async loadRecord()
    {
      if (!this.batchId)
      {
        return
      }
      const data = await uni.$g.api.getProcBatchById(this.batchId)
      if (!data)
      {
        uni.showToast({ title: '未找到该加工批次', icon: 'none' })
        return
      }
      // 带上主键：cx2-form 的文件控制器按 attMap.id 关联记录（编辑态图片查询/上传入库）
      const att = { id: data.id }
      this.fldList.forEach(function (f)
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
     * 同步 cx2-form 字段变化到本地
     * @param {Object} attMap - cx2-form 返回的表单数据
     */
    onFieldChange(attMap)
    {
      Object.assign(this.attMap, attMap)
    },

    /**
     * 校验必填字段（必填项来自 cx_fld 的 nullable=0 配置）
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      const d = this.attMap
      const miss = this.requiredFields.find(function (f)
      {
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
     * 表单校验并保存（更新该加工批次记录）
     */
    async handleSave()
    {
      if (this.isSubmitting)
      {
        return
      }
      if (!this.batchId)
      {
        uni.showToast({ title: '缺少批次标识，无法保存', icon: 'none' })
        return
      }
      if (!this.validateForm())
      {
        return
      }

      const newBatchNo = String(this.attMap.batch_id || '').trim()
      if (newBatchNo && await uni.$g.api.procBatchExists(newBatchNo, this.batchId))
      {
        uni.showToast({ title: '该加工批次号已被其它批次使用', icon: 'none' })
        return
      }

      this.isSubmitting = true
      // 提交字段 = 当前表单里出现的真实列
      const data = {}
      const self = this
      this.fldList.forEach(function (f)
      {
        const v = self.attMap[f.colname]
        data[f.colname] = v === undefined || v === null ? '' : v
      })

      let success = true
      try
      {
        const ret = await uni.$g.api.updateProcBatch(this.batchId, data)
        success = !!ret
      }
      catch (e)
      {
        success = false
        console.error('保存加工批次失败:', e)
        uni.showToast({ title: (e && e.message) || '保存失败，请重试', icon: 'none' })
      }

      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '保存成功', icon: 'success' })
        // 通知总览页刷新
        uni.$emit('refresh-proc-batch-list')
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
