const mongoose = require('mongoose');

const operationLogSchema = new mongoose.Schema({
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
  contractNo: { type: String, required: true },
  contractName: { type: String, required: true },
  operationType: {
    type: String,
    enum: ['创建', '编辑', '删除', '付款标记', '状态流转', '变更提交'],
    required: true
  },
  operator: { type: String, required: true },
  operationTime: { type: Date, default: Date.now },
  fieldChanges: [
    {
      field: { type: String, required: true },
      fieldLabel: { type: String, required: true },
      oldValue: { type: mongoose.Schema.Types.Mixed },
      newValue: { type: mongoose.Schema.Types.Mixed }
    }
  ],
  description: { type: String },
  extra: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true });

operationLogSchema.index({ contractId: 1, operationTime: -1 });
operationLogSchema.index({ operationType: 1, operationTime: -1 });
operationLogSchema.index({ operationTime: -1 });

module.exports = mongoose.model('OperationLog', operationLogSchema);
