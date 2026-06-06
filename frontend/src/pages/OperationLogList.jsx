import { useState, useEffect } from 'react'
import { Search, SlidersHorizontal, X, ChevronDown, ChevronRight, FileText, User, Clock, Filter, ArrowLeftRight } from 'lucide-react'
import axios from 'axios'
import moment from 'moment'
import { Link } from 'react-router-dom'

const API_BASE = '/api'

const operationTypeStyles = {
  '创建': 'bg-success-100 text-success-700',
  '编辑': 'bg-primary-100 text-primary-700',
  '删除': 'bg-danger-100 text-danger-700',
  '付款标记': 'bg-info-100 text-info-700',
  '状态流转': 'bg-warning-100 text-warning-700',
  '变更提交': 'bg-purple-100 text-purple-700'
}

const formatValue = (value, isDeletedNew = false) => {
  if (value === null || value === undefined || value === '') {
    return isDeletedNew ? '已删除' : '-'
  }
  if (typeof value === 'number') {
    if (value >= 1000) return `¥${value.toLocaleString()}`
    return String(value)
  }
  if (typeof value === 'object') return JSON.stringify(value)
  const dateStr = String(value)
  if (moment(dateStr, moment.ISO_8601, true).isValid() && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return moment(dateStr).format('YYYY-MM-DD')
  }
  return dateStr
}

export default function OperationLogList() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [operationTypes, setOperationTypes] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [expandedRows, setExpandedRows] = useState({})
  const [filters, setFilters] = useState({
    keyword: '',
    operationType: '',
    startDate: '',
    endDate: ''
  })

  const fetchOperationTypes = async () => {
    try {
      const res = await axios.get(`${API_BASE}/operation-logs/types`)
      setOperationTypes(res.data.data || [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchLogs = async (pageNum = 1, currentFilters = filters) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('page', pageNum)
      params.append('pageSize', pageSize)
      Object.entries(currentFilters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/operation-logs?${params}`)
      setLogs(res.data.data?.list || [])
      setTotal(res.data.data?.total || 0)
      setPage(pageNum)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOperationTypes()
  }, [])

  useEffect(() => {
    fetchLogs(1)
  }, [filters])

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => {
    const empty = { keyword: '', operationType: '', startDate: '', endDate: '' }
    setFilters(empty)
    fetchLogs(1, empty)
  }

  const toggleRow = (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">操作日志</h1>
        <div className="text-sm text-gray-500">
          共 {total} 条记录
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索合同名称、编号、操作人..."
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={filters.keyword}
              onChange={e => handleFilterChange('keyword', e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary ${showFilters ? 'bg-gray-200' : ''}`}
          >
            <SlidersHorizontal size={16} />
            高级筛选
          </button>
          <button onClick={handleReset} className="btn-secondary text-gray-500">
            <X size={16} />
            重置
          </button>
        </div>

        {showFilters && (
          <div className="card grid grid-cols-3 gap-4">
            <div>
              <label className="form-label">操作类型</label>
              <select
                className="form-input"
                value={filters.operationType}
                onChange={e => handleFilterChange('operationType', e.target.value)}
              >
                <option value="">全部</option>
                {operationTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">开始时间</label>
              <input
                type="date"
                className="form-input"
                value={filters.startDate}
                onChange={e => handleFilterChange('startDate', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">结束时间</label>
              <input
                type="date"
                className="form-input"
                value={filters.endDate}
                onChange={e => handleFilterChange('endDate', e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : logs.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          暂无操作日志
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {logs.map(log => (
              <div key={log._id} className="card py-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => toggleRow(log._id)}
                    className="p-1 text-gray-400 hover:text-gray-600 mt-1 flex-shrink-0"
                  >
                    {expandedRows[log._id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${operationTypeStyles[log.operationType] || 'bg-gray-100 text-gray-600'}`}>
                        {log.operationType}
                      </span>
                      <Link
                        to={`/contracts/${log.contractId}`}
                        className="font-semibold text-gray-900 hover:text-primary-600"
                      >
                        {log.contractName}
                      </Link>
                      <span className="text-sm text-gray-500">{log.contractNo}</span>
                    </div>

                    {log.description && (
                      <div className="mt-2 text-sm text-gray-600">
                        {log.description}
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <User size={12} />
                        {log.operator}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {moment(log.operationTime).format('YYYY-MM-DD HH:mm:ss')}
                      </span>
                      {log.fieldChanges?.length > 0 && (
                        <span className="flex items-center gap-1">
                          <ArrowLeftRight size={12} />
                          {log.fieldChanges.length} 个字段变更
                        </span>
                      )}
                    </div>

                    {expandedRows[log._id] && log.fieldChanges?.length > 0 && (
                      <div className="mt-4 ml-4 border-l-2 border-gray-200 pl-4 space-y-2">
                        <div className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                          <FileText size={12} />
                          字段变更详情
                        </div>
                        {log.fieldChanges.map((change, idx) => {
                          const isDelete = log.operationType === '删除'
                          return (
                            <div key={idx} className="bg-gray-50 rounded-lg p-3">
                              <div className="text-sm font-medium text-gray-700 mb-2">
                                {change.fieldLabel || change.field}
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">变更前</div>
                                  <div className="text-gray-600 bg-white px-2 py-1 rounded border border-gray-200">
                                    {formatValue(change.oldValue)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">变更后</div>
                                  <div className={`px-2 py-1 rounded border font-medium ${
                                    isDelete
                                      ? 'text-danger-700 bg-danger-50 border-danger-200'
                                      : 'text-gray-900 bg-primary-50 border-primary-200'
                                  }`}>
                                    {formatValue(change.newValue, isDelete)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                onClick={() => fetchLogs(page - 1)}
                disabled={page === 1}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                上一页
              </button>
              <span className="text-sm text-gray-600 px-4">
                第 {page} / {totalPages} 页
              </span>
              <button
                onClick={() => fetchLogs(page + 1)}
                disabled={page === totalPages}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
