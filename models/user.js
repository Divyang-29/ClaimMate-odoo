const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true },
  company:  { type: String },
  country:  { type: String }
});

// adds username + hash + salt fields + register() method
UserSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", UserSchema);
