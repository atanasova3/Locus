const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/trips');
const voiceRoutes = require('./routes/voice');
const guideRoutes = require('./routes/guide');
const { AUDIO_DIR } = require('./services/voiceService');

const app = express();

app.use(cors());
app.use(express.json({ limit: "15mb" }));

app.use('/voice', express.static(AUDIO_DIR, { maxAge: '1h' }));

app.use('/api/trips', tripRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/guide', guideRoutes);
app.use('/api', authRoutes);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// No timeout
server.requestTimeout = 0;
server.headersTimeout = 0;
server.timeout = 0;

  



