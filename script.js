// Game variables
let gameArea = document.getElementById('gameArea');
let player = document.getElementById('player');
let scoreElement = document.getElementById('score');
let livesElement = document.getElementById('lives');
let levelElement = document.getElementById('level');
let gameOverScreen = document.getElementById('gameOverScreen');
let finalScoreElement = document.getElementById('finalScore');
let restartBtn = document.getElementById('restartBtn');
let levelUpNotification = document.getElementById('levelUpNotification');
let survivorBonus = document.getElementById('survivorBonus');
let pauseIndicator = document.getElementById('pauseIndicator');
let leftBtn = document.getElementById('leftBtn');
let rightBtn = document.getElementById('rightBtn');

// Game state
let gameRunning = false;
let gamePaused = false;
let score = 0;
let lives = 3;
let level = 1;
let lastTime = 0;
let scoreTimer = 0;
let levelTimer = 0;
let survivorTimer = 0;
let blocks = [];
let animationId = null;

// Player properties
let playerWidth = 40;
let playerHeight = 40;
let playerSpeed = 5;
let playerX = gameArea.offsetWidth / 2 - playerWidth / 2;
let playerY = gameArea.offsetHeight - playerHeight - 20;

// Block properties
let blockSpawnRate = 1000; // milliseconds
let lastBlockSpawn = 0;
let baseBlockSpeed = 2;
let currentBlockSpeed = baseBlockSpeed;
let blockSpawnCount = 1; // Number of blocks to spawn at once
let maxBlockWidth = 40; // Maximum block width
let minBlockWidth = 40; // Minimum block width

// Input handling
let keys = {};
let touchLeftActive = false;
let touchRightActive = false;

// Mouse control variables
let isPointerLocked = false;
let mouseControlEnabled = false;

// Initialize game
function init() {
    // Set up event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    restartBtn.addEventListener('click', restartGame);
    
    // Mobile controls
    leftBtn.addEventListener('touchstart', () => touchLeftActive = true);
    leftBtn.addEventListener('touchend', () => touchLeftActive = false);
    leftBtn.addEventListener('mousedown', () => touchLeftActive = true);
    leftBtn.addEventListener('mouseup', () => touchLeftActive = false);
    
    rightBtn.addEventListener('touchstart', () => touchRightActive = true);
    rightBtn.addEventListener('touchend', () => touchRightActive = false);
    rightBtn.addEventListener('mousedown', () => touchRightActive = true);
    rightBtn.addEventListener('mouseup', () => touchRightActive = false);
    
    // Mouse control event listeners
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('pointerlockerror', handlePointerLockError);
    gameArea.addEventListener('click', handleGameAreaClick);
    document.addEventListener('mousemove', handleMouseMove);
    
    // Start the game
    startGame();
}

// Start game
function startGame() {
    gameRunning = true;
    gamePaused = false;
    score = 0;
    lives = 3;
    level = 1;
    scoreTimer = 0;
    levelTimer = 0;
    survivorTimer = 0;
    blocks = [];
    currentBlockSpeed = baseBlockSpeed;
    blockSpawnRate = 1000;
    blockSpawnCount = 1;
    maxBlockWidth = 40;
    minBlockWidth = 40;
    playerSpeed = 5; // Reset player speed
    
    updateUI();
    resetPlayerPosition();
    
    // Start game loop
    lastTime = performance.now();
    gameLoop(lastTime);
}

// Game loop
function gameLoop(timestamp) {
    if (!gameRunning) return;
    
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    if (!gamePaused) {
        update(deltaTime);
        render();
    }
    
    animationId = requestAnimationFrame(gameLoop);
}

// Update game state
function update(deltaTime) {
    // Update score (1 point per 100ms)
    scoreTimer += deltaTime;
    if (scoreTimer >= 100) {
        score++;
        scoreTimer -= 100;
        updateUI();
    }
    
    // Update level (every 15 seconds)
    levelTimer += deltaTime;
    if (levelTimer >= 15000) {
        levelUp();
        levelTimer -= 15000;
    }
    
    // Check for survivor bonus (after 60 seconds)
    survivorTimer += deltaTime;
    if (survivorTimer >= 60000 && survivorTimer < 61000) {
        showSurvivorBonus();
    }
    
    // Move player based on input
    movePlayer();
    
    // Spawn new blocks
    lastBlockSpawn += deltaTime;
    if (lastBlockSpawn >= blockSpawnRate) {
        spawnBlock();
        lastBlockSpawn -= blockSpawnRate;
    }
    
    // Update blocks
    updateBlocks(deltaTime);
    
    // Check collisions
    checkCollisions();
}

// Render game
function render() {
    // Update player position
    player.style.left = playerX + 'px';
    
    // Update blocks position
    blocks.forEach(block => {
        block.element.style.top = block.y + 'px';
        block.element.style.left = block.x + 'px';
    });
}

// Move player
function movePlayer() {
    // Keyboard controls
    if ((keys['ArrowLeft'] || keys['a'] || keys['A'] || touchLeftActive) && playerX > 0) {
        playerX -= playerSpeed;
    }
    if ((keys['ArrowRight'] || keys['d'] || keys['D'] || touchRightActive) && 
        playerX < gameArea.offsetWidth - playerWidth) {
        playerX += playerSpeed;
    }
}

// Spawn a new block
function spawnBlock() {
    // Spawn multiple blocks if needed
    for (let i = 0; i < blockSpawnCount; i++) {
        // Random block size at higher levels
        const blockWidth = level >= 5 ? 
            Math.random() * (maxBlockWidth - minBlockWidth) + minBlockWidth : 
            40;
        const blockHeight = blockWidth; // Keep blocks square
        
        const maxX = gameArea.offsetWidth - blockWidth;
        const x = Math.random() * maxX;
        
        // Create block element
        const blockElement = document.createElement('div');
        blockElement.className = 'block';
        
        // Random bright color
        const colors = ['#FF5252', '#FF4081', '#E040FB', '#7C4DFF', '#536DFE', 
                        '#448AFF', '#40C4FF', '#18FFFF', '#64FFDA', '#69F0AE'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        blockElement.style.backgroundColor = randomColor;
        
        // Set position and size
        blockElement.style.left = x + 'px';
        blockElement.style.top = -blockHeight + 'px';
        blockElement.style.width = blockWidth + 'px';
        blockElement.style.height = blockHeight + 'px';
        
        // Add to game area
        gameArea.appendChild(blockElement);
        
        // Add to blocks array
        const blockObj = {
            element: blockElement,
            x: x,
            y: -blockHeight,
            width: blockWidth,
            height: blockHeight,
            speed: currentBlockSpeed + Math.random() * 2
        };
        
        // Add horizontal movement at high levels
        if (level >= 10) {
            blockObj.horizontalSpeed = (Math.random() - 0.5) * 3; // Random horizontal speed
        }
        
        blocks.push(blockObj);
    }
}

// Update blocks
function updateBlocks(deltaTime) {
    for (let i = blocks.length - 1; i >= 0; i--) {
        const block = blocks[i];
        block.y += block.speed;
        
        // Add horizontal movement at high levels
        if (level >= 10 && block.horizontalSpeed) {
            block.x += block.horizontalSpeed;
            
            // Bounce off walls
            if (block.x <= 0 || block.x >= gameArea.offsetWidth - block.width) {
                block.horizontalSpeed *= -1;
            }
        }
        
        // Remove blocks that are off-screen
        if (block.y > gameArea.offsetHeight) {
            gameArea.removeChild(block.element);
            blocks.splice(i, 1);
        }
    }
}

// Check collisions
function checkCollisions() {
    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        
        // Bounding box collision detection
        if (playerX < block.x + block.width &&
            playerX + playerWidth > block.x &&
            playerY < block.y + block.height &&
            playerY + playerHeight > block.y) {
            
            // Collision detected
            handleCollision(block);
            break;
        }
    }
}

// Handle collision
function handleCollision(block) {
    // Remove the block
    gameArea.removeChild(block.element);
    blocks.splice(blocks.indexOf(block), 1);
    
    // Decrease lives
    lives--;
    updateUI();
    
    // Flash player red
    player.style.backgroundColor = '#FF5252';
    setTimeout(() => {
        player.style.backgroundColor = '#4CAF50';
    }, 200);
    
    // Check if game over
    if (lives <= 0) {
        gameOver();
    }
}

// Level up
function levelUp() {
    level++;
    updateUI();
    
    // Increase difficulty more aggressively
    currentBlockSpeed += 0.8; // Increased from 0.5
    
    // Decrease spawn rate more aggressively
    blockSpawnRate = Math.max(150, blockSpawnRate - 150); // Faster spawn rate
    
    // Increase block size at higher levels
    if (level >= 5) {
        maxBlockWidth = Math.min(70, 40 + (level - 4) * 3);
    }
    
    // Spawn multiple blocks at higher levels
    if (level >= 3) {
        blockSpawnCount = Math.min(3, 1 + Math.floor((level - 2) / 2));
    }
    
    // Make player slower at higher levels
    if (level >= 7) {
        playerSpeed = Math.max(3, 5 - (level - 6) * 0.3);
    }
    
    // Show level up notification
    levelUpNotification.classList.add('show-notification');
    setTimeout(() => {
        levelUpNotification.classList.remove('show-notification');
    }, 2000);
}

// Show survivor bonus
function showSurvivorBonus() {
    survivorBonus.classList.add('show-notification');
    setTimeout(() => {
        survivorBonus.classList.remove('show-notification');
    }, 2000);
    
    // Bonus points
    score += 100;
    updateUI();
}

// Update UI elements
function updateUI() {
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    levelElement.textContent = level;
    
    // Add visual indicator for high levels
    if (level >= 10) {
        document.querySelector('.game-container').classList.add('high-level');
    } else {
        document.querySelector('.game-container').classList.remove('high-level');
    }
}

// Game over
function gameOver() {
    gameRunning = false;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.add('active');
    
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
}

// Restart game
function restartGame() {
    // Clean up existing blocks
    blocks.forEach(block => {
        gameArea.removeChild(block.element);
    });
    blocks = [];
    
    // Hide game over screen
    gameOverScreen.classList.remove('active');
    
    // Start new game
    startGame();
}

// Reset player position
function resetPlayerPosition() {
    playerX = gameArea.offsetWidth / 2 - playerWidth / 2;
    playerY = gameArea.offsetHeight - playerHeight - 20;
    player.style.left = playerX + 'px';
    player.style.backgroundColor = '#4CAF50';
    player.style.width = playerWidth + 'px'; // Ensure player size is reset
    player.style.height = playerHeight + 'px';
}

// Keyboard event handlers
function handleKeyDown(e) {
    keys[e.key] = true;
    
    // Request pointer lock when Control key is pressed
    if (e.key === 'Control' && !isPointerLocked) {
        gameArea.requestPointerLock();
    }
    
    // Pause game with 'P' key
    if (e.key === 'p' || e.key === 'P') {
        togglePause();
    }
}

function handleKeyUp(e) {
    keys[e.key] = false;
}

// Toggle pause
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    
    if (gamePaused) {
        pauseIndicator.style.opacity = '1';
    } else {
        pauseIndicator.style.opacity = '0';
    }
}

// Pointer Lock API functions
function handlePointerLockChange() {
    if (document.pointerLockElement === gameArea) {
        isPointerLocked = true;
        mouseControlEnabled = true;
        console.log('Pointer locked');
    } else {
        isPointerLocked = false;
        mouseControlEnabled = false;
        console.log('Pointer unlocked');
    }
}

function handlePointerLockError() {
    console.error('Pointer lock error');
}

function handleGameAreaClick() {
    if (!isPointerLocked && !gamePaused) {
        gameArea.requestPointerLock();
    }
}

function handleMouseMove(e) {
    if (!mouseControlEnabled || gamePaused || !gameRunning) return;
    
    // Move player based on mouse movement
    const movementX = e.movementX || 0;
    playerX += movementX;
    
    // Keep player within game boundaries
    if (playerX < 0) {
        playerX = 0;
    } else if (playerX > gameArea.offsetWidth - playerWidth) {
        playerX = gameArea.offsetWidth - playerWidth;
    }
}

// Initialize game when page loads
window.addEventListener('load', init);

// Handle window resize
window.addEventListener('resize', () => {
    if (gameRunning) {
        // Adjust player position if needed
        if (playerX > gameArea.offsetWidth - playerWidth) {
            playerX = gameArea.offsetWidth - playerWidth;
        }
    }
});