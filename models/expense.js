const mongoose = require("mongoose");

const ExpenseSchema = new mongoose.Schema({
  description: { type: String, required: true },
  expenseDate: { type: Date, required: true },
  category: { type: String, required: true },
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  remarks: String
});

module.exports = mongoose.model("Expense", ExpenseSchema);
