const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const companyUserSchema = new Schema({
    username: {
        type: String,
        required: true,
       
    },
    email: {
        type: String,
        required: true,
       
    },
    role: {
        type: String,
        required: true,
        enum: ['Admin', 'Manager', 'Employee']
    },
    manager: {  // <-- simple name instead of ObjectId
        type: String,
    },
    password: { type: String, required: true }
});

module.exports = mongoose.model('CompanyUser', companyUserSchema);
