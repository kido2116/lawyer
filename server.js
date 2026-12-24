const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const app = express();

app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
  destination: path.join(__dirname, "uploads"),
  filename: function (req, file, done) {
    done(null, Date.now() + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 7 * 1024 * 1024 },
  fileFilter: function (req, file, done) {
    const allowed = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"];
    done(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  }
});

// send something to Telegram
async function telegram(method, data) {
  const url = "https://api.telegram.org/bot" + process.env.BOT_TOKEN + "/" + method;
  const response = await fetch(url, { method: "POST", body: data });
  const result = await response.json();
  if (!result.ok) throw new Error(result.description);
}

app.post("/request", upload.single("file"), async function (req, res) {
  try {
    const message = new FormData();
    message.append("chat_id", process.env.CHAT_ID);
    message.append("text", ("New meeting request\n" +
      "Name: " + req.body.name + "\n" +
      "Phone: " + req.body.phone + "\n" +
      "Service: " + req.body.service + "\n" +
      "Note: " + req.body.note).slice(0, 4000));
    await telegram("sendMessage", message);

    if (req.file) {
      const doc = new FormData();
      doc.append("chat_id", process.env.CHAT_ID);
      doc.append("document", new Blob([fs.readFileSync(req.file.path)]), req.file.filename);
      await telegram("sendDocument", doc);
    }
        if (req.file) fs.unlinkSync(req.file.path);
res.redirect("/sent.html");
  } catch (error) {
    console.log("Telegram failed:", error.message);
    res.status(500).send("Not sent. Please call +251 913 459 513.");
  }
});
const port = process.env.PORT || 3000;
app.listen(port, function () {
  console.log("Server running on port " + port);
});
