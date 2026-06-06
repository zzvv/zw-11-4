const FIELD_LABELS = {
  name: '合同名称',
  contractNo: '合同编号',
  type: '合同类型',
  'partyA.name': '甲方名称',
  'partyA.contact': '甲方联系方式',
  'partyA.address': '甲方地址',
  'partyB.name': '乙方名称',
  'partyB.contact': '乙方联系方式',
  'partyB.address': '乙方地址',
  amount: '合同金额',
  signDate: '签订日期',
  effectiveDate: '生效日期',
  expiryDate: '到期日期',
  paymentMethod: '付款方式',
  status: '合同状态',
  executedAmount: '已执行金额',
  remainingAmount: '剩余金额',
  executionPercent: '执行进度',
  relatedOrderNo: '关联订单号',
  relatedProjectNo: '关联项目号',
  remarks: '备注',
  paidAmount: '付款金额',
  paidDate: '付款日期',
  paymentMethodDetail: '付款方式详情'
};

const getNestedValue = (obj, path) => {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

const formatValue = (value) => {
  if (value === null || value === undefined) return '-';
  if (value instanceof Date) return value.toISOString().split('T')[0];
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const compareObjects = (oldObj, newObj, fieldsToCompare) => {
  const changes = [];
  for (const field of fieldsToCompare) {
    const oldVal = getNestedValue(oldObj, field);
    const newVal = getNestedValue(newObj, field);
    const oldStr = formatValue(oldVal);
    const newStr = formatValue(newVal);
    if (oldStr !== newStr) {
      changes.push({
        field,
        fieldLabel: FIELD_LABELS[field] || field,
        oldValue: oldVal,
        newValue: newVal
      });
    }
  }
  return changes;
};

module.exports = {
  FIELD_LABELS,
  compareObjects,
  formatValue,
  getNestedValue
};
