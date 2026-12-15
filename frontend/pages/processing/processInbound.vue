<style lang="scss" scoped>
.inbound-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 200rpx; }
.form-card { overflow: visible; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.edit-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 16rpx 24rpx; border: 1rpx solid #dceafb; background: #f2f8ff; font-size: 24rpx; line-height: 1.5; color: #1558a8; border-radius: 12rpx; }
.edit-tip .et-ico { flex-shrink: 0; }
</style>

<template>
  <view class="inbound-page">
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">加工入库</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <view class="edit-tip">
        <text class="et-ico">ⓘ</text>
        <text>把已登记的原料批次入库为加工批次。字段来自加工批次表配置，保存后可在「总览」中查看。</text>
      </view>

      <view class="ds-grp-title">入库信息</view>
      <view class="ds-card pad form-card">
        <cx2-form
          v-if="fldList.length"
          ref="form"
          :mode="formMode"
          :major="major"
          :minor="minor"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
        <view class="ds-empty" v-else>
          <text class="e-txt">{{ loading ? '加载中…' : '未取到加工批次字段配置' }}</text>
        </view>
      </view>
    </view>

    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @tap="handleSave">
        <text>确认入库</text>
      </view>
    </view>
  </view>
</template>

<script>
import '../../http/ProcessTask.js'

/**
 * 组件名称：ProcessInbound
 * 功能说明：工作台「加工录入 → 加工入库」。按 cx_fld 的 proc_processing_record 新增一条加工批次。
 * 研发时间：2026/10/30
 * 研发人员：Marvin
 *
 * 参数说明：
 * @prop {Number}  formMode - 表单模式（7 编辑录入）
 * @prop {Array}   fldList  - 字段配置（cx_fld）
 * @prop {Object}  attMap   - 表单值
 * @prop {Boolean} loading  - 字段是否加载中
 * @prop {Boolean} isSubmitting - 防止重复提交
 *
 * 事件说明：
 * @event loadFields    - 读取加工批次字段
 * @event onFieldChange - 同步表单
 * @event handleSave    - 校验并新增加工批次
 * @event handleBack    - 返回
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/30     Marvin      初始创建：加工入库写入 proc_processing_record
 * 2026/11/05     毛健康      新增前先按 batch_id 查重，避免重复批次号直接抛 uniqueViolation
 * 2026/11/19     毛健康      禅道 #79248：去掉导航栏右上角「保存」，只保留底部「确认入库」
 */
export default
{
  name: 'ProcessInbound',

  data()
  {
    return {
      formMode: 7,
      // 加工批次表实体（cx_entity：proc_processing_record = 301/2），
      // 交给 cx2-form 后其文件控制器/媒体查询按真实实体落库，图片上传才能入库
      major: 301,
      minor: 2,
      fldList: [],
      attMap: {},
      loading: false,
      isSubmitting: false,
      hintTextMap: {
        batch_id: '如 PR-20261030-0001',
        material_batch_id: '原料来源登记生成的批次号，多个用逗号分隔',
        remark: '选填'
      }
    }
  },

  onLoad()
  {
    this.loadFields()
  },

  methods:
  {
    /**
     * 读取加工批次表单字段。原料批次在总览编辑里是只读，入库时需要手填，这里放开可编辑。
     */
    async loadFields()
    {
      this.loading = true
      try
      {
        const list = await uni.$g.api.getProcBatchFields()
        this.fldList = (list || []).map(function (f)
        {
          if (f.colname === 'material_batch_id')
          {
            return Object.assign({}, f, { editable: 1 })
          }
          return f
        })
        const att = {}
        this.fldList.forEach(function (f) { att[f.colname] = '' })
        this.attMap = att
      }
      catch (e)
      {
        console.error('加载加工入库字段失败:', e)
        this.fldList = []
      }
      this.loading = false
    },

    /**
     * 同步 cx2-form 字段变化
     * @param {Object} attMap - 表单数据
     */
    onFieldChange(attMap)
    {
      Object.assign(this.attMap, attMap)
    },

    /**
     * 校验必填并新增加工批次
     */
    async handleSave()
    {
      if (this.isSubmitting) return

      const miss = (this.fldList || []).find(function (f)
      {
        if (f.nullable !== 0 || f.editable === 0) return false
        const v = this.attMap[f.colname]
        return v === undefined || v === null || String(v).trim() === ''
      }.bind(this))
      if (miss)
      {
        uni.showToast({ title: '请填写' + miss.namec, icon: 'none' })
        return
      }

      const batchId = String(this.attMap.batch_id || '').trim()
      if (batchId && await uni.$g.api.procBatchExists(batchId))
      {
        uni.showToast({ title: '该加工批次号已存在，请更换', icon: 'none' })
        return
      }

      const data = {}
      const self = this
      this.fldList.forEach(function (f)
      {
        const v = self.attMap[f.colname]
        if (v === undefined || v === null || String(v).trim() === '') return
        data[f.colname] = v
      })

      this.isSubmitting = true
      try
      {
        const saved = await uni.$g.api.addProcBatch(data)
        // 新增记录拿到主键后，把表单里已上传的临时图片/附件补存到媒体表
        const form = this.$refs.form
        if (form && typeof form.afterCommit === 'function')
        {
          await form.afterCommit(saved || {})
        }
        uni.showToast({ title: '入库成功', icon: 'success' })
        setTimeout(() => { uni.navigateBack() }, 800)
      }
      catch (e)
      {
        console.error('加工入库失败:', e)
        uni.showToast({ title: '入库失败，请重试', icon: 'none' })
      }
      this.isSubmitting = false
    },

    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack({ delta: 1 })
    }
  }
}
</script>
