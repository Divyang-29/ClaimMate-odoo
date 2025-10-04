const expenseSchema = new mongoose.Schema({
  description: String,
  expenseDate: Date,
  category: String,
  amount: Number,
  currency: String,
  remarks: String,
  status: { type: String, default: "submitted" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  approvals: [
    {
      approver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      status: { type: String, enum: ["approved", "rejected"] },
      comments: String,
      date: Date
    }
  ],
  currentStep: { type: Number, default: 0 } // tracks which approver step is active
});
