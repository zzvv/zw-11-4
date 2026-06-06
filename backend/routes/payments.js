const express = require('express');
const router = express.Router();
const PaymentPlan = require('../models/PaymentPlan');
const Contract = require('../models/Contract');
const OperationLog = require('../models/OperationLog');

// 获取合同的付款计划
router.get('/contract/:contractId', async (req, res) => {
  try {
    const plans = await PaymentPlan.find({ contractId: req.params.contractId }).sort({ dueDate: 1 });
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 创建付款计划
router.post('/', async (req, res) => {
  try {
    const plan = new PaymentPlan(req.body);
    await plan.save();
    res.status(201).json({ success: true, data: plan });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// 更新付款状态
router.put('/:id/pay', async (req, res) => {
  try {
    const { paidAmount, paidDate, paymentMethod, operator } = req.body;
    const oldPlan = await PaymentPlan.findById(req.params.id);
    const plan = await PaymentPlan.findByIdAndUpdate(
      req.params.id,
      { paidAmount, paidDate, paymentMethod, status: '已付款' },
      { new: true }
    );

    // 更新合同已执行金额
    const contract = await Contract.findById(plan.contractId);
    const oldExecutedAmount = contract.executedAmount;
    const allPlans = await PaymentPlan.find({ contractId: plan.contractId, status: '已付款' });
    const totalPaid = allPlans.reduce((sum, p) => sum + p.paidAmount, 0);
    contract.executedAmount = totalPaid;
    await contract.save();

    await OperationLog.create({
      contractId: contract._id,
      contractNo: contract.contractNo,
      contractName: contract.name,
      operationType: '付款标记',
      operator: operator || '系统',
      fieldChanges: [
        {
          field: 'paidAmount',
          fieldLabel: '付款金额',
          oldValue: oldPlan?.paidAmount || 0,
          newValue: paidAmount
        },
        {
          field: 'paidDate',
          fieldLabel: '付款日期',
          oldValue: oldPlan?.paidDate || null,
          newValue: paidDate
        },
        {
          field: 'paymentMethod',
          fieldLabel: '付款方式',
          oldValue: oldPlan?.paymentMethod || null,
          newValue: paymentMethod
        },
        {
          field: 'executedAmount',
          fieldLabel: '已执行金额',
          oldValue: oldExecutedAmount,
          newValue: totalPaid
        }
      ],
      description: `标记付款 ¥${paidAmount.toLocaleString()}，${paymentMethod}`,
      extra: { paymentPlanId: plan._id }
    });

    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 删除付款计划
router.delete('/:id', async (req, res) => {
  try {
    await PaymentPlan.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: '付款计划已删除' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
