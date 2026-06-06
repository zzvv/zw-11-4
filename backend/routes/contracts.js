const express = require('express');
const router = express.Router();
const Contract = require('../models/Contract');
const ChangeRecord = require('../models/ChangeRecord');
const OperationLog = require('../models/OperationLog');
const { compareObjects, FIELD_LABELS, getNestedValue } = require('../utils/fieldDiff');

const COMPARE_FIELDS = [
  'name', 'contractNo', 'type',
  'partyA.name', 'partyA.contact', 'partyA.address',
  'partyB.name', 'partyB.contact', 'partyB.address',
  'amount', 'signDate', 'effectiveDate', 'expiryDate',
  'paymentMethod', 'status', 'relatedOrderNo', 'relatedProjectNo', 'remarks'
];

// 获取合同列表（支持筛选排序）
router.get('/', async (req, res) => {
  try {
    const { type, status, minAmount, maxAmount, expiryStart, expiryEnd, sortBy, order, keyword } = req.query;
    const filter = {};

    if (type) filter.type = type;
    if (status) filter.status = status;
    if (minAmount || maxAmount) {
      filter.amount = {};
      if (minAmount) filter.amount.$gte = Number(minAmount);
      if (maxAmount) filter.amount.$lte = Number(maxAmount);
    }
    if (expiryStart || expiryEnd) {
      filter.expiryDate = {};
      if (expiryStart) filter.expiryDate.$gte = new Date(expiryStart);
      if (expiryEnd) filter.expiryDate.$lte = new Date(expiryEnd);
    }
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { contractNo: { $regex: keyword, $options: 'i' } },
        { 'partyA.name': { $regex: keyword, $options: 'i' } },
        { 'partyB.name': { $regex: keyword, $options: 'i' } }
      ];
    }

    const sort = {};
    if (sortBy) sort[sortBy] = order === 'desc' ? -1 : 1;
    else sort.createdAt = -1;

    const contracts = await Contract.find(filter).sort(sort);
    res.json({ success: true, data: contracts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取单个合同
router.get('/:id', async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: '合同不存在' });
    res.json({ success: true, data: contract });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 创建合同
router.post('/', async (req, res) => {
  try {
    const contract = new Contract(req.body);
    await contract.save();

    const operator = req.body.operator || '系统';
    await OperationLog.create({
      contractId: contract._id,
      contractNo: contract.contractNo,
      contractName: contract.name,
      operationType: '创建',
      operator,
      fieldChanges: COMPARE_FIELDS.map(field => {
        const parts = field.split('.');
        let value = contract;
        for (const part of parts) value = value?.[part];
        return {
          field,
          fieldLabel: field,
          oldValue: null,
          newValue: value
        };
      }),
      description: `创建合同: ${contract.contractNo} - ${contract.name}`
    });

    res.status(201).json({ success: true, data: contract });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// 更新合同
router.put('/:id', async (req, res) => {
  try {
    const oldContract = await Contract.findById(req.params.id);
    if (!oldContract) return res.status(404).json({ success: false, message: '合同不存在' });

    const oldData = oldContract.toObject();
    const contract = await Contract.findByIdAndUpdate(req.params.id, req.body, { new: true });

    const changes = compareObjects(oldData, contract.toObject(), COMPARE_FIELDS);
    const operator = req.body.operator || '系统';

    if (changes.length > 0) {
      const statusChanged = changes.find(c => c.field === 'status');
      const operationType = statusChanged ? '状态流转' : '编辑';

      await OperationLog.create({
        contractId: contract._id,
        contractNo: contract.contractNo,
        contractName: contract.name,
        operationType,
        operator,
        fieldChanges: changes,
        description: statusChanged
          ? `合同状态从「${statusChanged.oldValue}」变更为「${statusChanged.newValue}」`
          : `编辑合同信息，共修改 ${changes.length} 个字段`
      });
    }

    res.json({ success: true, data: contract });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// 删除合同
router.delete('/:id', async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    if (!contract) return res.status(404).json({ success: false, message: '合同不存在' });

    const operator = req.query.operator || '系统';
    const contractData = contract.toObject();

    const deleteFieldChanges = COMPARE_FIELDS.map(field => {
      const oldValue = getNestedValue(contractData, field);
      return {
        field,
        fieldLabel: FIELD_LABELS[field] || field,
        oldValue,
        newValue: null
      };
    });

    await OperationLog.create({
      contractId: contract._id,
      contractNo: contract.contractNo,
      contractName: contract.name,
      operationType: '删除',
      operator,
      fieldChanges: deleteFieldChanges,
      description: `删除合同: ${contract.contractNo} - ${contract.name}`
    });

    await Contract.findByIdAndDelete(req.params.id);
    await require('../models/PaymentPlan').deleteMany({ contractId: req.params.id });
    await ChangeRecord.deleteMany({ contractId: req.params.id });
    res.json({ success: true, message: '合同已删除' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 批量导入
router.post('/import', async (req, res) => {
  try {
    const { contracts } = req.body;
    const result = await Contract.insertMany(contracts, { ordered: false });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
