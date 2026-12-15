<style lang="scss" scoped>
.apppage { display: flex; flex-direction: column; min-height: 100vh; background: #f5f5f5; }
.app { display: flex; flex: 1; flex-direction: column; min-height: 0; padding: 24rpx 32rpx 192rpx; }
.step { display: flex; flex-direction: column; }
.step-hidden { display: none; }
.step > view:last-child { margin-bottom: 0; }
.panel-list { display: flex; flex-direction: column; }
.panel-list > view { margin-bottom: 32rpx; }
.panel-list > view:last-child { margin-bottom: 0; }
.src-wrap { margin: 24rpx 0 0; }
.src-select { display: flex; align-items: center; justify-content: space-between; min-height: 88rpx; padding: 0 28rpx; border: 1rpx solid #e4e9f0; background: #fff; font-size: 28rpx; color: #262626; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.src-select:active { background: #e6f7ff; }
.src-select .src-arw { display: inline-flex; flex-shrink: 0; align-items: center; justify-content: center; font-size: 24rpx; color: #8c8c8c; }
.src-hint { padding: 16rpx 8rpx; font-size: 23rpx; line-height: 1.5; color: #8c8c8c; }
.grp-title { display: flex; align-items: center; gap: 16rpx; box-sizing: border-box; width: 100%; padding: 20rpx 24rpx; margin: 0; background: #fff; font-size: 30rpx; font-weight: 600; line-height: 1; color: #333; }
.grp-title::before { flex-shrink: 0; width: 8rpx; height: 32rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
.search-wrap { overflow: hidden; margin: 0; }
.batch-card { overflow: hidden; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 20rpx; }
.batch-row { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 28rpx; border-bottom: 1rpx solid #F5F7FB; border-left: 6rpx solid transparent; }
.batch-row:last-child { border-bottom: none; }
.batch-row:active { background: #FAFBFC; }
.batch-row.sel { border-left-color: #1890ff; background: #e6f7ff; }
.batch-row .br-main { flex: 1; min-width: 0; }
.batch-row .br-n { font-size: 26rpx; font-weight: 600; }
.batch-row.sel .br-n { color: #1890ff; }
.batch-row .br-d { margin-top: 4rpx; font-size: 23rpx; color: #8c8c8c; }
.batch-row .br-ck { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 40rpx; height: 40rpx; border: 4rpx solid #e8e8e8; margin-left: auto; font-size: 22rpx; color: #fff; border-radius: 50%; }
.batch-row.sel .br-ck { border-color: #1890ff; background: #1890ff; }
.batch-card .empty { padding: 60rpx; font-size: 26rpx; color: #8c8c8c; text-align: center; }
.batch-grp { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; padding: 16rpx 28rpx; border-bottom: 1rpx solid #F0F3F8; background: #F7F9FC; }
.batch-grp .bg-name { flex: 1; overflow: hidden; min-width: 0; font-size: 24rpx; font-weight: 600; color: #4A5468; white-space: nowrap; text-overflow: ellipsis; }
.batch-grp .bg-count { flex-shrink: 0; font-size: 22rpx; color: #8c8c8c; }
.warnline { display: flex; align-items: flex-start; gap: 16rpx; padding: 22rpx 26rpx; border: 1rpx solid transparent; border-left-width: 6rpx; margin: 0; font-size: 26rpx; line-height: 1.5; border-radius: 16rpx; }
.warnline.warn { border-color: #f0ddbb; border-left-color: #fa8c16; background: #fff7e6; color: #9a6414; }
.warnline .wl-ico { flex-shrink: 0; font-size: 34rpx; line-height: 1.4; }
.form { padding: 4rpx 28rpx; border: 1rpx solid #eef1f6; margin-top: 20rpx; background: #fff; box-shadow: 0 1rpx 12rpx rgba(23, 33, 58, 0.05); border-radius: 20rpx; }
.field { position: relative; display: flex; flex-wrap: wrap; align-items: center; padding: 20rpx 0; }
.field + .field { border-top: 1rpx solid #F3F5F9; }
.field .f-label { display: flex; flex: 0 0 192rpx; flex-shrink: 0; align-items: center; padding-right: 12rpx; font-size: 30rpx; color: #303133; white-space: nowrap; }
.field .f-label .req { flex-shrink: 0; margin-right: 6rpx; font-size: 32rpx; font-weight: 600; line-height: 1; color: #f5222d; }
.field .f-con { display: flex; flex: 1; align-items: center; justify-content: flex-end; gap: 12rpx; min-width: 0; padding-left: 8rpx; }
.field .f-input { flex: 1; min-width: 0; border: none; background: transparent; font-size: 30rpx; line-height: 1.4; color: #303133; text-align: right; outline: none; }
.field .f-con:focus-within .f-input { color: #1890ff; }
.field .f-input::placeholder { color: #c0c4cc; }
.field .f-select-text { flex-shrink: 0; font-size: 30rpx; color: #303133; }
.field .f-select-text.f-ph { color: #c0c4cc; }
.field .f-arw { flex-shrink: 0; font-size: 28rpx; color: #8a93a6; }
.field .f-unit { flex-shrink: 0; font-size: 24rpx; color: #8c8c8c; }
.field textarea.f-input { height: auto; min-height: 120rpx; padding: 12rpx 0; line-height: 1.6; text-align: left; }
.field .f-con ::v-deep .u-picker-wraper { display: flex; flex: 1; align-items: center; justify-content: flex-end; min-width: 0; }
.field .f-con ::v-deep .u-picker-input { display: flex; align-items: center; justify-content: flex-end; min-width: 0; }
.ph { font-size: 28rpx; color: #c0c4cc; }
.kv-title { padding: 0 0 12rpx; font-size: 30rpx; font-weight: 600; color: #262626; }
.kv { display: flex; align-items: baseline; gap: 28rpx; padding: 22rpx 0; }
.kv + .kv { border-top: 1rpx solid #F3F5F9; }
.kv .k { flex-shrink: 0; width: 176rpx; font-size: 28rpx; color: #8c8c8c; }
.kv .v { flex: 1; min-width: 0; font-size: 28rpx; color: #262626; word-break: break-all; }
.kv .v .tag { padding: 4rpx 12rpx; font-size: 24rpx; font-weight: 500; border-radius: 8rpx; }
.kv .v .tag.green { background: #f6ffed; color: #52c41a; }
.kv .v .tag.red { background: #fff1f0; color: #f5222d; }
.kv .v .tag.teal { background: #e6fffb; color: #13c2c2; }
.kv .v.no { font-weight: 700; color: #1890ff; }
.btn-bar { position: fixed; display: flex; left: 0; right: 0; bottom: 0; z-index: 200; padding: 24rpx 32rpx calc(24rpx + env(safe-area-inset-bottom)); border-top: 1rpx solid #f0f0f0; background: rgba(255, 255, 255, 0.97); box-shadow: 0 -12rpx 40rpx rgba(23, 33, 58, 0.06); }
.btn-bar ::v-deep .u-button { margin: 0; }
</style>

<template>
  <view class="apppage">
    <!-- 顶部导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">原料来源登记</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="app">
      <!-- ===== 步骤一：选择来源 ===== -->
      <view class="step" :class="{ 'step-hidden': step !== 0 }">
        <view class="grp-title">来源类型</view>
        <view class="src-wrap">
          <u-picker
            hasInput
            :modelValue="[sourceType]"
            :columns="sourceColumns"
            keyName="label"
            valueName="value"
            :closeOnClickOverlay="true"
            confirmText="确定"
            cancelText="取消"
            @confirm="onSourceConfirm"
          >
            <template #trigger>
              <view class="src-select">
                <text>{{ sourceLabel }}</text>
                <text class="src-arw">⌄</text>
              </view>
            </template>
          </u-picker>
        </view>
        <view class="src-hint">{{ sourceHint }}</view>

        <!-- 养殖系统关联：选择养殖批次 -->
        <view class="panel-list" v-if="sourceType === 'system'">
          <view class="grp-title">选择养殖批次</view>
          <view class="search-wrap">
            <up-search
              v-model="batchKeyword"
              placeholder="搜索养殖批次 / 养殖场 / 品种"
              bg-color="#fff"
              :border-color="'#e4e9f0'"
              :clearabled="true"
              :show-action="false"
              input-align="left"
              placeholder-color="#c0c4cc"
              search-icon-color="#8c8c8c"
              :margin="'0'"
            ></up-search>
          </view>
          <view class="batch-card">
            <template :key="g.farm" v-for="g in batchGroups">
              <view class="batch-grp">
                <text class="bg-name">{{ g.farm }}</text>
                <text class="bg-count">{{ g.batches.length }} 个批次</text>
              </view>
              <view
                class="batch-row"
                :class="{ sel: selectedBatch && selectedBatch.id === b.id }"
                :key="b.id"
                v-for="b in g.batches"
                @click="pickBatch(b)"
              >
                <view class="br-main">
                  <view class="br-n">{{ b.id }}</view>
                  <view class="br-d">{{ b.variety }} · {{ b.qty }} · {{ b.date }}</view>
                </view>
                <view class="br-ck">{{ selectedBatch && selectedBatch.id === b.id ? '✓' : '' }}</view>
              </view>
            </template>
            <view class="empty" v-if="!filteredBatches.length">暂无匹配批次</view>
          </view>
        </view>

        <!-- 手动录入：非系统内原料 -->
        <view class="panel-list" v-else>
          <view class="warnline warn">
            <text class="wl-ico">⚠️</text>
            <text>非系统内原料未经养殖系统验证，入库后将自动标记为<b>「非合规原料」</b>，不可使用「钦州大蚝」地理标志进行包装与销售。请务必确认来源信息真实可靠。</text>
          </view>
          <view class="grp-title">养殖批次信息（手动填写）</view>
          <view class="form">
            <view class="field">
              <label class="f-label"><text class="req">*</text>养殖批次号</label>
              <view class="f-con">
                <input
                  class="f-input"
                  v-model="manual.farm_batch_id"
                  placeholder="如 SH-20260801-001"
                  placeholder-class="ph"
                >
              </view>
            </view>
            <view class="field">
              <label class="f-label"><text class="req">*</text>养殖场 / 名称</label>
              <view class="f-con">
                <input
                  class="f-input"
                  v-model="manual.supplier"
                  placeholder="个体养殖户姓名或养殖地点"
                  placeholder-class="ph"
                >
              </view>
            </view>
            <view class="field">
              <label class="f-label"><text class="req">*</text>养殖品种</label>
              <view class="f-con">
                <u-picker
                  hasInput
                  :modelValue="[manual.variety]"
                  :columns="[varietyOptions]"
                  :closeOnClickOverlay="true"
                  confirmText="确定"
                  cancelText="取消"
                  @confirm="onManualVarietyConfirm"
                >
                  <template #trigger>
                    <text class="f-select-text" :class="{ 'f-ph': !manual.variety }">{{ manual.variety || '请选择' }}</text>
                    <text class="f-arw">⌄</text>
                  </template>
                </u-picker>
              </view>
            </view>
            <view class="field">
              <label class="f-label"><text class="req">*</text>养殖数量</label>
              <view class="f-con">
                <input
                  class="f-input"
                  v-model="manual.quantity_kg"
                  placeholder="如 600kg"
                  placeholder-class="ph"
                >
              </view>
            </view>
            <view class="field">
              <label class="f-label"><text class="req">*</text>养殖日期</label>
              <view class="f-con">
                <picker
                  mode="date"
                  :value="manual.storage_date"
                  @change="onManualDateChange"
                >
                  <text class="f-select-text" :class="{ 'f-ph': !manual.storage_date }">{{ manual.storage_date || '请选择' }}</text>
                  <text class="f-arw">⌄</text>
                </picker>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- ===== 步骤二：信息录入 ===== -->
      <view class="step" :class="{ 'step-hidden': step !== 1 }">
        <view class="warnline warn" v-if="sourceType === 'manual'">
          <text class="wl-ico">⚠️</text>
          <text>非合规原料无权使用「钦州大蚝」地理标志，入库后将标记为<b>「非合规原料」</b>。</text>
        </view>
        <view class="grp-title">原料信息</view>
        <view class="form">
          <cx2-form
            :mode="formMode"
            :major="301"
            :minor="1"
            :attMap="form"
            :fldList="materialFieldList"
            :hintTextMap="materialHintMap"
            @fld-change="onFormFieldChange"
          />
        </view>
      </view>

      <!-- ===== 步骤三：确认生成 ===== -->
      <view class="step" :class="{ 'step-hidden': step !== 2 }">
        <view class="warnline warn" v-if="sourceType === 'manual'">
          <text class="wl-ico">⚠️</text>
          <text>该原料为<b>「非合规原料」</b>，不可使用「钦州大蚝」地理标志。提交后不可撤销，请仔细核对。</text>
        </view>

        <u-card
          :border="false"
          :showHead="false"
          :showFoot="false"
          :borderRadius="'20rpx'"
          :boxShadow="'0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05)'"
          :bodyStyle="{ padding: '28rpx 32rpx' }"
        >
          <!-- u-card 只渲染具名插槽 body，写在默认插槽里时确认页是一张空卡片 -->
          <template #body>
          <view class="kv-title">信息预览</view>
          <view class="kv">
            <text class="k">来源类型</text>
            <view class="v"><text class="tag" :class="sourceType === 'system' ? 'teal' : 'red'">{{ sourceType === 'system' ? '养殖系统' : '非系统内原料' }}</text></view>
          </view>
          <view class="kv">
            <text class="k">合规状态</text>
            <view class="v"><text class="tag" :class="sourceType === 'system' ? 'green' : 'red'">{{ sourceType === 'system' ? '合规原料' : '非合规原料' }}</text></view>
          </view>
          <template v-if="sourceType === 'system' && selectedBatch">
            <view class="kv"><text class="k">关联养殖批次</text><text class="v">{{ selectedBatch.id }}</text></view>
            <view class="kv"><text class="k">养殖场</text><text class="v">{{ selectedBatch.farm }}</text></view>
            <view class="kv"><text class="k">养殖品种</text><text class="v">{{ selectedBatch.variety }}</text></view>
            <view class="kv"><text class="k">养殖数量 / 日期</text><text class="v">{{ selectedBatch.qty }} / {{ selectedBatch.date }}</text></view>
          </template>
          <template v-else>
            <view class="kv"><text class="k">养殖批次号</text><text class="v">{{ manual.farm_batch_id }}</text></view>
            <view class="kv"><text class="k">养殖场 / 名称</text><text class="v">{{ manual.supplier }}</text></view>
            <view class="kv"><text class="k">养殖品种</text><text class="v">{{ manual.variety }}</text></view>
            <view class="kv"><text class="k">养殖数量 / 日期</text><text class="v">{{ manual.quantity_kg }} / {{ manual.storage_date }}</text></view>
          </template>
          <view class="kv"><text class="k">关联订单号</text><text class="v">{{ form.booking_no }}</text></view>
          <view class="kv"><text class="k">产品类型</text><text class="v">{{ form.product_type }}</text></view>
          <view class="kv"><text class="k">供应商</text><text class="v">{{ form.supplier }}</text></view>
          <view class="kv"><text class="k">原料品种</text><text class="v">{{ form.variety }}</text></view>
          <view class="kv"><text class="k">品质等级</text><text class="v">{{ form.grade }}</text></view>
          <view class="kv"><text class="k">数量</text><text class="v">{{ form.quantity_kg }} kg</text></view>
          <view class="kv"><text class="k">运输方式</text><text class="v">{{ form.transport_method }}</text></view>
          <view class="kv"><text class="k">入库日期</text><text class="v">{{ form.storage_date }}</text></view>
          <view class="kv"><text class="k">合规性状态</text><text class="v">{{ sourceType === 'system' ? '合规' : '非合规' }}</text></view>
          <view class="kv"><text class="k">备注</text><text class="v">{{ form.remark || '-' }}</text></view>
          <view class="kv"><text class="k">原料批次号</text><text class="v no">{{ previewNo }}</text></view>
          </template>
        </u-card>
      </view>
    </view>

    <!-- ===== 底部操作栏（u-button） ===== -->
    <view class="btn-bar" v-if="step === 0">
      <u-button
        shape="square"
        :customStyle="{
          flex: '1', height: '88rpx', borderRadius: '18rpx', fontWeight: '600',
          letterSpacing: '1rpx', color: '#fff', fontSize: '30rpx',
          background: 'linear-gradient(180deg, #4E8CF0 0%, #1058C2 100%)',
          boxShadow: '0 6rpx 16rpx rgba(22, 88, 180, 0.22)'
        }"
        @click="goToForm"
      >下一步 · 信息录入</u-button>
    </view>
    <view class="btn-bar" v-else-if="step === 1">
      <u-button
        shape="square"
        :customStyle="{
          flex: '1', height: '88rpx', borderRadius: '18rpx', fontWeight: '600',
          letterSpacing: '1rpx', color: '#1890ff',
          background: '#fff', border: '1rpx solid #1890ff',
          boxShadow: '0 2rpx 4rpx rgba(23, 33, 58, 0.04)'
        }"
        @click="goStep(0)"
      >上一步</u-button>
      <u-button
        shape="square"
        :customStyle="{
          flex: '2', height: '88rpx', marginLeft: '20rpx', borderRadius: '18rpx',
          fontWeight: '600', letterSpacing: '1rpx', color: '#fff', fontSize: '30rpx',
          background: 'linear-gradient(180deg, #4E8CF0 0%, #1058C2 100%)',
          boxShadow: '0 6rpx 16rpx rgba(22, 88, 180, 0.22)'
        }"
        @click="validForm"
      >下一步 · 确认生成</u-button>
    </view>
    <view class="btn-bar" v-else>
      <u-button
        shape="square"
        :customStyle="{
          flex: '1', height: '88rpx', borderRadius: '18rpx', fontWeight: '600',
          letterSpacing: '1rpx', color: '#1890ff',
          background: '#fff', border: '1rpx solid #1890ff',
          boxShadow: '0 2rpx 4rpx rgba(23, 33, 58, 0.04)'
        }"
        @click="goStep(1)"
      >上一步</u-button>
      <u-button
        shape="square"
        :customStyle="{
          flex: '2', height: '88rpx', marginLeft: '20rpx', borderRadius: '18rpx',
          fontWeight: '600', letterSpacing: '1rpx', color: '#fff', fontSize: '30rpx',
          background: 'linear-gradient(180deg, #4E8CF0 0%, #1058C2 100%)',
          boxShadow: '0 6rpx 16rpx rgba(22, 88, 180, 0.22)'
        }"
        @click="createBatch"
      >确认生成批次</u-button>
    </view>
  </view>
</template>

<script>
import '../../http/RawReceiveEdit.js'
import '../../http/RawReceiveReg.js'
// 表单字段「数据库驱动」工具：字段集合与配置一律读 cx_fld，必填校验/提交转型同源
import {
  queryFormFields,
  buildAttMap,
  validateRequired,
  toastRequired
} from '../../utils/DbFields.js'
// 下拉字典注册统一走 utils/CxFldValue.js（底层 fldvalue.addCustomFldValue 的薄封装）
import { registerFldValues } from '../../utils/CxFldValue.js'

/** 原料台账表名（cx_fld 字段配置、cx_fldvalue 字典均以该表为主键） */
const TABNAME = 'proc_raw_material_ledger'
/** 运行时选项（关联订单号）注册用的页面级字典表名（库中无该列字典，选项来自 proc_raw_booking） */
const FORM_TAB = 'raw_receive_form'
/** 由提交逻辑自动赋值、不进表单的列（原料批次号由接口生成、录入人取当前用户、合规性状态按来源类型判定、加工企业 id 由企业名反查） */
const AUTO_COLS = ['material_batch_id', 'operator', 'compliance_status', 'enterprise_id']

/**
 * 组件名称：RawReceiveReg
 * 功能说明：「原料来源登记」页，100%还原原型 原料接收.html 三步骤向导。
 *   - 步骤一「选择来源」：来源类型 u-picker 下拉（养殖系统关联 / 手动录入）切换，
 *     养殖系统关联下展示「选择养殖批次」u-search 搜索列表（选中行高亮+左侧蓝条+勾选）；
 *     手动录入下展示「养殖批次信息」表单与「非合规原料」警告。
 *   - 步骤二「信息录入」：原料信息 cx2-form，**字段集合与全部配置（中文名/类型/顺序/必填）
 *     取自数据库字段配置表 cx_fld 的 proc_raw_material_ledger 配置**（经 utils/DbFields.js），
 *     下拉选项一律取 cx_fldvalue 字典；仅「关联订单号」选项来自 proc_raw_booking，注册到页面级虚拟表名。
 *     原料批次号 / 录入人 / 合规性状态三列由提交逻辑自动赋值（批次号、当前用户、按来源类型判定），
 *     不作为用户录入项，故从表单隐藏。
 *   - 步骤三「确认生成」：u-card 信息预览（来源类型/合规状态/批次详情/原料信息/原料批次号）。
 *   - 底部按步骤切换的 u-button 固定操作栏（下一步/上一步/确认生成）。
 *   - 数据：养殖批次来源于真实 aqu_culture_batch，关联订单来源于真实 proc_raw_booking，完成后续原料批次落库。
 *   - 组件规范：下拉/搜索/卡片/按钮均使用 uview-plus（u-picker、u-search、u-card、u-button）。
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Number} step              - 当前步骤（0 选择来源 / 1 信息录入 / 2 确认生成）
 * @prop {String} sourceType        - 来源类型（system 养殖系统关联 / manual 手动录入）
 * @prop {Array}  sourceColumns     - 来源类型 u-picker 的列数据
 * @prop {String} batchKeyword      - 养殖批次搜索关键字
 * @prop {Array}  batches           - 可选养殖批次列表（aqu_culture_batch）
 * @prop {Object} selectedBatch     - 已选中的养殖批次
 * @prop {Object} manual            - 手动录入的养殖批次信息（farm_batch_id/supplier/variety/quantity_kg/storage_date）
 * @prop {Array}  varietyOptions    - 手动录入「养殖品种」下拉选项（cx_fldvalue 字典）
 * @prop {Array}  orderOptions      - 「关联订单号」下拉选项（proc_raw_booking，status=2）
 * @prop {Object} form              - 原料信息表单数据（键为 proc_raw_material_ledger 库列名）
 * @prop {Number} formMode          - cx2-form 展示模式（7 编辑）
 * @prop {Array}  materialFieldList - 原料信息表单字段配置（取 cx_fld，经 utils/DbFields.js）
 * @prop {Object} materialHintMap   - 各字段的占位提示文案
 * @prop {String} previewNo         - 步骤三预览的原料批次号
 *
 * 事件说明：
 * @event goBack               - 返回上一页 / 上一步
 * @event loadBatches          - 加载可选养殖批次
 * @event loadOrders           - 加载关联订单选项并填充品种字典
 * @event loadDictTexts        - 按列名读取 cx_fldvalue 字典文案
 * @event onSourceConfirm      - 来源类型下拉确认
 * @event pickBatch            - 选中养殖批次
 * @event onManualVarietyConfirm - 手动录入品种下拉确认
 * @event onManualDateChange   - 手动录入入库日期选择
 * @event buildMaterialFields  - 依 cx_fld 构建原料信息表单字段
 * @event onFormFieldChange    - 表单字段值变更
 * @event goStep               - 切换步骤
 * @event goToForm             - 校验来源后进入信息录入
 * @event validForm            - 校验原料信息必填项
 * @event newRawBatchNo        - 生成原料批次号（RM-*）
 * @event createBatch          - 提交生成原料批次记录
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/14     毛健康      必填与库配置对齐：合规性状态 compliance_status 在 cx_fld 中必填
 *                         （nullable=0），页面 nullable 由 1 改为 0
 * 2026/10/14     毛健康      字段集合与选项改为「数据库驱动」：删除页面写死的 11 字段表与 10 条必填
 *                         校验、删除写死的产品类型/品质等级/运输方式/合规状态选项（与库字典已漂移），
 *                         改由 utils/DbFields.js 的 queryFormFields 读 cx_fld、下拉取 cx_fldvalue；
 *                         原料批次号/录入人/合规性状态由提交逻辑自动赋值故隐藏；必填用 validateRequired
 * 2026/10/15     毛健康      下拉字典注册删除页内自写实现，改复用 utils/CxFldValue.js（底层 addCustomFldValue）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/30     毛健康      修复「加工企业名称数据未正常加载」：enterprise_name 在 cx_fld 中配为下拉，
 *                         但 cx_fldvalue 无该列字典，选项须取加工企业表 proc_enterprise（301/15）。
 *                         新增接口 getEnterpriseOptions 并注册到页面级字典表名后按下拉渲染；
 *                         提交时把 enterprise_name 一并落库（该列必填，之前被丢弃）。
 * 2026/10/30     Marvin      修复系统关联生成时报 variety 非空约束：原料品种、数量、入库日期
 *                         一律取步骤二表单；步骤二未选品种时再用步骤一的养殖品种兜底。
 *                         系统关联时步骤一不填 manual，原先读 manual 会把空品种写成 null。
 * 2026/10/30     Marvin      确认页预览改放进 u-card 的 body 插槽，避免下一步后页面空白；
 *                         步骤切换后短时忽略重复点击，避免同一次点击落到新按钮上直接入库。
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/05     毛健康      修复原料录入两个问题：
 *                         1. 提交载荷补 enterprise_id（按选中的企业名反查），接口白名单同步放开
 *                            enterprise_id/enterprise_name，解决加工企业名与 id 未落库；
 *                         2. 原料批次号后缀改时间戳并沿用步骤三预览号，避免随机后缀撞
 *                            material_batch_id 唯一约束（uniqueViolation）。
 */
export default
{
  name: 'RawReceiveReg',

  data()
  {
    return {
      step: 0,
      sourceType: 'system',
      sourceColumns: [
        [
          { label: '养殖系统关联', value: 'system' },
          { label: '手动录入', value: 'manual' }
        ]
      ],
      batchKeyword: '',
      batches: [],
      selectedBatch: null,
      manual: { farm_batch_id: '', supplier: '', variety: '', quantity_kg: '', storage_date: '' },
      // 手动录入「养殖品种」选项：取 cx_fldvalue 的 variety 字典（loadOrders 时填充）
      varietyOptions: [],
      // 关联订单下拉选项（proc_raw_booking，status=2）
      orderOptions: [],
      // 加工企业下拉选项（proc_enterprise，含企业 id，提交时与名称一并落库）
      enterprises: [],
      // 原料信息表单数据：键为 proc_raw_material_ledger 库列名，字段集合由 cx_fld 决定（buildFields 时填充）
      form: {},
      formMode: 7,
      materialFieldList: [],
      materialHintMap: {
        booking_no: '请选择关联订单号',
        product_type: '请选择产品类型',
        supplier: '供应商名称',
        variety: '请选择原料品种',
        grade: '请选择品质等级',
        quantity_kg: '请输入数量',
        transport_method: '请选择运输方式',
        remark: '选填'
      },
      previewNo: '',
      // 步骤按钮会随 step 整块换掉，同一次点击可能落到新按钮上，用来挡住这次连点
      stepBusy: false
    }
  },

  computed:
  {
    /**
     * 来源类型展示文本（养殖系统关联 / 手动录入）
     * @returns {String} 来源类型文本
     */
    sourceLabel()
    {
      const m = {
        system: '养殖系统关联',
        manual: '手动录入'
      }
      return m[this.sourceType] || '请选择'
    },

    /**
     * 来源类型提示文案
     * @returns {String} 提示文案
     */
    sourceHint()
    {
      return this.sourceType === 'system'
        ? '选择已有养殖批次，自动带入养殖场信息，入库后标记为「合规原料」。'
        : '非系统内原料 / 个体养殖户手动填写，入库后自动标记为「非合规原料」，不可使用地理标志。'
    },

    /**
     * 按关键字过滤可选养殖批次（批次号 / 养殖场 / 品种）
     * @returns {Array} 过滤后的批次列表
     */
    filteredBatches()
    {
      const kw = (this.batchKeyword || '').trim().toLowerCase()
      if (!kw) return this.batches
      return this.batches.filter(function (b)
      {
        return (b.id + ' ' + b.farm + ' ' + b.variety).toLowerCase().indexOf(kw) > -1
      })
    },
    /**
     * 将筛选后的养殖批次按养殖场分组（用于批次列表分类展示）
     * @returns {Array<{farm:String,batches:Array}>} 养殖场分组数组
     */
    batchGroups()
    {
      const groups = []
      const index = {}
      ;(this.filteredBatches || []).forEach(function (b)
      {
        const farm = b.farm || '未知养殖场'
        if (!index[farm])
        {
          index[farm] = { farm: farm, batches: [] }
          groups.push(index[farm])
        }
        index[farm].batches.push(b)
      })
      return groups
    }
  },

  async onLoad()
  {
    this.loadBatches()
    await this.loadOrders()
    // 入库日期默认今天（在空表单生成之后设置，避免被表单初始化覆盖）
    const d = new Date()
    this.form.storage_date = d.getFullYear() + '-' +
      ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
      ('0' + d.getDate()).slice(-2)
  },

  methods:
  {
    /**
     * 返回上一页 / 上一步
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 加载可选养殖批次（aqu_culture_batch）
     * @returns {Promise<void>}
     */
    async loadBatches()
    {
      try
      {
        this.batches = await uni.$g.api.getBreedBatches()
      }
      catch (e)
      {
        console.error('加载养殖批次失败:', e)
        this.batches = []
      }
    },

    /**
     * 加载可关联订单（proc_raw_booking status=2）与加工企业列表，并构建原料信息表单
     * 下拉选项：仅「关联订单号」是运行时列表（来自原料预订表），注册到底层 fldvalue
     * （cx2-form 的 DISP_LIST 按 tabname/colname 取字典值，直接传 options 会被组件重置，
     * 故用 registerFldValues 注册）；「加工企业名称」与其余下拉（产品类型/原料品种/
     * 品质等级/运输方式）库中已有 cx_fldvalue 字典，字段带上真实 tabname 即自动取。
     */
    async loadOrders()
    {
      try
      {
        this.orderOptions = await uni.$g.api.getRawBookingOptions()
      }
      catch (e)
      {
        console.error('加载关联订单失败:', e)
        this.orderOptions = []
      }
      registerFldValues(FORM_TAB, 'booking_no', this.orderOptions)

      // 加工企业名称：选项由 cx_fldvalue（proc_raw_material_ledger.enterprise_name）
      // 直接提供，字段带上真实 tabname 即自动取，无需页面注册。
      // 这里仍取企业列表仅用于「名称 → enterprise_id」映射。
      let enterprises = []
      try
      {
        enterprises = await uni.$g.api.getEnterpriseOptions()
      }
      catch (e)
      {
        console.error('加载加工企业列表失败:', e)
      }
      this.enterprises = enterprises

      // 手动录入的「养殖品种」选项与表单字段同源，取 cx_fldvalue 字典
      this.varietyOptions = await this.loadDictTexts('variety')
      await this.buildMaterialFields()
    },

    /**
     * 读取某列的字典展示文本（cx_fldvalue，99/6）
     * @param {String} colname - 列名
     * @returns {Promise<Array<String>>} 展示文本数组
     */
    async loadDictTexts(colname)
    {
      try
      {
        const list = await uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: TABNAME, colname: colname, order: true })
        return (list || [])
          .map(function (r) { return r.dispc || r.dbvalue })
          .filter(function (t) { return t !== null && t !== undefined && t !== '' })
      }
      catch (e)
      {
        console.error('读取字典失败:', colname, e)
        return []
      }
    },

    /**
     * 来源类型选择（u-picker 确认）
     * @param {Object} e - { value: Array<Object> }
     */
    onSourceConfirm(e)
    {
      const v = e.value[0]
      if (v) this.sourceType = v.value
    },

    /**
     * 选中养殖批次
     * @param {Object} b - 养殖批次
     */
    pickBatch(b)
    {
      this.selectedBatch = b
    },

    /**
     * 手动录入「养殖品种」下拉确认
     * @param {Object} e - picker 确认事件
     */
    onManualVarietyConfirm(e)
    {
      this.manual.variety = e.value[0] || ''
    },

    /**
     * 手动录入「入库日期」选择
     * @param {Object} e - picker change 事件
     */
    onManualDateChange(e)
    {
      this.manual.storage_date = e.detail.value
    },

    /**
     * 按 cx_fld 构建「原料信息」字段配置
     * 字段集合与全部配置（中文名/显示类型/顺序/必填）取自 proc_raw_material_ledger 的库配置；
     * 下拉字段（加工企业名称/产品类型/原料品种/品质等级/运输方式）库中已有字典，字段带上 tabname 即自动取；
     * 「关联订单号」选项来自 proc_raw_booking，注册后把字段指向页面级虚拟表名；
     * 「养殖批次号」由步骤一来源选择带入，置为只读。
     * 「原料批次号/录入人/合规性状态」（AUTO_COLS）由提交逻辑自动赋值，不作为用户录入项，从表单隐藏。
     */
    async buildMaterialFields()
    {
      this.materialFieldList = await queryFormFields(TABNAME, {
        hide: AUTO_COLS,
        patch: (fld) =>
        {
          if (fld.colname === 'booking_no')
          {
            fld.tabname = FORM_TAB
            fld.disptype = uni.cxapp.CxConst.DISP_LIST
          }
          else if (fld.colname === 'farm_batch_id')
          {
            fld.editable = 0
          }
          return fld
        }
      })
      // 按字段配置生成空表单（值取库默认值），保留已带入的入库日期
      this.form = Object.assign(buildAttMap(this.materialFieldList), this.form)
      // 品质等级库中为只读列、由系统赋默认值「1 良好」（与提交接口一致）
      if (!this.form.grade)
      {
        this.form.grade = '1'
      }
    },

    /**
     * 同步 cx2-form 表单数据到本地 form
     * @param {Object} attMap - cx2-form 返回的表单数据
     */
    onFormFieldChange(attMap)
    {
      Object.assign(this.form, attMap)
    },

    /**
     * 切换向导步骤（进入步骤三时生成原料批次号）
     * @param {Number} n - 目标步骤
     */
    goStep(n)
    {
      if (this.stepBusy) return
      this.step = n
      if (n === 2) this.previewNo = this.newRawBatchNo()
      // 底部按钮按步骤整块替换，松手时的点击会打到同一位置的新按钮上
      this.stepBusy = true
      setTimeout(() => { this.stepBusy = false }, 400)
    },

    /**
     * 步骤一校验 → 步骤二
     */
    goToForm()
    {
      if (this.sourceType === 'system')
      {
        if (!this.selectedBatch)
        {
          uni.showToast({ title: '请先选择一个养殖批次', icon: 'none' })
          return
        }
      }
      else
      {
        if (!this.manual.farm_batch_id.trim()) { uni.showToast({ title: '请输入养殖批次号', icon: 'none' }); return }
        if (!this.manual.supplier.trim()) { uni.showToast({ title: '请输入养殖场 / 名称', icon: 'none' }); return }
        if (!this.manual.variety) { uni.showToast({ title: '请选择养殖品种', icon: 'none' }); return }
        if (!this.manual.quantity_kg.trim()) { uni.showToast({ title: '请输入养殖数量', icon: 'none' }); return }
        if (!this.manual.storage_date) { uni.showToast({ title: '请选择养殖日期', icon: 'none' }); return }
      }
      // 养殖批次号由上一步带入（系统关联取所选批次号，手动录入取手填批次号）
      this.form.farm_batch_id = this.sourceType === 'system'
        ? (this.selectedBatch ? this.selectedBatch.id : '')
        : this.manual.farm_batch_id
      this.goStep(1)
    },

    /**
     * 步骤二校验 → 步骤三（必填一律跟 cx_fld.nullable 对齐；数量>0 为页面业务规则）
     */
    validForm()
    {
      const miss = validateRequired(this.materialFieldList, this.form)
      if (miss)
      {
        toastRequired(miss)
        return
      }
      if (!this.form.quantity_kg || Number(this.form.quantity_kg) <= 0)
      {
        uni.showToast({ title: '请输入有效数量', icon: 'none' })
        return
      }
      this.goStep(2)
    },

    /**
     * 生成原料批次号（对齐原型：前缀按来源区分）
     * 后缀取时间戳，避免随机数在同一天内撞号（material_batch_id 有唯一约束）
     * @returns {String} 如 RM-20260807-GX-58392017
     */
    newRawBatchNo()
    {
      const d = new Date()
      const ymd = d.getFullYear() +
        ('0' + (d.getMonth() + 1)).slice(-2) +
        ('0' + d.getDate()).slice(-2)
      const prefix = this.sourceType === 'system' ? 'GX' : 'SH'
      const seq = String(Date.now()).slice(-8)
      return 'RM-' + ymd + '-' + prefix + '-' + seq
    },

    /**
     * 确认生成批次并落库
     */
    async createBatch()
    {
      if (this.stepBusy) return
      // 载荷键即 proc_raw_material_ledger 的真实列名（sourceType 为向导自身状态）；
      // 录入人 / 品质等级 / 合规性状态 由提交接口按来源类型自动赋值，此处不传。
      // 原料批次号沿用步骤三预览编号（material_batch_id 唯一，不能再用养殖批次号代替）。
      // variety / quantity_kg / storage_date 是步骤二「原料信息」的库列，必须读 form。
      // 系统关联时步骤一只选批次，manual 保持空；读 manual 会提交空品种，
      // 服务端把空串转成 null，触发 variety 非空约束。数量同理会被写成 0。
      // 步骤二没选原料品种时，用步骤一已有的养殖品种兜底，避免必填列再次为空。
      const cultureVariety = this.sourceType === 'system'
        ? (this.selectedBatch ? this.selectedBatch.variety : '')
        : this.manual.variety
      const variety = String(this.form.variety || cultureVariety || '').trim()
      if (!variety)
      {
        uni.showToast({ title: '请选择原料品种', icon: 'none' })
        return
      }
      // 加工企业名称必填（cx_fld.nullable=0），选项来自加工企业表；
      // 提交时按名称反查企业 id，与名称一并落库（台账 enterprise_id / enterprise_name 两列都要写）
      const enterpriseName = String(this.form.enterprise_name || '').trim()
      const enterprise = enterpriseName
        ? this.enterprises.find(function (e) { return e.value === enterpriseName })
        : null
      const d = {
        sourceType: this.sourceType,
        // 原料批次号：沿用步骤三预览的编号，避免预览与实际落库不一致
        material_batch_id: this.previewNo || this.newRawBatchNo(),
        farm_batch_id: this.sourceType === 'system'
          ? (this.selectedBatch ? this.selectedBatch.id : '')
          : this.manual.farm_batch_id,
        supplier: this.sourceType === 'system'
          ? (this.selectedBatch ? this.selectedBatch.farm : '')
          : this.manual.supplier,
        variety: variety,
        quantity_kg: this.form.quantity_kg,
        storage_date: this.form.storage_date,
        product_type: this.form.product_type,
        transport_method: this.form.transport_method,
        booking_no: this.form.booking_no,
        enterprise_name: enterpriseName,
        enterprise_id: enterprise ? enterprise.id : '',
        remark: this.form.remark
      }
      try
      {
        uni.showLoading({ title: '生成中…' })
        const res = await uni.$g.api.createRawBatch(d)
        uni.hideLoading()
        const ico = this.sourceType === 'system' ? '✅' : '⚠️'
        const comp = this.sourceType === 'system' ? '合规原料' : '非合规原料'
        const src = this.sourceType === 'system' ? '养殖系统关联' : '手动录入（非系统内原料）'
        const no = (res && res.material_batch_id) ? res.material_batch_id : this.newRawBatchNo()
        uni.showModal({
          title: '原料批次已生成',
          content: '批次号　' + no + '\n来源：' + src + ' · 合规状态：' + comp + (ico === '⚠️' ? '\n（非合规原料不可使用地理标志）' : ''),
          showCancel: false,
          confirmText: '完成',
          success: () =>
          {
            uni.navigateBack({ delta: 1 })
          }
        })
      }
      catch (e)
      {
        uni.hideLoading()
        console.error('生成原料批次失败:', e)
        uni.showToast({ title: '生成失败，请重试', icon: 'none' })
      }
    }
  }
}
</script>
