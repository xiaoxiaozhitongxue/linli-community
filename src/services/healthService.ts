import { get, post } from '../utils/request'
import type { HealthRecord } from '../types/models'
import type {
  GetHealthRecordsParams,
  HealthRecordsResponse,
  AddHealthRecordRequest,
  AddHealthRecordResponse
} from '../types/api'

export const healthService = {
  getRecords: (params?: GetHealthRecordsParams) =>
    // 这是首页角标 / 健康页的静默读取：调用方自行降级，不能因为历史登录态
    // 失效就在首页弹“未授权”。新增打卡仍保留显式错误提示。
    get<HealthRecordsResponse>('/api/health/records', params, { showError: false }).then((r) => r.data),

  addRecord: (data?: AddHealthRecordRequest) =>
    post<AddHealthRecordResponse>('/api/health/records', data || {}, { showError: true }).then((r) => r.data)
}
