const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  fullName: {
    type: String,
  },
  credits: {
    type: Number,
    default: 5,
  }, // Give 5 free course generations
  // Future: Add Clerk ID or Firebase UID here
});

module.exports = mongoose.model("User", userSchema);
