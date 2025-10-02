// Server.js for secure deployment
const express = require('express');
const path = require('path');
require('dotenv').config({ path: './credential/.env' });

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static('.'));

// API endpoint to get configuration (without exposing sensitive data)
app.get('/api/config', (req, res) => {
    res.json({
        cesiumToken: process.env.CESIUM_TOKEN,
        // Don't expose full service account details
        hasGEECredentials: !!process.env.EE_SERVICE_ACCOUNT_EMAIL
    });
});

// Serve main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'satellite-polygon-map.html'));
});

app.listen(PORT, () => {
    console.log(`Satellite Map Server running on http://localhost:${PORT}`);
    console.log(`Credentials loaded from: credential/.env`);
});