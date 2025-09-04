const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose");

const UserSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,   // optional: makes sure phone numbers are unique
    match: /^[0-9]{10}$/ // optional: simple validation for 10-digit numbers
  },
  photo: {
    type: String,   // store the Cloudinary URL or image path
    default: "https://i.pinimg.com/originals/9b/c5/8c/9bc58c5fa67bc276d655d4f195edc58d.jpg"
  }
});
UserSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", UserSchema);
