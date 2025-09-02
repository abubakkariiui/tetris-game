// Local Storage Utilities

const STORAGE_KEYS = {
    HIGH_SCORES: 'tetris_high_scores',
    GAME_SETTINGS: 'tetris_settings',
    PLAYER_STATS: 'tetris_player_stats'
};

// Storage wrapper with error handling
export class StorageManager {
    constructor() {
        this.isAvailable = this.checkStorageAvailability();
    }

    checkStorageAvailability() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
            return true;
        } catch (error) {
            console.warn('LocalStorage not available:', error);
            return false;
        }
    }

    setItem(key, value) {
        if (!this.isAvailable) {
            console.warn('Storage not available');
            return false;
        }

        try {
            const serializedValue = JSON.stringify(value);
            localStorage.setItem(key, serializedValue);
            return true;
        } catch (error) {
            console.error('Error saving to storage:', error);
            return false;
        }
    }

    getItem(key, defaultValue = null) {
        if (!this.isAvailable) {
            return defaultValue;
        }

        try {
            const item = localStorage.getItem(key);
            if (item === null) {
                return defaultValue;
            }
            return JSON.parse(item);
        } catch (error) {
            console.error('Error reading from storage:', error);
            return defaultValue;
        }
    }

    removeItem(key) {
        if (!this.isAvailable) {
            return false;
        }

        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from storage:', error);
            return false;
        }
    }

    clear() {
        if (!this.isAvailable) {
            return false;
        }

        try {
            // Only clear our game's keys
            Object.values(STORAGE_KEYS).forEach(key => {
                localStorage.removeItem(key);
            });
            return true;
        } catch (error) {
            console.error('Error clearing storage:', error);
            return false;
        }
    }

    // Get storage usage info
    getStorageInfo() {
        if (!this.isAvailable) {
            return { available: false };
        }

        try {
            const totalSize = new Blob(Object.values(localStorage)).size;
            const gameDataSize = Object.values(STORAGE_KEYS).reduce((total, key) => {
                const value = localStorage.getItem(key);
                return total + (value ? new Blob([value]).size : 0);
            }, 0);

            return {
                available: true,
                totalStorageSize: totalSize,
                gameDataSize: gameDataSize,
                gameDataKeys: Object.keys(STORAGE_KEYS).length
            };
        } catch (error) {
            console.error('Error getting storage info:', error);
            return { available: false, error: error.message };
        }
    }
}

// Singleton instance
export const storageManager = new StorageManager();

// Convenience functions
export const saveData = (key, data) => storageManager.setItem(key, data);
export const loadData = (key, defaultValue) => storageManager.getItem(key, defaultValue);
export const removeData = (key) => storageManager.removeItem(key);
export const clearGameData = () => storageManager.clear();

// Export storage keys for use in other modules
export { STORAGE_KEYS };