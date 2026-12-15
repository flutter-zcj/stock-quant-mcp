<style lang="scss" scoped>
.gc-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.gc-content { display: flex; flex: 1; flex-direction: column; gap: 20rpx; padding: 16rpx 0 160rpx; }
.batch-card { overflow: hidden; border: 1rpx solid #e9eef5; margin: 0 32rpx; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.batch-row { display: flex; align-items: center; gap: 20rpx; padding: 28rpx; border-bottom: 1rpx solid #f0f0f0; }
.batch-row .b-ico { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; background: #e6f7f3; font-size: 34rpx; color: #0a7e73; border-radius: 18rpx; }
.batch-row .b-main { flex: 1; min-width: 0; }
.batch-row .b-t { overflow: hidden; font-size: 26rpx; line-height: 1.4; color: #8c8c8c; word-break: break-all; }
.batch-row .b-val { overflow: hidden; margin-top: 6rpx; font-size: 30rpx; font-weight: 600; line-height: 1.4; color: #262626; word-break: break-all; }
.batch-row .b-arw { font-size: 34rpx; color: #b6bcc7; }
.gc-seg { display: flex; padding: 6rpx; margin: 4rpx 32rpx 0; background: #eef0f3; border-radius: 14rpx; }
.gc-seg .seg-item { flex: 1; padding: 16rpx 0; font-size: 28rpx; color: #595959; text-align: center; border-radius: 10rpx; }
.gc-seg .seg-item.active { background: #fff; font-weight: 600; color: #1890ff; box-shadow: 0 2rpx 6rpx rgba(10, 32, 81, 0.06); }
.grp-title { display: flex; align-items: center; gap: 16rpx; box-sizing: border-box; padding: 20rpx 24rpx; margin: 16rpx 32rpx 0; background: #fff; font-size: 30rpx; font-weight: 600; line-height: 1; color: #333; }
.grp-title::before { flex-shrink: 0; width: 8rpx; height: 32rpx; background: #1890ff; content: ''; border-radius: 4rpx; }
.grp-title .req-tag { padding: 4rpx 14rpx; border: 1rpx solid #ffccc7; margin-left: auto; background: #fff1f0; font-size: 20rpx; font-weight: 600; color: #f5222d; border-radius: 999rpx; }
.form { overflow: hidden; border: 1rpx solid #e9eef5; margin: 16rpx 32rpx 0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.field { display: flex; align-items: center; gap: 8rpx; padding: 24rpx 28rpx; border-bottom: 1rpx solid #f5f5f5; }
.field:last-child { border-bottom: none; }
.field.has-warn { background: #fff1f0; }
.f-label { flex-shrink: 0; width: 176rpx; font-size: 28rpx; color: #595959; }
.f-label .req { color: #f5222d; }
.f-con { display: flex; flex: 1; align-items: center; justify-content: flex-end; gap: 8rpx; min-width: 0; }
.f-input { flex: 1; min-width: 0; font-size: 28rpx; color: #262626; text-align: right; }
.f-input.ph { color: #b6bcc7; }
.f-unit { flex-shrink: 0; font-size: 24rpx; color: #8c8c8c; }
.f-select-row { font-size: 28rpx; color: #262626; }
.f-select-row .ph { color: #b6bcc7; }
.f-arw { font-size: 30rpx; color: #b6bcc7; }
.f-tip { margin-top: 10rpx; font-size: 22rpx; }
.f-tip.danger { color: #f5222d; }
.f-tip.warn { color: #fa8c16; }
.rate-col { display: flex; flex-direction: column; align-items: flex-end; justify-content: center; }
.rate-row { display: flex; align-items: center; gap: 12rpx; }
.rate-val { font-size: 34rpx; font-weight: 700; font-variant-numeric: tabular-nums; }
.rate-val.empty { color: #8c8c8c; }
.rate-val.ok { color: #52c41a; }
.rate-val.low { color: #fa8c16; }
.rate-tip { margin-top: 6rpx; font-size: 22rpx; line-height: 1.4; color: #8c8c8c; text-align: right; }
.photo-card { padding: 24rpx; border: 1rpx solid #e9eef5; margin: 16rpx 32rpx 0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.upload-scan { display: flex; align-items: center; justify-content: center; gap: 12rpx; padding: 40rpx 0; border: 2rpx dashed #b3e0ff; background: #f0f8ff; font-size: 28rpx; color: #1890ff; border-radius: 14rpx; }
.photo-strip { display: flex; flex-wrap: wrap; gap: 16rpx; padding: 20rpx 2rpx 0; }
.photo-box { position: relative; overflow: hidden; width: 156rpx; height: 156rpx; border: 1rpx solid #eee; border-radius: 12rpx; }
.photo-box image { width: 100%; height: 100%; object-fit: cover; }
.photo-del { position: absolute; right: 4rpx; top: 4rpx; width: 40rpx; height: 40rpx; background: rgba(0,0,0,0.55); font-size: 24rpx; line-height: 40rpx; color: #fff; text-align: center; border-radius: 999rpx; }
.proof-note { padding: 16rpx 20rpx; border: 1rpx solid #fa8c16; margin-top: 20rpx; background: #fffbe6; font-size: 24rpx; line-height: 1.5; color: #b06a08; border-radius: 10rpx; }
.photo-count { padding: 16rpx 2rpx 2rpx; font-size: 22rpx; color: #8c8c8c; }
.pane { padding: 0 0 20rpx; }
.pane-hide { display: none; }
.med-search { display: flex; gap: 16rpx; padding: 20rpx 28rpx; border: 1rpx solid #e4e9f0; margin: 0 32rpx; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.med-search .s-ico { font-size: 28rpx; color: #8c8c8c; }
.med-search .s-input { flex: 1; min-width: 0; font-size: 28rpx; }
.med-list { margin: 16rpx 32rpx 0; }
.med-card { overflow: hidden; border: 1rpx solid #e9eef5; margin-bottom: 20rpx; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.med-head { display: flex; align-items: center; gap: 16rpx; padding: 24rpx 28rpx 6rpx; }
.med-t { flex: 1; min-width: 0; font-size: 30rpx; font-weight: 600; color: #262626; }
.med-status { display: flex; flex-shrink: 0; gap: 10rpx; }
.med-meta { display: flex; flex-wrap: wrap; gap: 6rpx 24rpx; padding: 6rpx 28rpx 0; font-size: 24rpx; color: #8c8c8c; }
.med-meta b { font-weight: 600; color: #262626; }
.med-ops { display: flex; align-items: stretch; border-top: 1rpx solid #f0f0f0; margin-top: 16rpx; background: #fbfcfe; }
.med-op { display: flex; flex: 1; align-items: center; justify-content: center; padding: 20rpx 0; font-size: 28rpx; color: #595959; }
.med-op + .med-op { border-left: 1rpx solid #f0f0f0; }
.med-op.edit { color: #1890ff; }
.med-op.del { color: #f5222d; }
.action-bar { display: flex; gap: 20rpx; padding: 8rpx 32rpx 20rpx; }
.action-bar .act-btn { display: flex; flex: 1; align-items: center; justify-content: center; padding: 26rpx 0; font-size: 30rpx; font-weight: 600; border-radius: 16rpx; }
.action-bar .act-btn.primary { background: #1890ff; color: #fff; }
.action-bar .act-btn.primary.disabled { background: #b8c6d8; color: #fff; }
.action-bar .act-btn.plain { border: 1rpx solid #91caff; background: #fff; color: #1890ff; }
.bs-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 900; background: rgba(0, 0, 0, 0.45); }
.bs-sheet { position: fixed; display: flex; flex-direction: column; left: 0; right: 0; bottom: 0; z-index: 901; box-sizing: border-box; max-height: 80vh; padding: 0 32rpx calc(32rpx + env(safe-area-inset-bottom)); background: #fff; box-shadow: 0 -12rpx 40rpx rgba(23, 33, 58, 0.12); border-radius: 28rpx 28rpx 0 0; }
.bs-head { display: flex; flex-shrink: 0; align-items: center; padding: 32rpx 0 24rpx; }
.bs-title { flex: 1; font-size: 32rpx; font-weight: 600; color: #262626; }
.bs-close { padding: 0 8rpx; font-size: 32rpx; line-height: 1; color: #b6bcc7; }
.bs-picks { display: flex; flex-shrink: 0; gap: 20rpx; padding-bottom: 24rpx; }
.bs-picks .bs-pick { flex: 1; min-width: 0; }
.bs-chip { display: flex; align-items: center; gap: 10rpx; box-sizing: border-box; min-width: 0; height: 80rpx; padding: 0 20rpx; background: #f4f7fc; border-radius: 14rpx; }
.bs-chip-k { flex-shrink: 0; font-size: 24rpx; color: #8c8c8c; }
.bs-chip-v { flex: 1; overflow: hidden; min-width: 0; font-size: 28rpx; font-weight: 600; color: #262626; white-space: nowrap; text-overflow: ellipsis; }
.bs-chip-a { flex-shrink: 0; font-size: 24rpx; color: #b6bcc7; }
.bs-list { flex: 1; min-height: 0; max-height: 46vh; border-top: 1rpx solid #f0f0f0; }
.bs-item { display: flex; align-items: center; gap: 20rpx; padding: 24rpx 12rpx; border-bottom: 1rpx solid #f5f5f5; border-radius: 12rpx; }
.bs-item.active { background: #f0f7ff; }
.bs-item-main { flex: 1; min-width: 0; }
.bs-item-no { font-size: 30rpx; font-weight: 600; line-height: 1.4; color: #262626; word-break: break-all; }
.bs-item.active .bs-item-no { color: #1890ff; }
.bs-item-sub { margin-top: 6rpx; font-size: 24rpx; color: #8c8c8c; }
.bs-item-ck { flex-shrink: 0; font-size: 32rpx; color: #1890ff; }
.bs-list-empty { padding: 80rpx 0; font-size: 26rpx; color: #b6bcc7; text-align: center; }
.bs-foot { display: flex; flex-shrink: 0; gap: 20rpx; padding-top: 28rpx; }
.bs-foot .ds-btn { flex: 1; min-width: 0; }
</style>

<template>
  <view class="gc-page">
    <!-- 顶部导航（蓝渐变 · 含返回） -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">生产数据采集</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="gc-content">
      <!-- 关联批次 + 采集日期 -->
      <view class="batch-card">
        <!-- 关联批次：点击打开「海域 › 养殖场 › 批次」选择面板 -->
        <view class="batch-row" @click="openBatchSheet">
          <view class="b-ico">🐚</view>
          <view class="b-main">
            <view class="b-t">{{ cascadePathText || '关联批次（海域 › 养殖场 › 批次）' }}</view>
            <view class="b-val">{{ batch || '请选择关联批次' }}</view>
          </view>
          <view class="b-arw">›</view>
        </view>
        <picker
          mode="date"
          :value="date"
          @change="onDateChange"
        >
          <view class="ds-kv">
            <text class="k">采集日期</text>
            <text class="v">{{ date }}</text>
          </view>
        </picker>
      </view>

      <!-- 视图切换：生长记录 / 用药记录 -->
      <view class="gc-seg">
        <view
          class="seg-item"
          :class="{ active: pane === 'prod' }"
          @click="switchPane('prod')"
        >生长记录</view>
        <view
          class="seg-item"
          :class="{ active: pane === 'med' }"
          @click="switchPane('med')"
        >用药记录</view>
      </view>

      <!-- ==== 视图一：生长记录采集 ==== -->
      <view class="pane" :class="{ 'pane-hide': pane !== 'prod' }">
        <!-- 关联养殖设施 + 天气 -->
        <view class="form">
          <view class="field">
            <label class="f-label"><span class="req">*</span>养殖设施</label>
            <view class="f-con">
              <picker
                :range="facilityChoices"
                range-key="text"
                @change="onFacilityChange"
              >
                <view class="f-select-row">{{ facility || '请选择养殖设施' }}<text class="f-arw"> ›</text></view>
              </picker>
            </view>
          </view>
          <view class="field">
            <label class="f-label">天气</label>
            <view class="f-con">
              <picker :range="weatherChoices" @change="onWeatherChange">
                <view class="f-select-row">{{ weather || '请选择天气' }}<text class="f-arw"> ›</text></view>
              </picker>
            </view>
          </view>
        </view>

        <!-- 水环境指标 -->
        <view class="grp-title">水环境指标</view>
        <view class="form">
          <view class="field">
            <label class="f-label">水温</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="env.temp"
                type="digit"
                placeholder="0.0"
                placeholder-class="ph"
              >
              <text class="f-unit">℃</text>
            </view>
          </view>
          <view class="field" :class="{ 'has-warn': doWarn }">
            <label class="f-label">溶解氧</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="env.do"
                type="digit"
                placeholder="0.00"
                placeholder-class="ph"
                @input="checkEnv"
              >
              <text class="f-unit">mg/L</text>
            </view>
          </view>
          <view
            class="field"
            v-if="doWarn"
            style="padding:0 28rpx 20rpx; border-bottom:none; border-top:1rpx solid #f5f5f5;"
          >
            <!-- 注意：此处不可写 `&lt;3`——uni 编译 mp-weixin 时会把实体解码回裸 `<`，
                 导致 WXML 报 unexpected character `3`，故用全角「＜」 -->
            <view class="f-tip danger">溶氧 ＜3mg/L，需立即增氧（BR-09）</view>
          </view>
          <view class="field" :class="{ 'has-warn': phWarn }">
            <label class="f-label">pH值</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="env.ph"
                type="digit"
                placeholder="0.00"
                placeholder-class="ph"
                @input="checkEnv"
              >
              <text class="f-unit">-</text>
            </view>
          </view>
          <view
            class="field"
            v-if="phWarn"
            style="padding:0 28rpx 20rpx; border-bottom:none; border-top:1rpx solid #f5f5f5;"
          >
            <view class="f-tip warn">pH 超出 6.5-8.5 适宜范围</view>
          </view>
          <view class="field">
            <label class="f-label">氨氮</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="env.nh"
                type="digit"
                placeholder="0.000"
                placeholder-class="ph"
              >
              <text class="f-unit">mg/L</text>
            </view>
          </view>
        </view>

        <!-- 生长测量 -->
        <view class="grp-title">生长测量</view>
        <view class="form">
          <view class="field">
            <label class="f-label"><span class="req">*</span>采样数量</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="measure.sample"
                type="number"
                placeholder="0"
                placeholder-class="ph"
              >
              <text class="f-unit">只</text>
            </view>
          </view>
          <view class="field">
            <label class="f-label"><span class="req">*</span>平均壳长</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="measure.avgLength"
                type="digit"
                placeholder="0.00"
                placeholder-class="ph"
              >
              <text class="f-unit">cm</text>
            </view>
          </view>
          <view class="field">
            <label class="f-label"><span class="req">*</span>平均体重</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="measure.avgWeight"
                type="digit"
                placeholder="0.00"
                placeholder-class="ph"
              >
              <text class="f-unit">g</text>
            </view>
          </view>
          <view class="field">
            <label class="f-label"><span class="req">*</span>肉重</label>
            <view class="f-con">
              <input
                class="f-input"
                v-model="measure.meatWeight"
                type="digit"
                placeholder="0.00"
                placeholder-class="ph"
              >
              <text class="f-unit">g</text>
            </view>
          </view>
          <view class="field">
            <label class="f-label">倍性</label>
            <view class="f-con">
              <picker
                :range="ploidyChoices"
                range-key="text"
                @change="onPloidyChange"
              >
                <view class="f-select-row">{{ ploidyText }}<text class="f-arw"> ›</text></view>
              </picker>
            </view>
          </view>
          <view class="field">
            <label class="f-label">出肉率（%）</label>
            <view class="f-con rate-col">
              <view class="rate-row">
                <text class="rate-val" :class="rateClass">{{ rateText }}</text>
                <text class="ds-tag" :class="rateTagClass">{{ rateTagText }}</text>
              </view>
              <view class="rate-tip">肉重 ÷ 体重 ×100%；标准：二倍体≥18% / 三倍体≥22%</view>
            </view>
          </view>
        </view>

        <!-- 佐证照片：必拍 -->
        <view class="grp-title">佐证照片<text class="req-tag">必拍</text></view>
        <view class="photo-card">
          <view class="upload-scan" @click="addPhoto">📷 拍摄蚝串与尺子 / 秤合影</view>
          <view class="photo-strip" v-if="photos.length">
            <view
              class="photo-box"
              :key="i"
              v-for="(p, i) in photos"
            >
              <image :src="p" mode="aspectFill"></image>
              <view class="photo-del" @click="removePhoto(i)">✕</view>
            </view>
          </view>
          <view class="proof-note" v-if="!photos.length">⚠️ 必须上传至少 1 张佐证照片（蚝串与尺子 / 秤合影），方可提交</view>
          <view class="photo-count">{{ photos.length }}/9 张 · 照片将压缩后上传</view>
        </view>

        <!-- 留痕 -->
        <view class="grp-title">留痕信息</view>
        <view class="form">
          <view class="ds-kv">
            <text class="k">操作人</text>
            <text class="v">{{ operator }}</text>
          </view>
          <view class="ds-kv">
            <text class="k">GPS</text>
            <text class="v mono">{{ gps || '定位中…' }}</text>
          </view>
        </view>

        <!-- 提交生长数据 / 查看趋势 -->
        <view class="action-bar">
          <view
            class="act-btn primary"
            :class="{ disabled: !photos.length }"
            @click="submitGrowth()"
          >提交生长数据</view>
          <view class="act-btn plain" @click="showTrend">查看趋势</view>
        </view>
      </view>

      <!-- ==== 视图二：用药记录 ==== -->
      <view class="pane" :class="{ 'pane-hide': pane !== 'med' }">
        <view class="med-search">
          <text class="s-ico">🔍</text>
          <input
            class="s-input"
            :value="medKeyword"
            placeholder="搜索用药名称 / 区域"
            placeholder-class="ph"
            @input="onMedSearch"
          >
        </view>

        <view class="med-list" v-if="medList.length">
          <view
            class="med-card"
            :key="m.id || i"
            v-for="(m, i) in medList"
          >
            <view class="med-head">
              <text class="med-t">{{ m.drug }}</text>
              <view class="med-status">
                <text class="ds-tag blue">{{ m.withdraw > 0 ? '休药期 ' + m.withdraw + ' 天' : '无休药期' }}</text>
                <text class="ds-tag org" v-if="m.disease">{{ m.disease }}</text>
              </view>
            </view>
            <view class="med-meta">
              <text>{{ m.time }}</text>
              <text>{{ m.pond }}</text>
            </view>
            <view class="med-meta">
              <b>{{ m.dose }}</b>
              <text>处方 {{ m.prescriber }}</text>
            </view>
            <view class="med-ops">
              <view class="med-op edit" @click="goEditMed(m)">编辑</view>
              <view class="med-op del" @click="delMed(m)">删除</view>
            </view>
          </view>
        </view>

        <view class="ds-empty" v-else>
          <view class="e-ico">
            <text>💊</text>
          </view>
          <text class="e-txt">该批次暂无用药记录</text>
          <text class="e-sub">{{ batch ? '点击下方按钮为本批次新增' : '请先选择关联批次' }}</text>
        </view>

        <view class="ds-btn-bar">
          <view class="ds-btn primary block" @click="goAddMed">＋ 新增用药记录</view>
        </view>
      </view>
    </view>

    <!-- 关联批次选择面板：海域 / 养殖场 二级筛选 + 批次整行列表
         不用原生 multiSelector —— 三列各占屏宽 1/3，长批次号会被截断看不到全部 -->
    <view
      class="bs-mask"
      v-if="sheetOpen"
      @click="closeBatchSheet"
    ></view>
    <view class="bs-sheet" v-if="sheetOpen">
      <view class="bs-head">
        <text class="bs-title">选择关联批次</text>
        <text class="bs-close" @click="closeBatchSheet">✕</text>
      </view>

      <!-- 分类：海域 › 养殖场（选中后者决定下面批次列表的范围） -->
      <view class="bs-picks">
        <picker
          class="bs-pick"
          :range="seaNames"
          :value="sheetSea"
          @change="onSheetSea"
        >
          <view class="bs-chip">
            <text class="bs-chip-k">海域</text>
            <text class="bs-chip-v">{{ seaNames[sheetSea] || '暂无' }}</text>
            <text class="bs-chip-a">▾</text>
          </view>
        </picker>
        <picker
          class="bs-pick"
          :range="farmNames"
          :value="sheetFarm"
          @change="onSheetFarm"
        >
          <view class="bs-chip">
            <text class="bs-chip-k">养殖场</text>
            <text class="bs-chip-v">{{ farmNames[sheetFarm] || '暂无' }}</text>
            <text class="bs-chip-a">▾</text>
          </view>
        </picker>
      </view>

      <!-- 批次列表：整行展示完整批次号，长串换行不截断 -->
      <scroll-view class="bs-list" scroll-y>
        <view
          class="bs-item"
          :class="{ active: i === sheetBatch }"
          :key="b.id"
          v-for="(b, i) in sheetBatches"
          @click="sheetBatch = i"
        >
          <view class="bs-item-main">
            <view class="bs-item-no">{{ b.short }}</view>
            <view class="bs-item-sub">{{ b.varietyText }}</view>
          </view>
          <text class="bs-item-ck" v-if="i === sheetBatch">✓</text>
        </view>
        <view class="bs-list-empty" v-if="!sheetBatches.length">该养殖场暂无养殖批次</view>
      </scroll-view>

      <view class="bs-foot">
        <view class="ds-btn gray block" @click="closeBatchSheet">取消</view>
        <view class="ds-btn primary block" @click="confirmBatchSheet">确定</view>
      </view>
    </view>
  </view>
</template>

<script>
import '../../http/GrowthForm.js'
// WGS84 → GCJ02 纠偏（与打卡页同一口径，避免依赖地图 key）
import { wgs84ToGcj02 } from '../../utils/Geo.js'

/**
 * 组件名称：GrowthCollect
 * 功能说明：「生产数据采集」页，100%还原原型 生长数据采集.html。
 *   - 顶部「关联批次」级联选择（海域 › 养殖场 › 批次）+ 「采集日期」picker，
 *     底部「生长记录 / 用药记录」分视图片段切换
 *   - 生长记录：养殖设施、天气、水环境指标（溶解氧<3 / pH 超范围实时告警）、生长测量
 *                （采样数量/平均壳长/平均体重/肉重必填，倍性、出肉率自动计算+达标判定）、
 *                佐证照片（必拍≥1 张，最多 9 张）、留痕（操作人/GPS）、
 *                提交生长数据 + 查看趋势
 *   - 用药记录：**只展示所选批次的记录**（按 batch_id 过滤）、关键字搜索、
 *                记录卡片（休药期/病害标签）、编辑/删除、＋新增用药记录（带入当前批次号）
 *   - **提交生长数据 / 查看趋势 / 用药记录 / 养殖设施 一律以顶部当前所选批次为准**：
 *     切换批次即刷新用药记录、重载养殖设施范围并重置生长记录表单；查看趋势把批次 id 带到趋势页按批次取数
 *   - 关联批次选择用底部弹层（海域 › 养殖场 › 批次），批次列表整行展示，长批次号不会被截断
 *   - 全部数据对接真实实体表（aqu_sea_area / aqu_farm / aqu_culture_batch /
 *     aqu_facility_structure / aqu_growth_data / aqu_medication_record），通过 uni.cxapp.DataSvr 读写
 * 研发时间：2026/09/15
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} pane - 当前视图段（prod-生长记录 / med-用药记录）
 * @prop {String} batch - 当前关联批次展示文本（批次号 · 品种（阶段））
 * @prop {Number} batchId - 当前批次 id（aqu_culture_batch.id，用药记录过滤与生长数据提交用）
 * @prop {String} batchNo - 当前批次号（batch_no）
 * @prop {Object} cascade - 级联树（海域 › 养殖场 › 批次）
 * @prop {Array} selIndex - 已确认选择的游标（展示、用药记录与设施过滤的准据）
 * @prop {Boolean} sheetOpen - 关联批次选择面板是否展开
 * @prop {Number} sheetSea - 面板草稿游标·海域
 * @prop {Number} sheetFarm - 面板草稿游标·养殖场
 * @prop {Number} sheetBatch - 面板草稿游标·批次
 * @prop {String} date - 采集日期
 * @prop {String} facility - 当前养殖设施值
 * @prop {Array} facilityChoices - 养殖设施下拉选项（按所选批次过滤）
 * @prop {String} weather - 当前天气
 * @prop {Array} weatherChoices - 天气下拉选项
 * @prop {String} ploidy - 倍性（diploid-二倍体 / triploid-三倍体）
 * @prop {Array} ploidyChoices - 倍性下拉选项
 * @prop {Object} env - 水环境指标（temp/do/ph/nh）
 * @prop {Boolean} doWarn - 溶氧过低是否告警（<3mg/L）
 * @prop {Boolean} phWarn - pH 是否超出适宜范围告警
 * @prop {Object} measure - 生长测量值（sample/avgLength/avgWeight/meatWeight/maxLength/minLength）
 * @prop {Array} photos - 佐证照片本地路径（最多 9 张）
 * @prop {String} operator - 操作人留痕
 * @prop {String} gps - GPS 定位留痕
 * @prop {String} medKeyword - 用药记录搜索关键字
 * @prop {Array} medList - 用药记录列表
 *
 * 事件说明：
 * @event onLoad - 页面加载，初始化日期/批次级联/用药记录/定位
 * @event loadChoices - 加载批次级联（海域 › 养殖场 › 批次）并应用第一个批次
 * @event loadFacilities - 按所选批次加载养殖设施下拉选项
 * @event openBatchSheet / closeBatchSheet - 打开/关闭关联批次选择面板
 * @event onSheetSea / onSheetFarm - 面板内切换海域/养殖场（下级重置）
 * @event confirmBatchSheet - 面板确认，切换当前批次并刷新用药记录与设施范围
 * @event applyBatch - 应用所选批次（记录 id / 批次号 / 展示文本，切换批次时重置成长表单）
 * @event resetGrowthForm - 重置生长记录表单（水环境/生长测量/照片/天气/倍性）
 * @event onUnload - 页面卸载，解绑用药记录刷新事件
 * @event locate - 定位留痕 GPS
 * @event switchPane - 视图段切换
 * @event checkEnv - 水环境指标实时校验（溶氧/pH 告警）
 * @event addPhoto / removePhoto - 佐证照片拍摄/选择与移除
 * @event loadMed - 加载当前批次的用药记录列表
 * @event submitGrowth / doSubmitGrowth - 生长数据校验与提交（未选批次直接拦截）
 * @event showTrend - 查看当前所选批次的生长趋势
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/15     毛健康      按原型彻底重做（原为列表页，原型为采集表单页）
 * 2026/10/12     毛健康      操作人去硬编码，改取登录态（uni.cxapp.UserMethod.getUser）
 * 2026/10/13     毛健康      字段中文名对齐 cx_fld（表 aqu_growth_data）：浮排/浮筏→养殖设施、
 *                         养殖批次→关联批次、溶氧→溶解氧、pH→pH值、样本量→采样数量（单位改为「只」）、
 *                         平均肉重→肉重、出肉率（自动）→出肉率（%）；
 *                         删除「最大壳长 / 最小壳长」——aqu_growth_data 中无对应列（原型字段），
 *                         原先提交时会带上不存在的列 max_shell_length / min_shell_length
 * 2026/10/13     毛健康      ① 关联批次改为三级级联选择（海域 › 养殖场 › 批次，multiSelector 三级联动）；
 *                         ② 用药记录只查所选批次（原为查全表），批次切换即刷新；
 *                         ③ 新增用药记录 / 查看趋势改用当前批次号（不再从展示文本里切）；
 *                         ④ 监听 refresh-drug-list / refresh-drug-record，新增/编辑用药记录返回后自动刷新
 * 2026/10/13     毛健康      ⑤ 查看趋势带批次 id（batchId）跳转，趋势页据此只取当前批次（原仅带批次号，
 *                         且趋势页未接收参数 → 永远显示最近有数据的批次）；
 *                         ⑥ 提交生长数据 / 查看趋势 未选批次时直接拦截并提示；
 *                         ⑦ 切换批次时自动重置生长记录表单（水环境/生长测量/照片/天气/倍性），
 *                         避免把上一批次的录入数据提交到当前批次
 * 2026/10/13     毛健康      ⑧ 养殖设施下拉按所选批次过滤（原为全库 622 条）：优先本批次在用设施，
 *                         无则退回该批次所属养殖场的设施；批次切换即重载
 *                         ⑨ 关联批次选择改为底部弹层（海域/养殖场二级筛选 + 批次整行列表）：
 *                         原生 multiSelector 三列各占屏宽 1/3，长批次号会被截断看不到全部；
 *                         批次行允许换行，完整「批次号 · 品种（阶段）」全部可见
 * 2026/10/14     毛健康      定位留痕与打卡页统一口径：取 wgs84 后用 utils/Geo.js 本地纠偏为
 *                         GCJ02（原直接展示 wgs84 原始值，与后台地图坐标系不一致）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'GrowthCollect',

  data()
  {
    return {
      pane: 'prod',
      // 批次 / 采集日期（batch = 展示文本；batchId/batchNo 供用药记录过滤与提交使用）
      batch: '',
      batchId: null,
      batchNo: '',
      // 关联批次三级级联：海域 › 养殖场 › 批次
      cascade: { seas: [] },
      // 已确认选择的游标（决定展示文本 / 用药记录与养殖设施过滤）
      selIndex: [0, 0, 0],
      // 选择面板（底部弹层）状态：草稿游标，点「确定」才落到 selIndex
      sheetOpen: false,
      sheetSea: 0,
      sheetFarm: 0,
      sheetBatch: 0,
      // 批次已应用标记 + 当前表单所属批次 id（用于「切换批次即重置表单」判断）
      batchApplied: false,
      formBatchId: null,
      date: '',
      // 养殖设施 / 天气 / 倍性
      facility: '',
      facilityChoices: [],
      weather: '',
      weatherChoices: ['晴', '多云', '阴', '小雨', '中雨'],
      ploidy: 'diploid',
      ploidyChoices: [
        { value: 'diploid', text: '二倍体' },
        { value: 'triploid', text: '三倍体' }
      ],
      // 水环境指标
      env: { temp: '', do: '', ph: '', nh: '' },
      // 水环境告警（溶氧<3 / pH 超范围）
      doWarn: false,
      phWarn: false,
      // 生长测量
      measure: { sample: '', avgLength: '', avgWeight: '', meatWeight: '' },
      // 佐证照片（临时本地路径）
      photos: [],
      // 留痕
      operator: '',
      gps: '',
      // 用药记录
      medKeyword: '',
      medList: []
    }
  },

  computed:
  {
    /**
     * 出肉率（%）：平均肉重 ÷ 平均体重 ×100
     * @returns {Number} 出肉率
     */
    rate()
    {
      const meat = parseFloat(this.measure.meatWeight)
      const body = parseFloat(this.measure.avgWeight)
      return meat > 0 && body > 0 ? (meat / body * 100) : 0
    },
    /**
     * 出肉率判定（达标阈值：二倍体≥18% / 三倍体≥22%）
     * @returns {String} 'empty' | 'ok' | 'low'
     */
    rateState()
    {
      if (!(this.rate > 0)) return 'empty'
      const std = this.ploidy === 'triploid' ? 22 : 18
      return this.rate >= std ? 'ok' : 'low'
    },

    /**
     * 出肉率文本（保留两位小数并带 %，无数据显示 --）
     * @returns {String} 出肉率文本
     */
    rateText()
    {
      return this.rate > 0 ? this.rate.toFixed(2) + '%' : '--'
    },

    /**
     * 出肉率状态对应的样式类
     * @returns {Object} 样式类对象（empty / ok / low）
     */
    rateClass()
    {
      return { empty: 'empty', ok: 'ok', low: 'low' }[this.rateState]
    },

    /**
     * 出肉率标签文案（待计算 / 达标 / 低于标准）
     * @returns {String} 标签文案
     */
    rateTagText()
    {
      if (this.rateState === 'empty') return '待计算'
      const stdText = this.ploidy === 'triploid' ? '三倍体≥22%' : '二倍体≥18%'
      return this.rateState === 'ok' ? '达标（' + stdText + '）' : '低于标准（' + stdText + '）'
    },

    /**
     * 出肉率标签样式类
     * @returns {String} 样式类（gray / green / org）
     */
    rateTagClass()
    {
      return { empty: 'gray', ok: 'green', low: 'org' }[this.rateState]
    },

    /**
     * 倍性展示文本（二倍体 / 三倍体）
     * @returns {String} 倍性文本
     */
    ploidyText()
    {
      const it = this.ploidyChoices.find((c) => c.value === this.ploidy) || this.ploidyChoices[0]
      return it.text
    },
    /**
     * 已选批次的归属路径「海域 › 养殖场」（展示在批次行标题上，体现分类层级）
     * @returns {String} 路径文本；未选批次时为空串
     */
    cascadePathText()
    {
      const sel = this.pickByIndex(this.selIndex)
      return sel && sel.sea && sel.farm ? sel.sea.text + ' › ' + sel.farm.text : ''
    },
    /**
     * 海域文本列表（选择面板第一级）
     * @returns {Array<String>} 海域名
     */
    seaNames()
    {
      return ((this.cascade && this.cascade.seas) || []).map((s) => s.text)
    },
    /**
     * 选择面板当前海域下的养殖场节点
     * @returns {Array} 养殖场节点数组
     */
    sheetFarms()
    {
      const seas = (this.cascade && this.cascade.seas) || []
      const sea = seas[this.sheetSea]
      return (sea && sea.farms) || []
    },
    /**
     * 养殖场文本列表（选择面板第二级）
     * @returns {Array<String>} 养殖场名
     */
    farmNames()
    {
      return this.sheetFarms.map((f) => f.text)
    },
    /**
     * 选择面板当前养殖场下的批次节点（列表整行展示，长批次号不截断）
     * @returns {Array} 批次节点数组
     */
    sheetBatches()
    {
      const farm = this.sheetFarms[this.sheetFarm]
      return (farm && farm.batches) || []
    }
  },

  onLoad()
  {
    this.date = this.today()
    this.operator = this.currentOperator()
    // 级联选项加载完成后会 applyBatch() 默认选中第一个批次并加载其用药记录
    this.loadChoices()
    // 新增/编辑用药记录返回后刷新当前批次的记录（drugAdd / drugEdit 提交成功时 emit）
    uni.$on('refresh-drug-list', this.loadMed)
    uni.$on('refresh-drug-record', this.loadMed)
    this.locate()
  },

  onUnload()
  {
    uni.$off('refresh-drug-list', this.loadMed)
    uni.$off('refresh-drug-record', this.loadMed)
  },

  methods:
  {
    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 当前登录用户名（留痕，取自 zhpub 登录态）
     * @returns {String} 操作人姓名
     */
    currentOperator()
    {
      const u = (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
      return u.name || u.namec || u.username || ''
    },

    /**
     * 今日日期（YYYY-MM-DD）
     * @returns {String} 今日日期
     */
    today()
    {
      const d = new Date()
      return d.getFullYear() + '-' +
        ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
        ('0' + d.getDate()).slice(-2)
    },

    /**
     * 加载关联批次级联（海域 › 养殖场 › 批次），默认选中第一个批次
     * 养殖设施下拉随批次联动，由 applyBatch() → loadFacilities() 加载
     */
    async loadChoices()
    {
      try
      {
        const cascade = await uni.$g.api.getBatchCascade()
        this.cascade = cascade || { seas: [] }
        this.selIndex = [0, 0, 0]
        this.applyBatch()
      }
      catch (e)
      {
        console.error('加载采集选项失败:', e)
      }
    },

    /**
     * 加载养殖设施下拉选项（按所选批次过滤）
     * @param {Number} batchId - 所选批次 id（优先取本批次在用设施）
     * @param {Number} farmId  - 所选批次所属养殖场 id（批次未绑定设施时的兜底范围）
     */
    async loadFacilities(batchId, farmId)
    {
      try
      {
        const list = await uni.$g.api.getFacilityOptions(batchId, farmId)
        this.facilityChoices = list || []
        // 原选择仍在新范围内则保留，否则取第一个（切换批次后设施范围会变）
        const keep = this.facilityChoices.some((f) => f.value === this.facility)
        if (!keep) this.facility = this.facilityChoices.length ? this.facilityChoices[0].value : ''
      }
      catch (e)
      {
        console.error('加载养殖设施选项失败:', e)
        this.facilityChoices = []
        this.facility = ''
      }
    },

    /**
     * 定位留痕 GPS
     * 取 wgs84 原始坐标后本地纠偏为 GCJ02（与打卡页同一口径，不依赖地图 key）
     */
    locate()
    {
      uni.getLocation({
        type: 'wgs84',
        success: (res) =>
        {
          if (res && res.latitude)
          {
            const gcj = wgs84ToGcj02(res.longitude, res.latitude)
            this.gps = gcj.latitude.toFixed(4) + '°N, ' + gcj.longitude.toFixed(4) + '°E'
          }
        },
        fail: () =>
        {
          this.gps = '未授权定位'
        }
      })
    },

    /**
     * 切换页签（生产数据 / 用药记录），切到用药记录时刷新列表
     * @param {String} p - 页签标识（prod 生产数据 / med 用药记录）
     */
    switchPane(p)
    {
      this.pane = p
      if (p === 'med') this.loadMed()
    },

    /**
     * 按游标取级联节点（海域 / 养殖场 / 批次）
     * @param {Array<Number>} idx - [海域, 养殖场, 批次] 下标
     * @returns {Object|null} { sea, farm, batch }；越界返回 null
     */
    pickByIndex(idx)
    {
      const seas = (this.cascade && this.cascade.seas) || []
      const sea = seas[(idx || [])[0]]
      const farm = sea && sea.farms[idx[1]]
      const batch = farm && farm.batches[idx[2]]
      return sea && farm ? { sea, farm, batch: batch || null } : null
    },

    /**
     * 打开关联批次选择面板：以当前已确认选择为初值（取消则丢弃草稿）
     */
    openBatchSheet()
    {
      const i = this.selIndex || [0, 0, 0]
      this.sheetSea = i[0] || 0
      this.sheetFarm = i[1] || 0
      this.sheetBatch = i[2] || 0
      this.sheetOpen = true
    },

    /**
     * 关闭选择面板（不改变已确认的批次）
     */
    closeBatchSheet()
    {
      this.sheetOpen = false
    },

    /**
     * 面板内切换海域：下级养殖场、批次重置到第 1 项
     * @param {Object} e - picker change 事件
     */
    onSheetSea(e)
    {
      this.sheetSea = Number(e.detail.value)
      this.sheetFarm = 0
      this.sheetBatch = 0
    },

    /**
     * 面板内切换养殖场：批次重置到第 1 项
     * @param {Object} e - picker change 事件
     */
    onSheetFarm(e)
    {
      this.sheetFarm = Number(e.detail.value)
      this.sheetBatch = 0
    },

    /**
     * 确认选择：把草稿游标落为已选批次并应用到页面
     * （同步刷新用药记录、养殖设施范围；批次真的变化时重置生长记录表单）
     */
    confirmBatchSheet()
    {
      if (!this.sheetBatches[this.sheetBatch])
      {
        uni.showToast({ title: '请选择养殖批次', icon: 'none' })
        return
      }
      this.selIndex = [this.sheetSea, this.sheetFarm, this.sheetBatch]
      this.sheetOpen = false
      this.applyBatch()
    },

    /**
     * 把「已确认选择」的批次应用到页面：
     * 记录批次 id / 批次号 / 展示文本，重新加载该批次的用药记录与养殖设施选项；
     * 切换批次（非首次应用）时重置生长记录表单，避免把上一批次的录入数据提交到当前批次。
     */
    applyBatch()
    {
      const sel = this.pickByIndex(this.selIndex)
      const nextId = (sel && sel.batch) ? sel.batch.id : null
      // 仅在批次真的发生变化时重置（首次应用不重置）
      const changed = this.batchApplied && this.formBatchId !== nextId
      this.formBatchId = nextId
      this.batchApplied = true
      if (changed)
      {
        this.resetGrowthForm()
        uni.showToast({ title: '已切换批次，表单已重置', icon: 'none' })
      }
      if (!sel || !sel.batch)
      {
        this.batchId = null
        this.batchNo = ''
        this.batch = ''
        this.loadFacilities(null, null)
        this.loadMed()
        return
      }
      this.batchId = sel.batch.id
      this.batchNo = sel.batch.batch_no || ''
      this.batch = sel.batch.text
      // 养殖设施随批次联动：优先本批次在用设施，无则退回该批次所属养殖场的设施
      this.loadFacilities(sel.batch.id, sel.batch.farm_id)
      this.loadMed()
    },

    /**
     * 重置生长记录表单（切换批次后调用，避免数据串批次）
     * 含水环境指标、生长测量、佐证照片、天气与告警态；
     * 养殖设施不在此重置，改由 loadFacilities() 按新批次范围重新确定
     */
    resetGrowthForm()
    {
      this.env = { temp: '', do: '', ph: '', nh: '' }
      this.measure = { sample: '', avgLength: '', avgWeight: '', meatWeight: '' }
      this.photos = []
      this.weather = ''
      this.ploidy = 'diploid'
      this.doWarn = false
      this.phWarn = false
    },

    /**
     * 采集日期选择
     * @param {Object} e - picker change 事件
     */
    onDateChange(e)
    {
      this.date = e.detail.value
    },

    /**
     * 养殖设施下拉选择
     * @param {Object} e - picker change 事件
     */
    onFacilityChange(e)
    {
      const idx = Number(e.detail.value)
      if (this.facilityChoices[idx]) this.facility = this.facilityChoices[idx].value
    },

    /**
     * 天气下拉选择
     * @param {Object} e - picker change 事件
     */
    onWeatherChange(e)
    {
      this.weather = this.weatherChoices[Number(e.detail.value)]
    },

    /**
     * 倍性下拉选择
     * @param {Object} e - picker change 事件
     */
    onPloidyChange(e)
    {
      const it = this.ploidyChoices[Number(e.detail.value)]
      if (it) this.ploidy = it.value
    },

    /**
     * 水环境指标输入后实时校验（溶氧/pH 告警）
     */
    checkEnv()
    {
      const doVal = parseFloat(this.env.do)
      const phVal = parseFloat(this.env.ph)
      this.doWarn = doVal > 0 && doVal < 3
      this.phWarn = phVal > 0 && (phVal < 6.5 || phVal > 8.5)
    },

    /* ===== 佐证照片 ===== */
    /**
     * 拍摄/选择佐证照片（最多 9 张）
     */
    addPhoto()
    {
      if (this.photos.length >= 9)
      {
        uni.showToast({ title: '最多上传 9 张', icon: 'none' })
        return
      }
      const remain = 9 - this.photos.length
      uni.chooseImage({
        count: remain,
        success: (res) =>
        {
          const paths = (res.tempFilePaths || []).slice(0, remain)
          this.photos = this.photos.concat(paths)
        }
      })
    },

    /**
     * 删除指定佐证照片
     * @param {Number} i - 照片下标
     */
    removePhoto(i)
    {
      this.photos.splice(i, 1)
    },

    /* ===== 用药记录 ===== */

    /**
     * 用药记录关键字搜索（防抖 250ms 后查询）
     * @param {Object} e - 输入事件
     */
    onMedSearch(e)
    {
      this.medKeyword = e.detail.value
      clearTimeout(this._medTimer)
      this._medTimer = setTimeout(() => this.loadMed(), 250)
    },

    /**
     * 加载当前批次的用药记录（按关键字过滤）
     * @returns {Promise<void>}
     */
    async loadMed()
    {
      try
      {
        // 只查「所选批次」的用药记录（未选批次时为空）
        this.medList = await uni.$g.api.queryMedications(this.batchId, this.batchNo, this.medKeyword)
      }
      catch (e)
      {
        console.error('加载用药记录失败:', e)
        this.medList = []
      }
    },
    /**
     * 当前所选批次号（提交 / 跳转用）
     * @returns {String} 批次号
     */
    currentBatchNo()
    {
      return this.batchNo || (this.batch || '').split(' · ')[0]
    },

    /**
     * 跳转新增用药记录页（携带当前批次号）
     */
    goAddMed()
    {
      const batchNo = this.currentBatchNo()
      const q = batchNo ? '?batch=' + encodeURIComponent(batchNo) : ''
      uni.navigateTo({ url: '/pages/monitor/drugAdd' + q })
    },

    /**
     * 跳转编辑用药记录页
     * @param {Object} m - 用药记录
     */
    goEditMed(m)
    {
      uni.navigateTo({ url: '/pages/monitor/drugEdit?id=' + encodeURIComponent(m.id) })
    },

    /**
     * 删除用药记录（二次确认后调用 DataSvr 删除）
     * @param {Object} m - 用药记录
     */
    delMed(m)
    {
      uni.showModal({
        title: '提示',
        content: '确定删除用药记录：' + m.drug + '？',
        confirmColor: '#f5222d',
        success: (res) =>
        {
          if (!res.confirm) return
          uni.cxapp.DataSvr.del(201, 10, Number(m.id))
            .then(() =>
            {
              uni.showToast({ title: '已删除', icon: 'none' })
              this.loadMed()
            })
            .catch((e) =>
            {
              console.error('删除用药记录失败:', e)
              uni.showToast({ title: '操作失败，请重试', icon: 'none' })
            })
        }
      })
    },

    /* ===== 提交生长数据 ===== */
    /**
     * 提交生长数据：必拍照片 + 必填校验 + 异常确认
     */
    submitGrowth()
    {
      if (!this.batchId)
      {
        uni.showToast({ title: '请先选择关联批次', icon: 'none' })
        return
      }
      if (!this.photos.length)
      {
        uni.showToast({ title: '请上传至少 1 张佐证照片', icon: 'none' })
        return
      }
      const smp = parseFloat(this.measure.sample)
      const len = parseFloat(this.measure.avgLength)
      const body = parseFloat(this.measure.avgWeight)
      const meat = parseFloat(this.measure.meatWeight)
      if (!(smp > 0) || !(len > 0) || !(body > 0) || !(meat > 0))
      {
        uni.showToast({ title: '请填写样本量、壳长、体重、肉重', icon: 'none' })
        return
      }
      const needConfirm = []
      if (smp < 3) needConfirm.push('样本量建议≥3')
      if (len > 20) needConfirm.push('壳长超出常见范围，请确认')
      if (body > 500) needConfirm.push('体重异常，请确认')
      if (needConfirm.length)
      {
        uni.showModal({
          title: '提示',
          content: '提示：' + needConfirm.join('；') + '。是否确认提交？',
          confirmColor: '#1890ff',
          success: (res) =>
          {
            if (res.confirm) this.doSubmitGrowth()
          }
        })
      }
      else
      {
        this.doSubmitGrowth()
      }
    },

    /**
     * 调用真实库提交生长数据
     */
    async doSubmitGrowth()
    {
      const rate = Number(this.rate.toFixed(2))
      const data = {
        batch: this.batch,
        batchId: this.batchId,
        date: this.date,
        facility: this.facility,
        weather: this.weather,
        temp: this.env.temp,
        do: this.env.do,
        ph: this.env.ph,
        nh: this.env.nh,
        sample: this.measure.sample,
        avgLength: this.measure.avgLength,
        avgWeight: this.measure.avgWeight,
        meatWeight: this.measure.meatWeight,
        ploidy: this.ploidy
      }
      try
      {
        uni.showLoading({ title: '提交中…' })
        const result = await uni.$g.api.submitGrowthForm(
          data,
          this.operator.replace(/（[^）]*）/g, ''),
          rate
        )
        uni.hideLoading()
        if (result)
        {
          uni.showToast({ title: '生长数据已提交', icon: 'success' })
          setTimeout(() => this.showTrend(), 800)
        }
        else
        {
          uni.showToast({ title: '提交失败，请重试', icon: 'none' })
        }
      }
      catch (e)
      {
        uni.hideLoading()
        console.error('提交生长数据异常:', e)
        // 带出服务端返回的具体原因，避免只看到「提交失败」无法定位
        const msg = (e && (e.msg || e.message)) || ''
        uni.showToast({
          title: msg ? '提交失败：' + String(msg).slice(0, 30) : '提交失败，请重试',
          icon: 'none',
          duration: 3000
        })
      }
    },

    /**
     * 查看生长趋势（跳转趋势页，只查看「当前所选批次」的数据）
     * 带 batchId（批次 id，趋势页据此过滤）+ batch（批次号，展示用）
     */
    showTrend()
    {
      if (!this.batchId)
      {
        uni.showToast({ title: '请先选择关联批次', icon: 'none' })
        return
      }
      const q = '?batchId=' + this.batchId
        + '&batch=' + encodeURIComponent(this.currentBatchNo())
      uni.navigateTo({ url: '/pages/culture/growthTrend' + q })
    }
  }
}
</script>
