require('dotenv').config();
const mongoose = require("mongoose");
const User = require("./models/user"); // adjust path if needed

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch((err) => console.error('MongoDB connection error:', err));

async function seedUsers() {
  try {
    await User.deleteMany({}); // clear old users

    const users = [
      { username: "nakul_1", name: "Nakul Mahajan", phone: "6006886276", photo: "https://t3.ftcdn.net/jpg/04/14/33/94/360_F_414339448_SxLxOu16Hu4QtSBZvGcyhdE8bdJuBwOU.jpg" },
      { username: "mahesh_19", name: "Mahesh", phone: "9336966149", photo: "https://t3.ftcdn.net/jpg/02/05/47/80/360_F_205478083_ohvbGSiMpXBxtJzOfQpo2hoxoy1nektJ.jpg" }
    ];

    // register users with a default password
    for (let u of users) {
      await User.register(new User({
        username: u.username,
        name: u.name,
        phone: u.phone,
        photo: u.photo
      }), "opinsta"); // 🔑 default password
    }

    console.log("✅ 5 users seeded successfully!");
  } catch (err) {
    console.error("❌ Error seeding users:", err);
  } finally {
    mongoose.connection.close();
  }
}

seedUsers();
