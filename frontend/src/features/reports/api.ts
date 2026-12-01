import { api } from '../../lib/api'
import type { ReportSummary } from '../../types'

export interface ReportParams {
  period: 'weekly' | 'monthly'
  date: string
}

export async function fetchReport(params: ReportParams): Promise<ReportSummary> {
  const { data } = await api.get<ReportSummary>('/reports', { params })
  return data
}
