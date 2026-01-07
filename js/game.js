/**
 * Main Game Module
 * Handles game loop, initialization, and core game state
 */

const Game = {
    // Canvas and rendering
    canvas: null,
    ctx: null,
    width: 960,
    height: 640,

    // Game state
    state: 'playing', // 'playing', 'paused', 'gameover', 'victory'
    
    // Timing
    lastTime: 0,
    deltaTime: 0,

    // Enemies array
    enemies: [],

    // Combat effects
    effects: [],

    // Loot on ground
    loot: [],

    // Wave system
    currentWave: 0,
    enemiesPerWave: 3,
    bossWave: 5, // Boss spawns on wave 5
    bossSpawned: false,

    /**
     * Initialize the game
     */
    init() {
        // Get canvas and context
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Set canvas size
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        // Initialize systems
        Input.init();
        Inventory.init();
        Player.init();

        // Spawn initial enemies
        this.spawnNextWave();

        // Start game loop
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time));

        console.log('Game initialized!');
        console.log(`Barbarian - Level ${Player.level} | HP: ${Player.maxHealth} | DMG: ${Player.baseDamage}`);
    },

    /**
     * Spawn next wave of enemies
     */
    spawnNextWave() {
        this.currentWave++;
        
        // Boss wave
        if (this.currentWave >= this.bossWave && !this.bossSpawned) {
            this.bossSpawned = true;
            const boss = EnemySpawner.spawnBoss(Player.x, Player.y);
            this.enemies = [boss];
            // Add some minions with the boss
            const minions = EnemySpawner.spawnWave(3, Player.x, Player.y, 150);
            this.enemies.push(...minions);
            console.log('⚔️ BOSS WAVE: The Butcher has appeared!');
            this.showBossWarning();
            return;
        }

        const count = this.enemiesPerWave + Math.floor(this.currentWave / 2);
        this.enemies = EnemySpawner.spawnWave(count, Player.x, Player.y, 200);
        console.log(`Wave ${this.currentWave}: ${count} enemies spawned!`);
    },

    /**
     * Show boss warning message
     */
    showBossWarning() {
        const container = document.getElementById('damage-numbers');
        const warning = document.createElement('div');
        warning.className = 'boss-warning';
        warning.innerHTML = '⚔️ THE BUTCHER APPROACHES ⚔️';
        warning.style.cssText = `
            position: fixed;
            top: 40%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ff4444;
            font-size: 32px;
            font-weight: bold;
            text-shadow: 0 0 20px #ff0000, 2px 2px 4px #000;
            z-index: 100;
            animation: bossWarn 3s forwards;
            letter-spacing: 4px;
        `;
        container.appendChild(warning);
        setTimeout(() => warning.remove(), 3000);
    },

    /**
     * Main game loop
     */
    gameLoop(currentTime) {
        // Calculate delta time in seconds
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Cap delta time to prevent large jumps
        if (this.deltaTime > 0.1) this.deltaTime = 0.1;

        // Update game state
        if (this.state === 'playing') {
            this.update();
        }

        // Check for restart
        if ((this.state === 'gameover' || this.state === 'victory') && Input.isKeyJustPressed('r')) {
            this.restart();
        }

        // Render
        this.render();

        // Clear single-press inputs
        Input.clearJustPressed();

        // Continue loop
        requestAnimationFrame((time) => this.gameLoop(time));
    },

    /**
     * Update game logic
     */
    update() {
        // Update player
        Player.update(this.deltaTime);

        // Update enemies
        this.enemies.forEach(enemy => enemy.update(this.deltaTime));

        // Remove dead enemies (after death animation)
        this.enemies = this.enemies.filter(e => !(e.state === 'dead' && e.deathTimer <= 0));

        // Check for wave clear
        if (this.enemies.length === 0) {
            this.spawnNextWave();
        }

        // Update loot
        this.loot.forEach(item => item.update(this.deltaTime));

        // Check for loot pickup (E key)
        if (Input.isKeyJustPressed('e')) {
            this.tryPickupLoot();
        }

        // Update combat effects
        Combat.updateEffects(this.deltaTime);

        // Update UI
        this.updateUI();
    },

    /**
     * Try to pick up nearby loot
     */
    tryPickupLoot() {
        for (let i = this.loot.length - 1; i >= 0; i--) {
            const item = this.loot[i];
            if (item.canPickup(Player.x, Player.y)) {
                if (Inventory.pickupItem(item)) {
                    this.loot.splice(i, 1);
                    return; // Pick up one item at a time
                }
            }
        }
    },

    /**
     * Update HUD elements
     */
    updateUI() {
        // Update health orb (fills from bottom)
        const healthPercent = (Player.health / Player.maxHealth) * 100;
        document.getElementById('health-fill').style.height = `${healthPercent}%`;
        document.getElementById('health-text').textContent = `${Math.floor(Player.health)}`;

        // Update mana orb (fills from bottom)
        const manaPercent = (Player.mana / Player.maxMana) * 100;
        document.getElementById('mana-fill').style.height = `${manaPercent}%`;
        document.getElementById('mana-text').textContent = `${Math.floor(Player.mana)}`;

        // Update level display
        document.getElementById('level-display').textContent = `Level ${Player.level}`;

        // Update XP bar
        const xpPercent = (Player.xp / Player.xpToLevel) * 100;
        document.getElementById('xp-fill').style.width = `${xpPercent}%`;

        // Update potions
        document.getElementById('potion-count').textContent = Player.potions;

        // Update skill cooldowns
        this.updateSkillCooldown('skill-1', Player.skillCooldowns.bash, 1.5);
        this.updateSkillCooldown('skill-2', Player.skillCooldowns.leap, 3);
        this.updateSkillCooldown('skill-3', Player.skillCooldowns.whirlwind, 4);

        // Update wave info
        document.getElementById('wave-display').textContent = `Wave ${this.currentWave}`;
        document.getElementById('enemies-display').textContent = `Enemies: ${this.enemies.filter(e => e.state !== 'dead').length}`;

        // Update equipment display
        this.updateEquipmentUI();
    },

    /**
     * Update equipment display
     */
    updateEquipmentUI() {
        const equip = Inventory.getEquipmentInfo();
        
        // Weapon
        if (equip.weapon) {
            const weaponName = document.getElementById('weapon-name');
            weaponName.textContent = equip.weapon.fullName;
            weaponName.style.color = equip.weapon.rarity.color;
            document.getElementById('weapon-stat').textContent = `+${equip.weapon.damage} DMG`;
        }

        // Armor
        if (equip.armor) {
            const armorName = document.getElementById('armor-name');
            armorName.textContent = equip.armor.fullName;
            armorName.style.color = equip.armor.rarity.color;
            document.getElementById('armor-stat').textContent = `+${equip.armor.defense} DEF`;
        }
    },

    /**
     * Update individual skill cooldown display
     */
    updateSkillCooldown(elementId, currentCooldown, maxCooldown) {
        const skillEl = document.getElementById(elementId);
        const cooldownEl = skillEl.querySelector('.skill-cooldown');
        
        if (currentCooldown > 0) {
            const percent = (currentCooldown / maxCooldown) * 100;
            cooldownEl.style.height = `${percent}%`;
            skillEl.classList.add('on-cooldown');
        } else {
            cooldownEl.style.height = '0%';
            skillEl.classList.remove('on-cooldown');
        }
    },

    /**
     * Render the game
     */
    render() {
        const ctx = this.ctx;

        // Clear canvas
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, this.width, this.height);

        // Draw ground
        this.drawGround();

        // Draw loot on ground
        this.loot.forEach(item => item.draw(ctx));

        // Draw enemies
        this.enemies.forEach(enemy => enemy.draw(ctx));

        // Draw combat effects
        Combat.drawEffects(ctx);

        // Draw player
        Player.draw(ctx);
        Player.drawAttackEffect(ctx);

        // Draw game over screen
        if (this.state === 'gameover') {
            this.drawGameOver();
        }

        // Draw victory screen
        if (this.state === 'victory') {
            this.drawVictory();
        }
    },

    /**
     * Draw ground/floor pattern - Dark dungeon style
     */
    drawGround() {
        const ctx = this.ctx;
        const tileSize = 48;

        // Draw base dark floor
        for (let x = 0; x < this.width; x += tileSize) {
            for (let y = 0; y < this.height; y += tileSize) {
                // Create variation using pseudo-random based on position
                const noise = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 0.5 + 0.5;
                const baseColor = Math.floor(15 + noise * 10);
                
                // Darker stone floor colors
                ctx.fillStyle = `rgb(${baseColor}, ${baseColor - 2}, ${baseColor - 4})`;
                ctx.fillRect(x, y, tileSize, tileSize);

                // Add stone tile cracks/borders
                ctx.strokeStyle = `rgba(0, 0, 0, 0.4)`;
                ctx.lineWidth = 1;
                ctx.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
                
                // Add subtle highlight on some tiles
                if ((x + y) % (tileSize * 3) === 0) {
                    ctx.fillStyle = 'rgba(40, 35, 30, 0.3)';
                    ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
                }
            }
        }

        // Add some atmosphere - dark vignette effect
        const gradient = ctx.createRadialGradient(
            this.width / 2, this.height / 2, 100,
            this.width / 2, this.height / 2, this.width / 1.5
        );
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);

        // Add flickering torch light effect around player
        if (Player) {
            const torchGradient = ctx.createRadialGradient(
                Player.x, Player.y, 20,
                Player.x, Player.y, 200
            );
            const flicker = 0.15 + Math.sin(Date.now() * 0.005) * 0.05;
            torchGradient.addColorStop(0, `rgba(255, 150, 50, ${flicker})`);
            torchGradient.addColorStop(0.5, `rgba(200, 100, 30, ${flicker * 0.3})`);
            torchGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = torchGradient;
            ctx.fillRect(0, 0, this.width, this.height);
        }
    },

    /**
     * Draw game over screen
     */
    drawGameOver() {
        const ctx = this.ctx;

        // Darken background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 0, this.width, this.height);

        // Game over text
        ctx.fillStyle = '#cc3333';
        ctx.font = 'bold 56px serif';
        ctx.textAlign = 'center';
        ctx.fillText('YOU DIED', this.width / 2, this.height / 2 - 40);

        // Stats
        ctx.fillStyle = '#888';
        ctx.font = '18px serif';
        ctx.fillText(`Reached Wave ${this.currentWave}`, this.width / 2, this.height / 2 + 10);
        ctx.fillText(`Level ${Player.level} Barbarian`, this.width / 2, this.height / 2 + 35);

        // Restart hint
        ctx.fillStyle = '#c9a86c';
        ctx.font = 'bold 20px serif';
        ctx.fillText('Press R to Restart', this.width / 2, this.height / 2 + 80);
    },

    /**
     * Draw victory screen
     */
    drawVictory() {
        const ctx = this.ctx;

        // Darken background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 0, this.width, this.height);

        // Victory text
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 56px serif';
        ctx.textAlign = 'center';
        ctx.fillText('VICTORY!', this.width / 2, this.height / 2 - 60);

        // Subtitle
        ctx.fillStyle = '#c9a86c';
        ctx.font = '24px serif';
        ctx.fillText('The Butcher Has Been Slain', this.width / 2, this.height / 2 - 20);

        // Stats
        ctx.fillStyle = '#888';
        ctx.font = '18px serif';
        ctx.fillText(`Level ${Player.level} Barbarian`, this.width / 2, this.height / 2 + 20);
        ctx.fillText(`Health: ${Math.floor(Player.health)}/${Player.maxHealth}`, this.width / 2, this.height / 2 + 45);

        // Restart hint
        ctx.fillStyle = '#c9a86c';
        ctx.font = 'bold 20px serif';
        ctx.fillText('Press R to Play Again', this.width / 2, this.height / 2 + 90);
    },

    /**
     * Trigger victory
     */
    victory() {
        this.state = 'victory';
        console.log('🏆 VICTORY! Act 1 Complete!');
    },

    /**
     * Restart the game
     */
    restart() {
        // Reset game state
        this.state = 'playing';
        this.currentWave = 0;
        this.bossSpawned = false;
        this.enemies = [];
        this.loot = [];
        this.effects = [];

        // Reset player
        Player.x = this.width / 2;
        Player.y = this.height / 2;
        Player.level = 1;
        Player.xp = 0;
        Player.xpToLevel = 100;
        Player.strength = 10;
        Player.vitality = 10;
        Player.energy = 5;
        Player.potions = 5;
        Player.equipmentDamage = 0;
        Player.equipmentDefense = 0;
        Player.equipmentStrength = 0;
        Player.equipmentVitality = 0;
        Player.equipmentMaxHealth = 0;
        Player.equipmentMaxMana = 0;

        // Reset inventory
        Inventory.init();
        Player.calculateDerivedStats();
        Player.health = Player.maxHealth;
        Player.mana = Player.maxMana;

        // Spawn first wave
        this.spawnNextWave();

        console.log('Game restarted!');
    },

    /**
     * Spawn an enemy at position
     */
    spawnEnemy(type, x, y) {
        // Will be implemented in enemy.js
    },

    /**
     * Remove dead enemies
     */
    removeDeadEnemies() {
        this.enemies = this.enemies.filter(e => e.health > 0);
    },

    /**
     * Show floating damage number
     */
    showDamageNumber(x, y, damage, type = 'enemy-damage') {
        const container = document.getElementById('damage-numbers');
        const dmgEl = document.createElement('div');
        dmgEl.className = `damage-number ${type}`;
        dmgEl.textContent = damage;
        
        // Convert game coordinates to screen position
        const canvasRect = this.canvas.getBoundingClientRect();
        dmgEl.style.left = `${canvasRect.left + x + (Math.random() - 0.5) * 30}px`;
        dmgEl.style.top = `${canvasRect.top + y}px`;
        
        container.appendChild(dmgEl);
        
        // Remove after animation
        setTimeout(() => dmgEl.remove(), 1000);
    },

    /**
     * Show critical damage number
     */
    showCritDamage(x, y, damage) {
        this.showDamageNumber(x, y, damage + '!', 'enemy-damage crit');
    }
};

// Start game when page loads
window.addEventListener('load', () => Game.init());
