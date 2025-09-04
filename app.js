require('dotenv').config();

const express = require('express');
const app = express();
const path = require('path');
const http = require('http'); 
const server = http.createServer(app); // ✅ wrap Express server
const { Server } = require('socket.io');
const io = new Server(server); // ✅ socket.io

const expressLayouts = require('express-ejs-layouts');
const mongoose = require('mongoose');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const LocalStrategy = require('passport-local');

const User = require('./models/user');
const Chat = require('./models/chats.js');
const Message = require('./models/message.js');

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

const methodOverride = require('method-override');
app.use(methodOverride('_method'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionOptions = {
  secret: "thisshouldbeasecret",
  resave: false,
  saveUninitialized: true,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
  }
};
app.use(session(sessionOptions));
app.use(flash());
app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  next();
});
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

/* ------------------ ROUTES ------------------ */

// 📌 Show login form
app.get("/", (req, res) => {
  res.render("login"); // EJS file
});

// 📌 Handle login logic
app.post(
  "/login",
  passport.authenticate("local", {
    failureRedirect: "/login",
    failureFlash: true,
  }),
  (req, res) => {
    // Redirect to chat dashboard of logged-in user
    res.redirect(`/chat/${req.user._id}`);
  }
);


// Dashboard with previous chats
// GET dashboard: list previous chats
app.get("/chat/:currentUserId", async (req, res) => {
  const currentUser = await User.findById(req.params.currentUserId);
  if (!currentUser) return res.status(404).send("User not found");

  // find chats where this user is a participant
  let chats = await Chat.find({ users: currentUser._id })
    .populate("users", "name photo")
    .populate("latestMessage");

  // For each chat, calculate unread count
  chats = await Promise.all(chats.map(async (chat) => {
    const unreadCount = await Message.countDocuments({
      chat: chat._id,
      sender: { $ne: currentUser._id }, // exclude self
      readBy: { $ne: currentUser._id } // not read yet
    });
    return { ...chat.toObject(), unreadCount };
  }));

  res.render("personal_dashboard", { currentUser, chats, query: "" });
});

// Search users
app.get("/chat/:id/search", async (req, res) => {
  const currentUserId = req.params.id;
  const query = req.query.q || "";

  try {
    const users = await User.find({
      _id: { $ne: currentUserId },
      name: { $regex: query, $options: "i" }
    }).select("name _id photo");

    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// Open a chat room
app.get("/chat/:currentUserId/:receiverId", async (req, res) => {
  const { currentUserId, receiverId } = req.params;

  const currentUser = await User.findById(currentUserId);
  const receiver = await User.findById(receiverId);

  let chat = await Chat.findOne({ users: { $all: [currentUserId, receiverId] } });
  if (!chat) {
    chat = await Chat.create({ users: [currentUserId, receiverId] });
  }

  // Load messages
  const messages = await Message.find({ chat: chat._id })
    .populate("sender", "name _id")
    .sort({ createdAt: 1 });

  // Mark unread messages as read
  await Message.updateMany(
    { chat: chat._id, sender: { $ne: currentUserId }, readBy: { $ne: currentUserId } },
    { $push: { readBy: currentUserId } }
  );

  res.render("chat_room", { currentUser, receiver, chat, messages });
});


/* ------------------ SOCKET.IO ------------------ */
io.on("connection", (socket) => {
  console.log("🟢 A user connected:", socket.id);

  socket.on("joinRoom", (chatId) => {
    socket.join(chatId);
    console.log(`User ${socket.id} joined room ${chatId}`);
  });

  socket.on("sendMessage", async ({ chatId, senderId, content }) => {
    const newMessage = await Message.create({ chat: chatId, sender: senderId, content });
    await Chat.findByIdAndUpdate(chatId, { latestMessage: newMessage._id });

    const populated = await newMessage.populate("sender", "name _id");

    io.to(chatId).emit("newMessage", populated);
  });

  socket.on("disconnect", () => {
    console.log("🔴 A user disconnected:", socket.id);
  });
});


// 📌 Logout route
app.get("/logout", (req, res, next) => {
  req.logout(function (err) {
    if (err) return next(err);
    req.flash("success", "Logged out successfully");
    res.redirect("/login");
  });
});
/* ------------------ START SERVER ------------------ */
const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
