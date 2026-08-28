const API_URL = 'http://localhost:3000/api';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('current-score');
const finalScoreEl = document.getElementById('final-score');
const gameOverScreen = document.getElementById('game-over');
const startScreen = document.getElementById('start-screen');
const leaderboardList = document.getElementById('leaderboard-list');
const submitBtn = document.getElementById('submit-btn');
const nameInput = document.getElementById('player-name');

// Game Constants
const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE; // 400/20 = 20

// Game State
let snake = [];
let dx = 0;
let dy = 0;
let appleX = 15;
let appleY = 15;
let score = 0;
let state = 'START'; // START, PLAYING, GAMEOVER
let gameLoopInterval;
const startingSpeed = 180;
let speed = startingSpeed; // ms per frame

function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    dx = 1;
    dy = 0;
    score = 0;
    speed = startingSpeed;
    scoreEl.textContent = score;
    placeApple();
}

function startGame() {
    if (state === 'PLAYING') return;
    initGame();
    state = 'PLAYING';
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    if (gameLoopInterval) clearInterval(gameLoopInterval);
    gameLoopInterval = setInterval(gameLoop, speed);
}

function gameOver() {
    state = 'GAMEOVER';
    clearInterval(gameLoopInterval);
    finalScoreEl.textContent = score;
    gameOverScreen.classList.remove('hidden');
    
    // Auto focus name input
    setTimeout(() => nameInput.focus(), 100);
}

// --- Game Logic ---

function gameLoop() {
    update();
    draw();
}

function update() {
    // Calculate new head
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
        return;
    }

    // Self Collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }

    // Move snake
    snake.unshift(head);

    // Apple Collision
    if (head.x === appleX && head.y === appleY) {
        score += 10;
        scoreEl.textContent = score;
        placeApple();
        // Speed up slightly
        if (speed > 120) {
            speed -= 2;
            clearInterval(gameLoopInterval);
            gameLoopInterval = setInterval(gameLoop, speed);
        }
    } else {
        snake.pop(); // Remove tail if not eating
    }
}

function placeApple() {
    appleX = Math.floor(Math.random() * TILE_COUNT);
    appleY = Math.floor(Math.random() * TILE_COUNT);
    
    // Make sure apple doesn't spawn on snake
    for (let part of snake) {
        if (part.x === appleX && part.y === appleY) {
            placeApple();
            return;
        }
    }
}

function draw() {
    // Clear background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Apple
    ctx.fillStyle = '#f00';
    ctx.fillRect(appleX * GRID_SIZE, appleY * GRID_SIZE, GRID_SIZE - 1, GRID_SIZE - 1);

    // Draw Snake
    for (let i = 0; i < snake.length; i++) {
        ctx.fillStyle = i === 0 ? '#0f0' : '#0a0'; // Head is brighter
        ctx.fillRect(snake[i].x * GRID_SIZE, snake[i].y * GRID_SIZE, GRID_SIZE - 1, GRID_SIZE - 1);
    }
}

// --- Input Handling ---

window.addEventListener('keydown', (e) => {
    // Prevent default scrolling for arrows and space
    if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code) > -1) {
        if(e.target === nameInput) return; // Allow typing space in name input
        e.preventDefault();
    }

    if (e.code === 'Space') {
        if (state === 'START' || state === 'GAMEOVER') {
            // Don't restart if they are typing in the input field
            if (document.activeElement !== nameInput) {
                startGame();
            }
        }
    }

    if (state !== 'PLAYING') return;

    // Change direction (prevent 180-degree turns)
    if (e.key === 'ArrowUp' && dy !== 1) { dx = 0; dy = -1; }
    if (e.key === 'ArrowDown' && dy !== -1) { dx = 0; dy = 1; }
    if (e.key === 'ArrowLeft' && dx !== 1) { dx = -1; dy = 0; }
    if (e.key === 'ArrowRight' && dx !== -1) { dx = 1; dy = 0; }
});

// --- Leaderboard Logic ---

async function fetchLeaderboard() {
    try {
        const res = await fetch(`${API_URL}/leaderboard`);
        const data = await res.json();
        renderLeaderboard(data);
    } catch (err) {
        leaderboardList.innerHTML = '<li>Error loading scores</li>';
    }
}

function renderLeaderboard(scores) {
    leaderboardList.innerHTML = '';
    if (scores.length === 0) {
        leaderboardList.innerHTML = '<li>No scores yet!</li>';
        return;
    }
    
    scores.forEach((s, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${idx + 1}. ${s.name}</span> <span>${s.score}</span>`;
        leaderboardList.appendChild(li);
    });
}

submitBtn.addEventListener('click', async () => {
    const name = nameInput.value.trim() || 'Anonymous';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
    
    try {
        const res = await fetch(`${API_URL}/score`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, score })
        });
        const data = await res.json();
        renderLeaderboard(data.topScores);
        submitBtn.textContent = 'Saved!';
        setTimeout(() => {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Score';
            nameInput.value = '';
        }, 2000);
    } catch (err) {
        console.error(err);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Error!';
    }
});

// Init
draw(); // Draw initial black screen
fetchLeaderboard();
