/**
 * Geo.js - 地理坐标工具（薄封装 zhpub 底层坐标转换）
 * 功能说明：提供 WGS84（GPS 原始坐标）→ GCJ02（国测局火星坐标）纠偏。
 *           转换算法本身由底层 **uni.cxapp.CxCoorTransform.wgs84togcj02** 提供
 *           （底层还含 gcj02towgs84 / bd09* / distance 等），本文件只做两件事：
 *             1）入参防护：空值/非数字 → { longitude: null, latitude: null }
 *                （保证调用方「未取到定位」的 null 判断成立，避免算出 NaN）；
 *             2）返回值形状适配：底层返回数组 [lng, lat]，本工具统一返回 { longitude, latitude }。
 *
 *   为什么需要它：
 *   uni.getLocation 在 H5 端取 type='gcj02' 时，需把浏览器原生的 WGS84 坐标转成 GCJ02，
 *   该转换由 uni-h5 的 translateGeo() 实现，而它依赖 manifest.json 的
 *   h5.sdkConfigs.maps 地图 key（腾讯/高德）。工程未配置该 key 时，translateGeo 会直接
 *   `Promise.reject(new Error('translateGeo faild'))`，表现为调用失败：
 *       getLocation:fail translateGeo faild
 *   （实测：即便按 index.html 里的高德 key 配好，AMap.convertFrom 仍返回 error，
 *     uni-h5 的该分支在本工程不可用。）
 *
 *   做法：定位统一取 type='wgs84'（三端都必定成功、不需要任何 key），再用本工具转成 GCJ02。
 *   全平台行为一致，也不受地图 key 影响。
 * 研发时间：2026/10/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method wgs84ToGcj02 - WGS84 经纬度 → GCJ02 经纬度（境外原样返回）
 *
 * 修改时间       人员        说明
 * 26-10-15       毛健康      算法改由底层 uni.cxapp.CxCoorTransform 提供，去除本地重复实现（仅保留入参防护与返回结构适配）
 */

/**
 * WGS84 → GCJ02（火星坐标）纠偏
 * @param {Number} longitude - WGS84 经度
 * @param {Number} latitude - WGS84 纬度
 * @returns {{longitude:Number, latitude:Number}} GCJ02 经纬度；入参非法返回 null 经纬度
 */
export function wgs84ToGcj02(longitude, latitude)
{
  // 空值与非数字入参返回空值（避免算出 NaN，调用方 NaN == null 为假会绕过「未取到定位」的校验）
  if (longitude === null || longitude === undefined || longitude === ''
    || latitude === null || latitude === undefined || latitude === '')
  {
    return { longitude: null, latitude: null }
  }
  const lng = Number(longitude)
  const lat = Number(latitude)
  if (!isFinite(lng) || !isFinite(lat))
  {
    return { longitude: null, latitude: null }
  }
  const ct = uni.cxapp && uni.cxapp.CxCoorTransform
  if (!ct || typeof ct.wgs84togcj02 !== 'function')
  {
    console.error('坐标转换失败：uni.cxapp.CxCoorTransform.wgs84togcj02 不可用')
    return { longitude: null, latitude: null }
  }
  // 底层返回数组 [lng, lat]
  const ret = ct.wgs84togcj02(lng, lat)
  return { longitude: ret[0], latitude: ret[1] }
}

export default { wgs84ToGcj02 }
