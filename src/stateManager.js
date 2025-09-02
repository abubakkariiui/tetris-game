import { GAME_STATES, canTransitionTo, getStateConfig, isValidState } from './gameState.js';

// Event system for state changes
class EventEmitter {
    constructor() {
        this.events = {};
    }

    on(event, callback) {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(callback);
    }

    off(event, callback) {
        if (this.events[event]) {
            this.events[event] = this.events[event].filter(cb => cb !== callback);
        }
    }

    emit(event, ...args) {
        if (this.events[event]) {
            this.events[event].forEach(callback => {
                try {
                    callback(...args);
                } catch (error) {
                    console.error('Error in event callback:', error);
                }
            });
        }
    }
}

// Main State Manager Class
export class StateManager extends EventEmitter {
    constructor(initialState = GAME_STATES.MENU) {
        super();
        this.currentState = null;
        this.previousState = null;
        this.stateHistory = [];
        this.transitionInProgress = false;
        
        // Initialize with the given state
        this.setState(initialState, true);
    }

    getCurrentState() {
        return this.currentState;
    }

    getPreviousState() {
        return this.previousState;
    }

    getStateHistory() {
        return [...this.stateHistory];
    }

    async setState(newState, skipValidation = false) {
        // Prevent concurrent transitions
        if (this.transitionInProgress) {
            console.warn('State transition already in progress');
            return false;
        }

        // Validate state
        if (!isValidState(newState)) {
            console.error('Invalid state:', newState);
            return false;
        }

        // Check transition validity (skip for initial state)
        if (!skipValidation && this.currentState && !canTransitionTo(this.currentState, newState)) {
            console.error(`Invalid transition from ${this.currentState} to ${newState}`);
            return false;
        }

        this.transitionInProgress = true;

        try {
            const oldState = this.currentState;
            
            // Emit before transition event
            this.emit('beforeStateChange', { from: oldState, to: newState });

            // Cleanup old state
            if (oldState) {
                await this.cleanupState(oldState);
                this.emit(`leave${oldState}`, { from: oldState, to: newState });
            }

            // Update state
            this.previousState = this.currentState;
            this.currentState = newState;
            
            // Record in history
            this.stateHistory.push({
                state: newState,
                timestamp: Date.now(),
                from: oldState
            });

            // Initialize new state
            await this.initializeState(newState);

            // Emit after transition events
            this.emit('stateChanged', { from: oldState, to: newState });
            this.emit(`enter${newState}`, { from: oldState, to: newState });

            return true;
        } catch (error) {
            console.error('Error during state transition:', error);
            this.transitionInProgress = false;
            return false;
        } finally {
            this.transitionInProgress = false;
        }
    }

    async cleanupState(state) {
        const config = getStateConfig(state);
        
        // Hide UI elements for the old state
        if (config?.hideUI) {
            this.emit('hideUI', config.hideUI);
        }

        // State-specific cleanup
        switch (state) {
            case GAME_STATES.PLAYING:
                this.emit('pauseGame');
                break;
            case GAME_STATES.PAUSED:
                // No specific cleanup needed
                break;
            case GAME_STATES.MENU:
            case GAME_STATES.GAME_OVER:
                // No specific cleanup needed
                break;
        }
    }

    async initializeState(state) {
        const config = getStateConfig(state);
        
        // Show UI elements for the new state
        if (config?.showUI) {
            this.emit('showUI', config.showUI);
        }

        // Hide UI elements that shouldn't be shown
        if (config?.hideUI) {
            this.emit('hideUI', config.hideUI);
        }

        // State-specific initialization
        switch (state) {
            case GAME_STATES.PLAYING:
                this.emit('resumeGame');
                break;
            case GAME_STATES.PAUSED:
                this.emit('pauseGame');
                break;
            case GAME_STATES.MENU:
                this.emit('showMenu');
                break;
            case GAME_STATES.GAME_OVER:
                this.emit('showGameOver');
                break;
        }
    }

    // Convenience methods for common transitions
    async startGame() {
        return await this.setState(GAME_STATES.PLAYING);
    }

    async pauseGame() {
        if (this.currentState === GAME_STATES.PLAYING) {
            return await this.setState(GAME_STATES.PAUSED);
        }
        return false;
    }

    async resumeGame() {
        if (this.currentState === GAME_STATES.PAUSED) {
            return await this.setState(GAME_STATES.PLAYING);
        }
        return false;
    }

    async goToMenu() {
        return await this.setState(GAME_STATES.MENU);
    }

    async gameOver() {
        if (this.currentState === GAME_STATES.PLAYING || this.currentState === GAME_STATES.PAUSED) {
            return await this.setState(GAME_STATES.GAME_OVER);
        }
        return false;
    }

    async restartGame() {
        if (this.currentState === GAME_STATES.GAME_OVER) {
            return await this.setState(GAME_STATES.PLAYING);
        }
        return false;
    }

    // Helper methods
    isPlaying() {
        return this.currentState === GAME_STATES.PLAYING;
    }

    isPaused() {
        return this.currentState === GAME_STATES.PAUSED;
    }

    isGameOver() {
        return this.currentState === GAME_STATES.GAME_OVER;
    }

    isInMenu() {
        return this.currentState === GAME_STATES.MENU;
    }

    shouldPauseGameLoop() {
        return getStateConfig(this.currentState)?.pauseGameLoop || false;
    }

    getAllowedInputs() {
        return getStateConfig(this.currentState)?.allowedInputs || [];
    }

    // Debug information
    getDebugInfo() {
        return {
            currentState: this.currentState,
            previousState: this.previousState,
            transitionInProgress: this.transitionInProgress,
            historyCount: this.stateHistory.length,
            lastTransition: this.stateHistory[this.stateHistory.length - 1]
        };
    }
}

// Singleton instance
export const gameStateManager = new StateManager();

// Export convenience functions that use the singleton
export const getCurrentState = () => gameStateManager.getCurrentState();
export const setState = (state) => gameStateManager.setState(state);
export const startGame = () => gameStateManager.startGame();
export const pauseGame = () => gameStateManager.pauseGame();
export const resumeGame = () => gameStateManager.resumeGame();
export const goToMenu = () => gameStateManager.goToMenu();
export const gameOver = () => gameStateManager.gameOver();
export const restartGame = () => gameStateManager.restartGame();