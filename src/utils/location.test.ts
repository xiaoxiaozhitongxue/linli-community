import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  locateByNetwork,
  parseBigDataCloudAddress,
  pickDisplayCommunity,
  reverseGeocodeCoords,
} from './location'

const emptyResult = {
  longitude: 104.0668,
  latitude: 30.5728,
  city: '',
  district: '',
  address: '',
  community: '',
  provider: 'browser' as const,
}

describe('location 逆地理编码', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('解析普通城市的省市区', () => {
    expect(
      parseBigDataCloudAddress({
        principalSubdivision: '四川省',
        city: '成都市',
        locality: '武侯区',
      })
    ).toEqual({ city: '成都市', district: '武侯区', address: '四川省 成都市 武侯区' })
  })

  it('直辖市同名省市只保留一次', () => {
    expect(
      parseBigDataCloudAddress({
        principalSubdivision: '北京市',
        city: '北京市',
        locality: '朝阳区',
      })
    ).toEqual({ city: '北京市', district: '朝阳区', address: '北京市 朝阳区' })
  })

  it('无行政区信息时不伪造城市', () => {
    expect(parseBigDataCloudAddress({})).toEqual({ city: '', district: '', address: '' })
  })

  it('主服务返回真实行政区时优先采用', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ principalSubdivision: '广东省', city: '深圳市', locality: '南山区' }),
        { status: 200 }
      )
    )
    vi.stubGlobal('fetch', fetchMock)
    const result = await reverseGeocodeCoords(22.5431, 114.0579)
    expect(result.city).toBe('深圳市')
    expect(result.district).toBe('南山区')
    expect(String(fetchMock.mock.calls[0][0])).toContain('api.bigdatacloud.net')
    expect(String(fetchMock.mock.calls[0][0])).toContain('latitude=22.5431')
  })

  it('主服务失败时使用备选服务，解析仍失败则返回空地址', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('failed', { status: 503 }))
      .mockResolvedValueOnce(new Response('upstream unavailable', { status: 429 }))
    vi.stubGlobal('fetch', fetchMock)
    const result = await reverseGeocodeCoords(30.5728, 104.0668)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toContain('nominatim.openstreetmap.org')
    expect(result).toEqual({ city: '', district: '', address: '' })
  })

  it('展示值不回退到注册社区或预设城市', () => {
    expect(pickDisplayCommunity(emptyResult, '向日葵小镇')).toBe('当前位置')
  })
})

describe('location 城市级兜底定位', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('同源边缘接口返回中文城市时，如实标记为大致定位', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            available: true,
            province: '吉林省',
            city: '长春市',
            district: '',
            address: '吉林省 长春市',
            latitude: 43.8171,
            longitude: 125.3235,
            approximate: true,
          },
        }),
        { status: 200 }
      )
    )
    vi.stubGlobal('fetch', fetchMock)
    const result = await locateByNetwork()
    expect(result).toMatchObject({
      city: '长春市',
      community: '长春市',
      address: '吉林省 长春市',
      longitude: 125.3235,
      latitude: 43.8171,
      provider: 'network',
    })
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/location')
  })

  it('服务明确不可用时不编造城市', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: true, data: { available: false } }), { status: 200 })
      )
    )
    await expect(locateByNetwork()).resolves.toBeNull()
  })

  it('边缘接口返回英文城市时利用真实坐标逆地理为中文，不丢失区县', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/location') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              data: {
                available: true,
                province: 'Jilin',
                city: 'Changchun',
                district: '',
                latitude: 43.8171,
                longitude: 125.3235,
                approximate: true,
              },
            }),
            { status: 200 }
          )
        )
      }
      if (url.includes('api.bigdatacloud.net')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              principalSubdivision: '吉林省',
              city: '长春市',
              locality: '南关区',
            }),
            { status: 200 }
          )
        )
      }
      return Promise.reject(new Error('unexpected network request'))
    })
    vi.stubGlobal('fetch', fetchMock)
    const result = await locateByNetwork()
    expect(result).toMatchObject({
      city: '长春市',
      district: '南关区',
      community: '长春市',
      address: '吉林省 长春市 南关区',
      provider: 'network',
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toContain('api.bigdatacloud.net')
    expect(String(fetchMock.mock.calls[1][0])).toContain('longitude=125.3235')
  })

  it('逆地理不可用时仍保留边缘接口的英文城市，不阻断定位', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/location') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              data: {
                available: true,
                province: '',
                city: 'Changchun',
                district: '',
                latitude: 43.8171,
                longitude: 125.3235,
              },
            }),
            { status: 200 }
          )
        )
      }
      return Promise.resolve(new Response('failed', { status: 503 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = await locateByNetwork()
    expect(result).toMatchObject({
      city: 'Changchun',
      community: 'Changchun',
      address: 'Changchun',
      provider: 'network',
    })
  })

  it('网络失败时静默交给上层展示可理解的失败提示', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(locateByNetwork()).resolves.toBeNull()
  })
})
