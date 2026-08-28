const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// In-memory Leaderboard
let leaderboard = [
    { name: 'SnekMaster', score: 150 },
    { name: 'AppleEater', score: 90 },
    { name: 'NoobSnake', score: 30 }
];

// Get Leaderboard
app.get('/api/leaderboard', (req, res) => {
    // Sort descending by score and return top 10
    const topScores = leaderboard.sort((a, b) => b.score - a.score).slice(0, 10);
    res.json(topScores);
});

// Submit new score
app.post('/api/score', (req, res) => {
    const { name, score } = req.body;
    
    if (!name || score === undefined) {
        return res.status(400).json({ error: 'Name and score are required.' });
    }

    // Add to leaderboard
    leaderboard.push({ name: name.substring(0, 15), score: parseInt(score) });
    
    // Sort descending by score
    leaderboard.sort((a, b) => b.score - a.score);
    
    // Keep only top 50 in memory to save space
    if (leaderboard.length > 50) {
        leaderboard.length = 50;
    }

    res.json({ message: 'Score saved successfully!', topScores: leaderboard.slice(0, 10) });
});

app.listen(PORT, () => {
    console.log(`Snake Server is running on http://localhost:${PORT}`);
});
