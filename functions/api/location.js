import { createResponse } from '../lib/index.js'

const LOOKUP_TIMEOUT_MS = 3200

function cleanText(value, maxLength = 40) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength)
}

function isPublicIp(ip) {
  if (!ip || ip.length > 64) return false
  if (ip.includes(':')) return /^[0-9a-f:]+$/i.test(ip) && !/^(::1|fe80:|fc|fd)/i.test(ip)
  const parts = ip.split('.')
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return false
  const [a, b] = parts.map(Number)
  return !(a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127))
}

/** 统一省/市/区字段，去掉直辖市重复名称，并生成可读地址。 */
export function normalizeGeoParts(input = {}) {
  let province = cleanText(input.province)
  let city = cleanText(input.city)
  let district = cleanText(input.district)
  if (!city && province) {
    city = province
    province = ''
  }
  if (district === city && district) district = ''
  const address = [province, city, district]
    .filter((part, index, list) => part && list.indexOf(part) === index)
    .join(' ')
  return { province, city, district, address }
}

async function lookupByClientIp(ip) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)
  try {
    const url = `https://whois.pconline.com.cn/ipJson.jsp?ip=${encodeURIComponent(ip)}&json=true`
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json, text/plain, */*' },
    })
    if (!response.ok) return null
    const buffer = await response.arrayBuffer()
    const text = new TextDecoder('gb18030').decode(buffer)
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start < 0 || end <= start) return null
    const data = JSON.parse(text.slice(start, end + 1))
    if (data.err) return null
    const geo = normalizeGeoParts({
      province: data.pro,
      city: data.city,
      district: data.region,
    })
    if (!geo.city && !geo.province) return null
    return { ...geo, source: 'pconline', longitude: null, latitude: null }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

function readEdgeGeo(request) {
  const cf = request.cf
  if (!cf) return null
  const geo = normalizeGeoParts({
    province: cf.region,
    city: cf.city,
    district: cf.cityDistrict || cf.district,
  })
  if (!geo.city && !geo.province) return null
  const longitude = Number(cf.longitude)
  const latitude = Number(cf.latitude)
  return {
    ...geo,
    source: 'cloudflare-edge',
    longitude: Number.isFinite(longitude) ? longitude : null,
    latitude: Number.isFinite(latitude) ? latitude : null,
  }
}

/**
 * GET /api/location
 * 仅返回大致城市：优先按 Cloudflare 看到的访客 IP 查询中文省市，失败时退回边缘节点提供的城市信息。
 * 不接收客户端传入的 IP，不依赖地图 Key，也不把推测位置写成精确到小区的地址。
 */
export async function onRequestGet(context) {
  try {
    const request = context.request
    const clientIp = request.headers.get('cf-connecting-ip') || ''
    let geo = isPublicIp(clientIp) ? await lookupByClientIp(clientIp) : null
    if (!geo) geo = readEdgeGeo(request)
    if (!geo) {
      return createResponse({ available: false }, '暂未获取到所在城市')
    }
    return createResponse({
      available: true,
      ...geo,
      approximate: true,
    }, '城市定位成功')
  } catch (error) {
    return createResponse({ available: false }, '暂未获取到所在城市')
  }
}
