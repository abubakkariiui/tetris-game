import { gameStateManager, GAME_STATES } from './stateManager.js';
import { updateGameUI, handleGameOver } from './ui/overlayManager.js';

// Basic Game Loop integrated with State Management

export class GameLoop {
    constructor() {
        this.isRunning = false;
        this.lastTime = 0;
        this.accumulator = 0;
        this.targetFPS = 60;
        this.fixedTimeStep = 1000 / this.targetFPS;
        
        // Game state
        this.gameData = {
            score: 0,
            level: 1,
            lines: 0,
            fallSpeed: 1000, // milliseconds
            lastFall: 0
        };
        
        // Canvas and context
        this.canvas = null;
        this.ctx = null;
        
        this.bindStateEvents();
        this.initializeCanvas();
    }

    initializeCanvas() {
        this.canvas = document.getElementById('gameCanvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
            this.canvas.width = 400;
            this.canvas.height = 600;
        }
    }

    bindStateEvents() {
        // Listen to state manager events
        gameStateManager.on('stateChanged', ({ from, to }) => {
            this.handleStateChange(from, to);
        });

        gameStateManager.on('resumeGame', () => {
            this.resume();
        });

        gameStateManager.on('pauseGame', () => {
            this.pause();
        });

        gameStateManager.on('restartGame', () => {
            this.restart();
        });
    }

    handleStateChange(fromState, toState) {
        switch (toState) {
            case GAME_STATES.PLAYING:
                if (fromState === GAME_STATES.MENU || fromState === GAME_STATES.GAME_OVER) {
                    this.restart();
                }
                this.start();
                break;
                
            case GAME_STATES.PAUSED:
                this.pause();
                break;
                
            case GAME_STATES.MENU:
            case GAME_STATES.GAME_OVER:
                this.stop();
                break;
        }
    }

    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    pause() {
        // Game loop continues but game logic is paused
        // This allows for smooth resume
    }

    resume() {
        this.lastTime = performance.now();
    }

    stop() {
        this.isRunning = false;
    }

    restart() {
        this.gameData = {
            score: 0,
            level: 1,
            lines: 0,
            fallSpeed: Math.max(50, 1000 - (this.gameData.level - 1) * 50),
            lastFall: 0
        };
        
        // Update UI immediately
        updateGameUI(this.gameData);
        
        // Clear canvas
        this.clearCanvas();
        this.drawPlaceholder();
    }

    gameLoop() {
        if (!this.isRunning) {
            return;
        }

        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        // Only update game logic if we're in PLAYING state
        if (gameStateManager.getCurrentState() === GAME_STATES.PLAYING) {
            this.accumulator += deltaTime;
            
            // Fixed time step updates for consistent game logic
            while (this.accumulator >= this.fixedTimeStep) {
                this.update(this.fixedTimeStep);
                this.accumulator -= this.fixedTimeStep;
            }
        }

        // Always render (but render different things based on state)
        this.render();

        // Continue the loop
        requestAnimationFrame(() => this.gameLoop());
    }

    update(deltaTime) {
        // Basic game logic simulation
        this.gameData.lastFall += deltaTime;
        
        if (this.gameData.lastFall >= this.gameData.fallSpeed) {
            this.gameData.lastFall = 0;
            this.simulateGameStep();
        }

        // Update UI
        updateGameUI(this.gameData);
    }

    simulateGameStep() {
        // This is a placeholder for actual Tetris game logic
        // In a real implementation, this would handle:
        // - Piece falling
        // - Line clearing
        // - Collision detection
        // - Score calculation
        // - Level progression
        
        // For now, just simulate some progress for demonstration
        if (Math.random() < 0.1) { // 10% chance per step
            this.gameData.score += 100;
        }
        
        if (Math.random() < 0.05) { // 5% chance per step
            this.gameData.lines += 1;
            
            // Level progression
            if (this.gameData.lines >= this.gameData.level * 10) {
                this.gameData.level += 1;
                this.gameData.fallSpeed = Math.max(50, 1000 - (this.gameData.level - 1) * 50);
            }
        }
        
        // Simulate game over condition
        if (Math.random() < 0.001) { // Very rare for demo purposes
            this.triggerGameOver();
        }
    }

    render() {
        if (!this.ctx) return;

        const currentState = gameStateManager.getCurrentState();
        
        switch (currentState) {
            case GAME_STATES.MENU:
                this.renderMenuBackground();
                break;
                
            case GAME_STATES.PLAYING:
                this.renderGame();
                break;
                
            case GAME_STATES.PAUSED:
                this.renderGame();
                this.renderPauseOverlay();
                break;
                
            case GAME_STATES.GAME_OVER:
                this.renderGameOver();
                break;
                
            default:
                this.clearCanvas();
        }
    }

    clearCanvas() {
        if (this.ctx && this.canvas) {
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    renderMenuBackground() {
        this.clearCanvas();
        if (this.ctx) {
            // Simple animated background
            const time = Date.now() * 0.001;
            this.ctx.fillStyle = `hsl(${(time * 30) % 360}, 50%, 20%)`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = '#00ffff';
            this.ctx.font = '24px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('TETRIS', this.canvas.width / 2, this.canvas.height / 2);
        }
    }

    renderGame() {
        this.clearCanvas();
        this.drawPlaceholder();
    }

    renderPauseOverlay() {
        if (this.ctx) {
            // Semi-transparent overlay
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.fillStyle = '#ffff00';
            this.ctx.font = '32px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
        }
    }

    renderGameOver() {
        this.clearCanvas();
        if (this.ctx) {
            this.ctx.fillStyle = '#ff0000';
            this.ctx.font = '28px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2);
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = '16px Arial';
            this.ctx.fillText(`Score: ${this.gameData.score}`, this.canvas.width / 2, this.canvas.height / 2 + 40);
        }
    }

    drawPlaceholder() {
        if (this.ctx) {
            // Draw a simple game board placeholder
            const blockSize = 20;
            const boardWidth = 10;
            const boardHeight = 20;
            const offsetX = (this.canvas.width - (boardWidth * blockSize)) / 2;
            const offsetY = (this.canvas.height - (boardHeight * blockSize)) / 2;
            
            // Draw grid
            this.ctx.strokeStyle = '#333333';
            this.ctx.lineWidth = 1;
            
            for (let x = 0; x <= boardWidth; x++) {
                this.ctx.beginPath();
                this.ctx.moveTo(offsetX + x * blockSize, offsetY);
                this.ctx.lineTo(offsetX + x * blockSize, offsetY + boardHeight * blockSize);
                this.ctx.stroke();
            }
            
            for (let y = 0; y <= boardHeight; y++) {
                this.ctx.beginPath();
                this.ctx.moveTo(offsetX, offsetY + y * blockSize);
                this.ctx.lineTo(offsetX + boardWidth * blockSize, offsetY + y * blockSize);
                this.ctx.stroke();
            }
            
            // Draw some placeholder blocks
            this.ctx.fillStyle = '#00ffff';
            for (let i = 0; i < 5; i++) {
                const x = Math.floor(Math.random() * boardWidth);
                const y = boardHeight - 3 + Math.floor(Math.random() * 3);
                this.ctx.fillRect(
                    offsetX + x * blockSize + 1,
                    offsetY + y * blockSize + 1,
                    blockSize - 2,
                    blockSize - 2
                );
            }
        }
    }

    triggerGameOver() {
        // Handle game over
        handleGameOver({
            score: this.gameData.score,
            level: this.gameData.level,
            lines: this.gameData.lines
        });
    }

    // Public API
    getCurrentGameData() {
        return { ...this.gameData };
    }

    addScore(points) {
        this.gameData.score += points;
        updateGameUI(this.gameData);
    }

    clearLines(linesCount) {
        this.gameData.lines += linesCount;
        
        // Calculate score based on lines cleared
        const lineScores = [0, 40, 100, 300, 1200]; // Tetris scoring
        this.gameData.score += (lineScores[linesCount] || 0) * this.gameData.level;
        
        // Level progression
        if (this.gameData.lines >= this.gameData.level * 10) {
            this.gameData.level += 1;
            this.gameData.fallSpeed = Math.max(50, 1000 - (this.gameData.level - 1) * 50);
        }
        
        updateGameUI(this.gameData);
    }
}

// Create singleton instance
export const gameLoop = new GameLoop();

// Export convenience functions
export const getCurrentGameData = () => gameLoop.getCurrentGameData();
export const addScore = (points) => gameLoop.addScore(points);
export const clearLines = (count) => gameLoop.clearLines(count);