/**
 * Input Handler
 * Manages keyboard input for the game
 */

const Input = {
    // Track which keys are currently pressed
    keys: {
        w: false,
        a: false,
        s: false,
        d: false,
        space: false,
        q: false,
        e: false,
        r: false,
        '1': false,
        '2': false,
        '3': false,
    },

    // Track keys that were just pressed this frame (for single-press actions)
    justPressed: {
        space: false,
        q: false,
        e: false,
        r: false,
        '1': false,
        '2': false,
        '3': false,
    },

    /**
     * Initialize input listeners
     */
    init() {
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Prevent default behavior for game keys
        window.addEventListener('keydown', (e) => {
            if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
                e.preventDefault();
            }
        });
    },

    /**
     * Handle key down events
     */
    handleKeyDown(e) {
        const key = this.mapKey(e.code);
        if (key && !this.keys[key]) {
            this.keys[key] = true;
            // Mark as just pressed for single-press actions
            if (key in this.justPressed) {
                this.justPressed[key] = true;
            }
        }
    },

    /**
     * Handle key up events
     */
    handleKeyUp(e) {
        const key = this.mapKey(e.code);
        if (key) {
            this.keys[key] = false;
        }
    },

    /**
     * Map keyboard codes to simple key names
     */
    mapKey(code) {
        const keyMap = {
            'KeyW': 'w',
            'KeyA': 'a',
            'KeyS': 's',
            'KeyD': 'd',
            'Space': 'space',
            'KeyQ': 'q',
            'KeyE': 'e',
            'KeyR': 'r',
            'Digit1': '1',
            'Digit2': '2',
            'Digit3': '3',
        };
        return keyMap[code] || null;
    },

    /**
     * Check if a key is currently held down
     */
    isKeyDown(key) {
        return this.keys[key] || false;
    },

    /**
     * Check if a key was just pressed this frame
     * Automatically clears the flag after checking
     */
    isKeyJustPressed(key) {
        if (this.justPressed[key]) {
            this.justPressed[key] = false;
            return true;
        }
        return false;
    },

    /**
     * Get movement direction as a vector
     * Returns { x: -1/0/1, y: -1/0/1 }
     */
    getMovementDirection() {
        let x = 0;
        let y = 0;

        if (this.keys.a) x -= 1;
        if (this.keys.d) x += 1;
        if (this.keys.w) y -= 1;
        if (this.keys.s) y += 1;

        return { x, y };
    },

    /**
     * Clear all just-pressed flags (call at end of frame)
     */
    clearJustPressed() {
        for (const key in this.justPressed) {
            this.justPressed[key] = false;
        }
    }
};
