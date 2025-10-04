const approvalRuleSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  description: String,
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  isManagerApprover: { type: Boolean, default: false },
  approvers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // sequence order
  sequence: { type: Boolean, default: false }, // sequence logic enabled?
  minApprovalPercentage: { type: Number, default: 100 }, // for percentage rule
});
