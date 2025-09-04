const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ChatSchema = new Schema({
  users: [
    { type: Schema.Types.ObjectId, ref: "User", required: true }
  ],
  latestMessage: { type: Schema.Types.ObjectId, ref: "Message" }
}, { timestamps: true });

ChatSchema.index({ users: 1 }, { unique: false }); 


module.exports = mongoose.model("Chat", ChatSchema);
