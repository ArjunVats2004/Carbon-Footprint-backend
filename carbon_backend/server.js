const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const sharp = require('sharp');
const mongoose = require('mongoose');
const { recognize } = require('tesseract.js');

const Receipt = require('./models/Receipt');
const UserAchievements = require('./models/UserAchievements'); 
const carbonData = require('./carbonData.json');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// MongoDB connection
mongoose.connect('mongodb://127.0.0.1:27017/carbonApp')
  .then(() => console.log("MongoDB connected ✅"))
  .catch(err => console.error("MongoDB error:", err));

// Multer setup
const upload = multer({ dest: 'uploads/' });

// Routes
app.get('/', (req, res) => res.send('Carbon Footprint Backend Running 🚀'));

// Create a test user
app.get('/create-test-user', async (req, res) => {
  try {
    const existing = await UserAchievements.findOne({ name: "Test User" });
    if (existing) {
      return res.json({ message: "Test user already exists", id: existing._id });
    }

    const user = new UserAchievements({
      name: "Test User",
      scanCount: 0,
      achievements: {
        firstScan: false,
        fiveScans: false,
        tenScans: false,
        twentyScans: false
      }
    });

    await user.save();
    res.json({ message: "Test user created", id: user._id });
    res.json({ achievements: user.achievements, scanCount: user.scanCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get('/test-insert', async (req, res) => { 
  try { 
    const r = new Receipt({ filename: "fromBackend.png", ecoScore: 10 });
    await r.save();
    res.json(r); 
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  } 
});

// Parse receipt and update achievements
app.post('/parse', upload.single('receipt'), async (req, res) => { 
  try { 
    if (!req.file) return res.status(400).json({ error: "No file uploaded" }); 

    const processedPath = `uploads/processed_${Date.now()}.png`; 
    
    // Preprocess image for better OCR
    await sharp(req.file.path)
      .grayscale()
      .rotate()
      .resize({ width: 1200 })
      .normalize()
      .threshold(180)
      .sharpen()
      .toFile(processedPath);

    // OCR with Tesseract
    const { data: { text } } = await recognize(processedPath, 'eng');
    const parsedText = text || "";

    console.log("OCR text:", parsedText); // Debugging

    // Simple ecoScore calculation based on raw text length (example)
    const ecoScore = parsedText.length * 0.01; // adjust formula as needed

    // No parsing for now, just raw OCR 
    const items = [];

    // Save receipt
    const receipt = new Receipt({
      filename: req.file.originalname,
      path: processedPath,
      parsedText,
      items,
      ecoScore,
      uploadedAt: new Date()
    });
    await receipt.save();

    // 🔑 Update user achievements
    const userId = req.body.userId; // frontend must send userId
    let unlocked = null;

    if (userId) {
      const user = await UserAchievements.findById(userId);
      if (user) {
        user.scanCount += 1;

        if (user.scanCount === 1 && !user.achievements.firstScan) {
          user.achievements.firstScan = true;
          unlocked = "firstScan";
        } else if (user.scanCount === 5 && !user.achievements.fiveScans) {
          user.achievements.fiveScans = true;
          unlocked = "fiveScans";
        } else if (user.scanCount === 10 && !user.achievements.tenScans) {
          user.achievements.tenScans = true;
          unlocked = "tenScans";
        } else if (user.scanCount === 20 && !user.achievements.twentyScans) {
          user.achievements.twentyScans = true;
          unlocked = "twentyScans";
        }

        await user.save();
      }
    }

    // Send response back
    console.log("sending JSON:", { parsedText, items, ecoScore, unlockedAchievement: unlocked });
    res.json({ parsedText, items, ecoScore, unlockedAchievement: unlocked });
  } catch (err) {
    console.error("Error in /parse:", err);
    res.status(500).json({ error: err.message });
  }
});

// Fetch receipts history
app.get('/receipts', async (req, res) => {
  const receipts = await Receipt.find().sort({ uploadedAt: -1 });
  res.json(receipts);
});

// Fetch user achievements
app.get('/user/:id/achievements', async (req, res) => {
  try {
    const user = await UserAchievements.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.achievements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
