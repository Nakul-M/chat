const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const MessageSchema = new Schema({
  chat: { type: Schema.Types.ObjectId, ref: "Chat", required: true }, // which chat this message belongs to
  sender: { type: Schema.Types.ObjectId, ref: "User", required: true }, // who sent it
  content: { type: String, trim: true }, // text message
  
  // For read receipts
  readBy: [
    { type: Schema.Types.ObjectId, ref: "User" }
  ]
}, { timestamps: true });

module.exports = mongoose.model("Message", MessageSchema);
