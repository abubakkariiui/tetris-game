import { gameStateManager, GAME_STATES } from '../stateManager.js';
import { getFormattedHighScores, isHighScore, addHighScore } from '../highScores.js';

// UI Overlay Manager - handles all UI state changes and interactions

export class OverlayManager {
    constructor() {
        this.elements = {};
        this.currentScoreData = null;
        this.initializeElements();
        this.bindEvents();
        this.bindStateEvents();
    }

    initializeElements() {
        // Cache all UI elements
        this.elements = {
            startScreen: document.getElementById('start-screen'),
            gameUI: document.getElementById('game-ui'),
            pauseMenu: document.getElementById('pause-menu'),
            gameOverScreen: document.getElementById('game-over-screen'),
            
            // Start screen elements
            startButton: document.getElementById('start-button'),
            highScoresButton: document.getElementById('high-scores-button'),
            instructionsButton: document.getElementById('instructions-button'),
            instructionsSection: document.getElementById('instructions-section'),
            highScoresSection: document.getElementById('high-scores-section'),
            scoresList: document.getElementById('scores-list'),
            
            // Game UI elements
            currentScore: document.getElementById('current-score'),
            currentLevel: document.getElementById('current-level'),
            linesClearedDisplay: document.getElementById('lines-cleared'),
            
            // Pause menu elements
            resumeButton: document.getElementById('resume-button'),
            restartButton: document.getElementById('restart-button'),
            menuButton: document.getElementById('menu-button'),
            
            // Game over screen elements
            finalScore: document.getElementById('final-score'),
            finalLevel: document.getElementById('final-level'),
            finalLines: document.getElementById('final-lines'),
            highScoreNotice: document.getElementById('high-score-notice'),
            playAgainButton: document.getElementById('play-again-button'),
            backToMenuButton: document.getElementById('back-to-menu-button')
        };
    }

    bindEvents() {
        // Start screen events
        this.elements.startButton?.addEventListener('click', () => {
            gameStateManager.startGame();
        });

        this.elements.highScoresButton?.addEventListener('click', () => {
            this.toggleHighScores();
        });

        this.elements.instructionsButton?.addEventListener('click', () => {
            this.toggleInstructions();
        });

        // Pause menu events
        this.elements.resumeButton?.addEventListener('click', () => {
            gameStateManager.resumeGame();
        });

        this.elements.restartButton?.addEventListener('click', () => {
            this.restartGame();
        });

        this.elements.menuButton?.addEventListener('click', () => {
            gameStateManager.goToMenu();
        });

        // Game over screen events
        this.elements.playAgainButton?.addEventListener('click', () => {
            this.restartGame();
        });

        this.elements.backToMenuButton?.addEventListener('click', () => {
            gameStateManager.goToMenu();
        });

        // Keyboard events
        this.bindKeyboardEvents();
    }

    bindKeyboardEvents() {
        document.addEventListener('keydown', (event) => {
            const currentState = gameStateManager.getCurrentState();
            
            switch (event.code) {
                case 'KeyP':
                case 'Escape':
                    if (currentState === GAME_STATES.PLAYING) {
                        event.preventDefault();
                        gameStateManager.pauseGame();
                    } else if (currentState === GAME_STATES.PAUSED) {
                        event.preventDefault();
                        gameStateManager.resumeGame();
                    }
                    break;
                    
                case 'Enter':
                case 'Space':
                    if (currentState === GAME_STATES.MENU) {
                        event.preventDefault();
                        gameStateManager.startGame();
                    } else if (currentState === GAME_STATES.GAME_OVER) {
                        event.preventDefault();
                        this.restartGame();
                    }
                    break;
                    
                case 'KeyR':
                    if (currentState === GAME_STATES.PAUSED || currentState === GAME_STATES.GAME_OVER) {
                        event.preventDefault();
                        this.restartGame();
                    }
                    break;
                    
                case 'KeyM':
                    if (currentState === GAME_STATES.PAUSED || currentState === GAME_STATES.GAME_OVER) {
                        event.preventDefault();
                        gameStateManager.goToMenu();
                    }
                    break;
            }
        });
    }

    bindStateEvents() {
        // Listen to state manager events
        gameStateManager.on('stateChanged', ({ from, to }) => {
            this.handleStateChange(from, to);
        });

        gameStateManager.on('showUI', (uiElements) => {
            this.showUIElements(uiElements);
        });

        gameStateManager.on('hideUI', (uiElements) => {
            this.hideUIElements(uiElements);
        });

        // Game-specific events
        gameStateManager.on('showMenu', () => {
            this.updateHighScoresDisplay();
        });

        gameStateManager.on('showGameOver', () => {
            this.displayGameOverStats();
        });
    }

    handleStateChange(fromState, toState) {
        // Hide all overlays first
        this.hideAllOverlays();
        
        // Show appropriate overlay based on new state
        switch (toState) {
            case GAME_STATES.MENU:
                this.showOverlay('startScreen');
                this.updateHighScoresDisplay();
                break;
                
            case GAME_STATES.PLAYING:
                this.showOverlay('gameUI');
                break;
                
            case GAME_STATES.PAUSED:
                this.showOverlay('pauseMenu');
                this.showOverlay('gameUI'); // Keep game UI visible
                break;
                
            case GAME_STATES.GAME_OVER:
                this.showOverlay('gameOverScreen');
                break;
        }
    }

    showOverlay(overlayName) {
        const element = this.elements[overlayName];
        if (element) {
            element.style.display = 'flex';
            element.classList.add('fade-in');
            element.classList.remove('fade-out');
        }
    }

    hideOverlay(overlayName) {
        const element = this.elements[overlayName];
        if (element) {
            element.classList.add('fade-out');
            element.classList.remove('fade-in');
            
            // Hide after animation
            setTimeout(() => {
                element.style.display = 'none';
            }, 300);
        }
    }

    hideAllOverlays() {
        Object.keys(this.elements).forEach(key => {
            if (key.includes('Screen') || key.includes('Menu') || key === 'gameUI') {
                this.hideOverlay(key);
            }
        });
    }

    showUIElements(elements) {
        elements.forEach(elementName => {
            this.showOverlay(elementName.replace('-', ''));
        });
    }

    hideUIElements(elements) {
        elements.forEach(elementName => {
            this.hideOverlay(elementName.replace('-', ''));
        });
    }

    // High scores functionality
    toggleHighScores() {
        const section = this.elements.highScoresSection;
        const instructionsSection = this.elements.instructionsSection;
        
        if (section) {
            const isVisible = section.style.display !== 'none';
            section.style.display = isVisible ? 'none' : 'block';
            
            // Hide instructions if showing high scores
            if (!isVisible && instructionsSection) {
                instructionsSection.style.display = 'none';
            }
            
            if (!isVisible) {
                this.updateHighScoresDisplay();
            }
        }
    }

    toggleInstructions() {
        const section = this.elements.instructionsSection;
        const highScoresSection = this.elements.highScoresSection;
        
        if (section) {
            const isVisible = section.style.display !== 'none';
            section.style.display = isVisible ? 'none' : 'block';
            
            // Hide high scores if showing instructions
            if (!isVisible && highScoresSection) {
                highScoresSection.style.display = 'none';
            }
        }
    }

    updateHighScoresDisplay() {
        if (!this.elements.scoresList) return;

        const formattedScores = getFormattedHighScores();
        
        if (formattedScores.length === 0) {
            this.elements.scoresList.innerHTML = '<p>No high scores yet. Be the first!</p>';
            return;
        }

        const scoresHTML = formattedScores.map(score => `
            <div class="score-entry ${score.isRecent ? 'recent' : ''}">
                <span class="score-rank">#${score.rank}</span>
                <span class="score-value">${score.score}</span>
                <span class="score-level">L${score.level}</span>
                <span class="score-date">${score.date}</span>
            </div>
        `).join('');

        this.elements.scoresList.innerHTML = scoresHTML;
    }

    // Game UI updates
    updateScore(score) {
        if (this.elements.currentScore) {
            this.elements.currentScore.textContent = score.toLocaleString();
        }
    }

    updateLevel(level) {
        if (this.elements.currentLevel) {
            this.elements.currentLevel.textContent = level;
        }
    }

    updateLinesCleared(lines) {
        if (this.elements.linesClearedDisplay) {
            this.elements.linesClearedDisplay.textContent = lines;
        }
    }

    // Game over functionality
    setGameOverData(score, level, lines) {
        this.currentScoreData = { score, level, lines };
    }

    displayGameOverStats() {
        if (!this.currentScoreData) return;

        const { score, level, lines } = this.currentScoreData;

        // Update final stats display
        if (this.elements.finalScore) {
            this.elements.finalScore.textContent = score.toLocaleString();
        }
        if (this.elements.finalLevel) {
            this.elements.finalLevel.textContent = level;
        }
        if (this.elements.finalLines) {
            this.elements.finalLines.textContent = lines;
        }

        // Check and handle high score
        if (isHighScore(score)) {
            if (this.elements.highScoreNotice) {
                this.elements.highScoreNotice.style.display = 'block';
            }
            
            // Save the high score
            addHighScore(score, level, lines);
            
            // Update high scores display for next time
            setTimeout(() => {
                this.updateHighScoresDisplay();
            }, 100);
        } else {
            if (this.elements.highScoreNotice) {
                this.elements.highScoreNotice.style.display = 'none';
            }
        }
    }

    restartGame() {
        // This would trigger a game restart - the actual game logic would handle this
        gameStateManager.emit('restartGame');
        gameStateManager.startGame();
    }

    // Public API for game integration
    updateGameUI(gameData) {
        this.updateScore(gameData.score || 0);
        this.updateLevel(gameData.level || 1);
        this.updateLinesCleared(gameData.lines || 0);
    }

    handleGameOver(finalStats) {
        this.setGameOverData(finalStats.score, finalStats.level, finalStats.lines);
        gameStateManager.gameOver();
    }
}

// Create singleton instance
export const overlayManager = new OverlayManager();

// Export convenience functions
export const updateGameUI = (gameData) => overlayManager.updateGameUI(gameData);
export const handleGameOver = (finalStats) => overlayManager.handleGameOver(finalStats);