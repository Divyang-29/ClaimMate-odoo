// models/approvalRule.js
const mongoose = require("mongoose");

const approvalRuleSchema = new mongoose.Schema({
  user: String,
  description: String,
  manager: String,
  isManagerApprover: Boolean,
  approvers: [String], // <--- just strings
  sequence: Boolean,
  minApprovalPercentage: Number,
});

module.exports = mongoose.model("ApprovalRule", approvalRuleSchema);
