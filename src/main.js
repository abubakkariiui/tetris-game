import { gameStateManager } from './stateManager.js';
import { gameLoop } from './gameLoop.js';
import { overlayManager } from './ui/overlayManager.js';
import { storageManager } from './storage.js';

// Main application entry point

class TetrisGame {
    constructor() {
        this.initialized = false;
        this.version = '1.0.0';
    }

    async init() {
        try {
            console.log('🎮 Initializing Tetris Game v' + this.version);

            // Check browser compatibility
            this.checkBrowserCompatibility();

            // Initialize storage
            this.initializeStorage();

            // Initialize game systems
            await this.initializeSystems();

            // Set up global error handling
            this.setupErrorHandling();

            // Start the application
            this.start();

            this.initialized = true;
            console.log('✅ Tetris Game initialized successfully');

        } catch (error) {
            console.error('❌ Failed to initialize Tetris Game:', error);
            this.handleInitializationError(error);
        }
    }

    checkBrowserCompatibility() {
        const requiredFeatures = [
            'requestAnimationFrame',
            'localStorage',
            'addEventListener',
            'querySelector'
        ];

        const missingFeatures = requiredFeatures.filter(feature => {
            if (feature === 'requestAnimationFrame') {
                return !window.requestAnimationFrame;
            }
            if (feature === 'localStorage') {
                return !window.localStorage;
            }
            if (feature === 'addEventListener') {
                return !document.addEventListener;
            }
            if (feature === 'querySelector') {
                return !document.querySelector;
            }
            return false;
        });

        if (missingFeatures.length > 0) {
            throw new Error(`Browser missing required features: ${missingFeatures.join(', ')}`);
        }

        // Check for canvas support
        const canvas = document.createElement('canvas');
        if (!canvas.getContext) {
            throw new Error('Browser does not support HTML5 Canvas');
        }

        console.log('✅ Browser compatibility check passed');
    }

    initializeStorage() {
        if (!storageManager.isAvailable) {
            console.warn('⚠️ Local storage not available - high scores will not persist');
        } else {
            console.log('✅ Storage system initialized');
        }
    }

    async initializeSystems() {
        // All systems are initialized through their imports
        // The state manager, game loop, and overlay manager are already set up
        
        // Verify canvas exists
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) {
            throw new Error('Game canvas not found');
        }

        // Verify essential UI elements exist
        const requiredElements = [
            'start-screen',
            'game-ui', 
            'pause-menu',
            'game-over-screen'
        ];

        const missingElements = requiredElements.filter(id => !document.getElementById(id));
        if (missingElements.length > 0) {
            throw new Error(`Missing required UI elements: ${missingElements.join(', ')}`);
        }

        console.log('✅ Game systems initialized');
    }

    setupErrorHandling() {
        window.addEventListener('error', (event) => {
            console.error('💥 Global error:', event.error);
            this.handleRuntimeError(event.error);
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('💥 Unhandled promise rejection:', event.reason);
            this.handleRuntimeError(event.reason);
        });

        // Listen for state manager errors
        gameStateManager.on('error', (error) => {
            console.error('💥 State manager error:', error);
            this.handleStateError(error);
        });

        console.log('✅ Error handling set up');
    }

    start() {
        // Initialize the game in MENU state
        gameStateManager.setState('MENU', true);
        
        console.log('🚀 Game started in MENU state');
        
        // Log current state for debugging
        this.logGameStatus();
    }

    handleInitializationError(error) {
        // Show a basic error message if the game fails to initialize
        document.body.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #1a1a2e;
                color: #ff4444;
                padding: 30px;
                border-radius: 10px;
                border: 2px solid #ff4444;
                font-family: Arial, sans-serif;
                text-align: center;
                max-width: 500px;
            ">
                <h2>🚫 Game Initialization Failed</h2>
                <p><strong>Error:</strong> ${error.message}</p>
                <p>Please try refreshing the page or check if your browser supports HTML5.</p>
                <button onclick="location.reload()" style="
                    background: #ff4444;
                    color: white;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 5px;
                    cursor: pointer;
                    margin-top: 15px;
                ">Retry</button>
            </div>
        `;
    }

    handleRuntimeError(error) {
        console.error('Runtime error occurred:', error);
        
        // Try to recover gracefully
        if (gameStateManager.getCurrentState() === 'PLAYING') {
            gameStateManager.pauseGame();
        }
        
        // Show error message to user (could be expanded)
        this.showErrorMessage('An error occurred. The game has been paused.');
    }

    handleStateError(error) {
        console.error('State management error:', error);
        
        // Try to recover by going to menu
        setTimeout(() => {
            gameStateManager.goToMenu();
        }, 1000);
    }

    showErrorMessage(message) {
        // Simple error notification
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff4444;
            color: white;
            padding: 15px;
            border-radius: 5px;
            z-index: 9999;
            font-family: Arial, sans-serif;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    logGameStatus() {
        console.log('📊 Game Status:', {
            initialized: this.initialized,
            currentState: gameStateManager.getCurrentState(),
            storageAvailable: storageManager.isAvailable,
            version: this.version
        });
    }

    // Public API for debugging and external control
    getStatus() {
        return {
            initialized: this.initialized,
            version: this.version,
            currentState: gameStateManager.getCurrentState(),
            gameData: gameLoop.getCurrentGameData(),
            storageInfo: storageManager.getStorageInfo()
        };
    }

    // Expose game controls for debugging
    debug = {
        gameStateManager,
        gameLoop,
        overlayManager,
        storageManager,
        logStatus: () => this.logGameStatus(),
        addScore: (points) => gameLoop.addScore(points),
        triggerGameOver: () => gameLoop.triggerGameOver(),
        goToState: (state) => gameStateManager.setState(state)
    };
}

// Initialize the game when DOM is loaded
function initializeWhenReady() {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            const game = new TetrisGame();
            game.init();
            
            // Expose game instance globally for debugging
            window.tetrisGame = game;
        });
    } else {
        // DOM is already ready
        const game = new TetrisGame();
        game.init();
        
        // Expose game instance globally for debugging
        window.tetrisGame = game;
    }
}

// Start the initialization process
initializeWhenReady();

export default TetrisGame;