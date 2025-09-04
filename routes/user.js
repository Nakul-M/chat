// GET chat page (show sidebar + optional active chat)
router.get("/chat/:id?", async (req, res) => {
  const currentUser = req.user;
  const users = await User.find({ _id: { $ne: currentUser._id } });

  let activeChatUser = null;
  let messages = [];

  if (req.params.id) {
    activeChatUser = await User.findById(req.params.id);
    const chat = await findOrCreateChat(currentUser._id, activeChatUser._id);
    messages = await Message.find({ chat: chat._id })
      .populate("sender", "name _id")
      .sort({ createdAt: 1 });
  }

  res.render("chat", { currentUser, users, activeChatUser, messages });
});

// POST send message
router.post("/chat/:id/send", async (req, res) => {
  const currentUser = req.user;
  const receiverId = req.params.id;

  const chat = await findOrCreateChat(currentUser._id, receiverId);

  await Message.create({
    chat: chat._id,
    sender: currentUser._id,
    content: req.body.content
  });

  chat.latestMessage = req.body.content;
  await chat.save();

  res.redirect(`/chat/${receiverId}`);
});