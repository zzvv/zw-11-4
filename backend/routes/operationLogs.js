const express = require('express');
const router = express.Router();
const OperationLog = require('../models/OperationLog');

const OPERATION_TYPES = ['创建', '编辑', '删除', '付款标记', '状态流转', '变更提交'];

router.get('/', async (req, res) => {
  try {
    const { operationType, startDate, endDate, contractId, keyword, page = 1, pageSize = 20 } = req.query;
    const filter = {};

    if (operationType && OPERATION_TYPES.includes(operationType)) {
      filter.operationType = operationType;
    }

    if (startDate || endDate) {
      filter.operationTime = {};
      if (startDate) filter.operationTime.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.operationTime.$lte = end;
      }
    }

    if (contractId) {
      filter.contractId = contractId;
    }

    if (keyword) {
      filter.$or = [
        { contractNo: { $regex: keyword, $options: 'i' } },
        { contractName: { $regex: keyword, $options: 'i' } },
        { operator: { $regex: keyword, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page);
    const size = parseInt(pageSize);
    const skip = (pageNum - 1) * size;

    const [logs, total] = await Promise.all([
      OperationLog.find(filter)
        .sort({ operationTime: -1 })
        .skip(skip)
        .limit(size),
      OperationLog.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        list: logs,
        total,
        page: pageNum,
        pageSize: size,
        totalPages: Math.ceil(total / size)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/types', async (req, res) => {
  try {
    res.json({ success: true, data: OPERATION_TYPES });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
