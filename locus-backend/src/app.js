require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/trips');
const voiceRoutes = require('./routes/voice');
const { AUDIO_DIR } = require('./services/voiceService');

const app = express();

app.use(cors());
// A recorded question arrives as base64, so allow a generous body.
app.use(express.json({ limit: "15mb" }));

// Spoken narration is generated on demand and served from here.
app.use('/voice', express.static(AUDIO_DIR, { maxAge: '1h' }));

app.use('/api/trips', tripRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api', authRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

  



