/**
 * Player Module
 * Barbarian class with stats, skills, and combat
 */

const Player = {
    // Position and dimensions
    x: 480,
    y: 320,
    width: 32,
    height: 48,

    // Movement
    speed: 200,
    direction: 'down', // 'up', 'down', 'left', 'right'

    // Core Stats
    level: 1,
    xp: 0,
    xpToLevel: 100,

    // Attributes (can be increased on level up)
    strength: 10,      // Increases damage
    vitality: 10,      // Increases max health
    energy: 5,         // Increases max mana

    // Derived Stats
    maxHealth: 100,
    health: 100,
    maxMana: 50,
    mana: 50,
    baseDamage: 10,
    defense: 5,

    // Equipment bonuses
    equipmentDamage: 0,
    equipmentDefense: 0,
    equipmentStrength: 0,
    equipmentVitality: 0,
    equipmentMaxHealth: 0,
    equipmentMaxMana: 0,

    // Combat state
    isAttacking: false,
    attackTimer: 0,
    attackDuration: 0.3,
    attackCooldown: 0,

    // Skill cooldowns
    skillCooldowns: {
        bash: 0,
        leap: 0,
        whirlwind: 0,
        battleCry: 0
    },

    // Active effects
    effects: {
        battleCry: { active: false, timer: 0, damageBonus: 0 }
    },

    // Inventory
    potions: 5,
    gold: 0,

    // Equipment (simplified)
    equipment: {
        weapon: null,
        armor: null
    },

    /**
     * Initialize player stats
     */
    init() {
        this.calculateDerivedStats();
        this.health = this.maxHealth;
        this.mana = this.maxMana;
    },

    /**
     * Calculate derived stats from attributes and equipment
     */
    calculateDerivedStats() {
        const totalStr = this.strength + this.equipmentStrength;
        const totalVit = this.vitality + this.equipmentVitality;
        
        this.maxHealth = 80 + (totalVit * 4) + (this.level * 10) + this.equipmentMaxHealth;
        this.maxMana = 30 + (this.energy * 4) + (this.level * 5) + this.equipmentMaxMana;
        this.baseDamage = 5 + (totalStr * 1.5) + (this.level * 2) + this.equipmentDamage;
        this.defense = 2 + Math.floor(totalVit * 0.5) + this.level + this.equipmentDefense;
    },

    /**
     * Get total damage including weapon and buffs
     */
    getTotalDamage() {
        let damage = this.baseDamage;
        
        // Add weapon damage
        if (this.equipment.weapon) {
            damage += this.equipment.weapon.damage || 0;
        }

        // Add battle cry bonus
        if (this.effects.battleCry.active) {
            damage += this.effects.battleCry.damageBonus;
        }

        // Add some randomness (80% to 120%)
        const variance = 0.8 + Math.random() * 0.4;
        return Math.floor(damage * variance);
    },

    /**
     * Update player state
     */
    update(deltaTime) {
        // Update attack state
        if (this.isAttacking) {
            this.attackTimer -= deltaTime;
            if (this.attackTimer <= 0) {
                this.isAttacking = false;
            }
        }

        // Update attack cooldown
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }

        // Update skill cooldowns
        for (const skill in this.skillCooldowns) {
            if (this.skillCooldowns[skill] > 0) {
                this.skillCooldowns[skill] -= deltaTime;
            }
        }

        // Update effects
        this.updateEffects(deltaTime);

        // Regenerate mana slowly
        if (this.mana < this.maxMana) {
            this.mana = Math.min(this.maxMana, this.mana + deltaTime * 2);
        }

        // Handle input
        this.handleInput(deltaTime);
    },

    /**
     * Update active effects
     */
    updateEffects(deltaTime) {
        // Battle Cry
        if (this.effects.battleCry.active) {
            this.effects.battleCry.timer -= deltaTime;
            if (this.effects.battleCry.timer <= 0) {
                this.effects.battleCry.active = false;
                this.effects.battleCry.damageBonus = 0;
                console.log('Battle Cry expired');
            }
        }
    },

    /**
     * Handle player input
     */
    handleInput(deltaTime) {
        // Basic attack
        if (Input.isKeyJustPressed('space')) {
            this.basicAttack();
        }

        // Skills
        if (Input.isKeyJustPressed('1')) {
            this.useBash();
        }
        if (Input.isKeyJustPressed('2')) {
            this.useLeap();
        }
        if (Input.isKeyJustPressed('3')) {
            this.useWhirlwind();
        }

        // Health potion
        if (Input.isKeyJustPressed('q')) {
            this.useHealthPotion();
        }

        // Movement (don't move while attacking or using whirlwind)
        if (!this.isAttacking) {
            this.handleMovement(deltaTime);
        }
    },

    /**
     * Handle movement
     */
    handleMovement(deltaTime) {
        const dir = Input.getMovementDirection();

        // Update facing direction
        if (dir.x < 0) this.direction = 'left';
        else if (dir.x > 0) this.direction = 'right';
        else if (dir.y < 0) this.direction = 'up';
        else if (dir.y > 0) this.direction = 'down';

        // Normalize diagonal movement
        let moveX = dir.x;
        let moveY = dir.y;
        if (moveX !== 0 && moveY !== 0) {
            const length = Math.sqrt(moveX * moveX + moveY * moveY);
            moveX /= length;
            moveY /= length;
        }

        // Apply movement
        this.x += moveX * this.speed * deltaTime;
        this.y += moveY * this.speed * deltaTime;

        // Keep in bounds
        this.x = Math.max(this.width / 2, Math.min(Game.width - this.width / 2, this.x));
        this.y = Math.max(this.height / 2, Math.min(Game.height - this.height / 2, this.y));
    },

    /**
     * Basic Attack
     */
    basicAttack() {
        if (this.attackCooldown > 0) return;

        this.isAttacking = true;
        this.attackTimer = this.attackDuration;
        this.attackCooldown = 0.4;

        // Check for hits in attack range
        this.performAttackHitCheck(this.getTotalDamage(), 50);
    },

    /**
     * Skill 1: Bash - Heavy damage single hit
     */
    useBash() {
        const manaCost = 8;
        const cooldown = 1.5;

        if (this.skillCooldowns.bash > 0) {
            console.log(`Bash on cooldown: ${this.skillCooldowns.bash.toFixed(1)}s`);
            return;
        }
        if (this.mana < manaCost) {
            console.log('Not enough mana for Bash');
            return;
        }

        this.mana -= manaCost;
        this.skillCooldowns.bash = cooldown;
        this.isAttacking = true;
        this.attackTimer = 0.4;

        // Bash does 200% damage
        const damage = Math.floor(this.getTotalDamage() * 2);
        this.performAttackHitCheck(damage, 60);
        
        console.log(`Bash! Damage: ${damage}`);
    },

    /**
     * Skill 2: Leap - Jump to location and stun
     */
    useLeap() {
        const manaCost = 15;
        const cooldown = 3;

        if (this.skillCooldowns.leap > 0) {
            console.log(`Leap on cooldown: ${this.skillCooldowns.leap.toFixed(1)}s`);
            return;
        }
        if (this.mana < manaCost) {
            console.log('Not enough mana for Leap');
            return;
        }

        this.mana -= manaCost;
        this.skillCooldowns.leap = cooldown;

        // Leap forward in facing direction
        const leapDistance = 150;
        let targetX = this.x;
        let targetY = this.y;

        switch (this.direction) {
            case 'up': targetY -= leapDistance; break;
            case 'down': targetY += leapDistance; break;
            case 'left': targetX -= leapDistance; break;
            case 'right': targetX += leapDistance; break;
        }

        // Clamp to bounds
        this.x = Math.max(this.width / 2, Math.min(Game.width - this.width / 2, targetX));
        this.y = Math.max(this.height / 2, Math.min(Game.height - this.height / 2, targetY));

        // Deal damage on landing (AOE)
        const damage = Math.floor(this.getTotalDamage() * 0.8);
        this.performAOEAttack(damage, 80);

        console.log(`Leap! Landed at (${Math.floor(this.x)}, ${Math.floor(this.y)})`);
    },

    /**
     * Skill 3: Whirlwind - Spin attack hitting all nearby
     */
    useWhirlwind() {
        const manaCost = 20;
        const cooldown = 4;

        if (this.skillCooldowns.whirlwind > 0) {
            console.log(`Whirlwind on cooldown: ${this.skillCooldowns.whirlwind.toFixed(1)}s`);
            return;
        }
        if (this.mana < manaCost) {
            console.log('Not enough mana for Whirlwind');
            return;
        }

        this.mana -= manaCost;
        this.skillCooldowns.whirlwind = cooldown;
        this.isAttacking = true;
        this.attackTimer = 0.8;

        // Whirlwind hits all enemies in radius
        const damage = Math.floor(this.getTotalDamage() * 1.5);
        this.performAOEAttack(damage, 70);

        console.log(`Whirlwind! AOE Damage: ${damage}`);
    },

    /**
     * Battle Cry - Buff that increases damage (passive trigger)
     */
    activateBattleCry() {
        const duration = 10;
        const damageBonus = Math.floor(this.baseDamage * 0.5);

        this.effects.battleCry.active = true;
        this.effects.battleCry.timer = duration;
        this.effects.battleCry.damageBonus = damageBonus;

        console.log(`Battle Cry! +${damageBonus} damage for ${duration}s`);
    },

    /**
     * Perform directional attack hit check
     */
    performAttackHitCheck(damage, range) {
        if (typeof Combat !== 'undefined') {
            Combat.playerAttack(this.x, this.y, this.direction, damage, range);
        }
    },

    /**
     * Perform AOE attack around player
     */
    performAOEAttack(damage, radius) {
        if (typeof Combat !== 'undefined') {
            Combat.playerAOEAttack(this.x, this.y, damage, radius);
        }
    },

    /**
     * Use health potion
     */
    useHealthPotion() {
        if (this.potions <= 0) {
            console.log('No potions left!');
            return;
        }
        if (this.health >= this.maxHealth) {
            console.log('Already at full health');
            return;
        }

        this.potions--;
        const healAmount = Math.floor(this.maxHealth * 0.4);
        this.health = Math.min(this.maxHealth, this.health + healAmount);
        
        console.log(`Used potion! Healed ${healAmount}. Potions left: ${this.potions}`);
    },

    /**
     * Take damage from enemy
     */
    takeDamage(amount) {
        // Reduce by defense
        const reducedDamage = Math.max(1, amount - this.defense);
        this.health -= reducedDamage;

        console.log(`Player took ${reducedDamage} damage (${amount} - ${this.defense} def)`);

        if (this.health <= 0) {
            this.health = 0;
            this.die();
        }
    },

    /**
     * Handle player death
     */
    die() {
        console.log('Player died!');
        Game.state = 'gameover';
    },

    /**
     * Add experience points
     */
    addXP(amount) {
        this.xp += amount;
        console.log(`+${amount} XP (${this.xp}/${this.xpToLevel})`);

        while (this.xp >= this.xpToLevel) {
            this.levelUp();
        }
    },

    /**
     * Level up
     */
    levelUp() {
        this.xp -= this.xpToLevel;
        this.level++;
        this.xpToLevel = Math.floor(this.xpToLevel * 1.5);

        // Increase attributes
        this.strength += 2;
        this.vitality += 2;
        this.energy += 1;

        // Recalculate and restore
        this.calculateDerivedStats();
        this.health = this.maxHealth;
        this.mana = this.maxMana;

        // Bonus potion on level up
        this.potions++;

        console.log(`LEVEL UP! Now level ${this.level}`);
        console.log(`STR: ${this.strength} | VIT: ${this.vitality} | ENR: ${this.energy}`);
    },

    /**
     * Draw the player - Barbarian style
     */
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Shadow under player
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, this.height / 2 - 5, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        ctx.fillStyle = '#4a3020';
        ctx.fillRect(-10, 8, 8, 16);
        ctx.fillRect(2, 8, 8, 16);

        // Body/Torso - muscular barbarian
        ctx.fillStyle = '#c9a086'; // Skin tone
        ctx.fillRect(-14, -12, 28, 24);
        
        // Chest armor/straps
        ctx.fillStyle = '#5a4030';
        ctx.fillRect(-12, -8, 24, 4);
        ctx.fillRect(-4, -12, 8, 20);

        // Arms
        ctx.fillStyle = '#c9a086';
        // Left arm
        ctx.fillRect(-20, -8, 8, 18);
        // Right arm
        ctx.fillRect(12, -8, 8, 18);

        // Shoulder pads
        ctx.fillStyle = '#6a5040';
        ctx.fillRect(-22, -10, 10, 8);
        ctx.fillRect(12, -10, 10, 8);

        // Head
        ctx.fillStyle = '#c9a086';
        ctx.beginPath();
        ctx.arc(0, -20, 12, 0, Math.PI * 2);
        ctx.fill();

        // Hair (wild barbarian hair)
        ctx.fillStyle = '#3a2a1a';
        ctx.beginPath();
        ctx.arc(0, -24, 10, Math.PI, 0);
        ctx.fill();
        // Hair strands
        ctx.fillRect(-12, -28, 4, 8);
        ctx.fillRect(8, -28, 4, 8);
        ctx.fillRect(-2, -30, 4, 6);

        // Face details
        ctx.fillStyle = '#2a1a0a';
        // Eyes
        ctx.fillRect(-5, -22, 3, 2);
        ctx.fillRect(2, -22, 3, 2);

        // War paint
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(-8, -18, 16, 2);

        ctx.restore();

        // Draw weapon
        this.drawWeapon(ctx);

        // Draw active effects indicator
        if (this.effects.battleCry.active) {
            ctx.strokeStyle = 'rgba(255, 200, 50, 0.6)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 35, 0, Math.PI * 2);
            ctx.stroke();
        }
    },

    /**
     * Draw weapon based on direction and attack state
     */
    drawWeapon(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Rotation based on direction
        let angle = 0;
        let offsetX = 18;
        let offsetY = -5;

        if (this.direction === 'right') { angle = 0.3; }
        else if (this.direction === 'down') { angle = Math.PI / 2 + 0.3; }
        else if (this.direction === 'left') { angle = Math.PI + 0.3; offsetX = -18; }
        else if (this.direction === 'up') { angle = -Math.PI / 2 + 0.3; }

        // Swing animation
        if (this.isAttacking) {
            const swingProgress = 1 - (this.attackTimer / this.attackDuration);
            angle += Math.sin(swingProgress * Math.PI) * 2;
        }

        ctx.translate(offsetX * Math.cos(angle - 0.3), offsetX * Math.sin(angle - 0.3));
        ctx.rotate(angle);

        // Axe handle
        ctx.fillStyle = '#5a4030';
        ctx.fillRect(0, -3, 35, 6);

        // Axe head
        ctx.fillStyle = '#708090';
        ctx.beginPath();
        ctx.moveTo(28, -12);
        ctx.lineTo(40, -8);
        ctx.lineTo(40, 8);
        ctx.lineTo(28, 12);
        ctx.lineTo(28, -12);
        ctx.fill();

        // Axe edge highlight
        ctx.fillStyle = '#a0b0c0';
        ctx.beginPath();
        ctx.moveTo(36, -6);
        ctx.lineTo(40, -4);
        ctx.lineTo(40, 4);
        ctx.lineTo(36, 6);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    },

    /**
     * Draw attack effects
     */
    drawAttackEffect(ctx) {
        if (!this.isAttacking) return;

        const progress = 1 - (this.attackTimer / this.attackDuration);
        const alpha = 1 - progress;
        const sweepAngle = Math.sin(progress * Math.PI) * 2;

        // Calculate arc position and direction based on facing
        let arcX = this.x;
        let arcY = this.y;
        let startAngle, endAngle;
        const radius = 35 + progress * 15;
        const innerRadius = 30 + progress * 10;

        switch (this.direction) {
            case 'right':
                arcX += 30;
                startAngle = -Math.PI / 3 + sweepAngle;
                endAngle = Math.PI / 3 + sweepAngle;
                break;
            case 'left':
                arcX -= 30;
                startAngle = Math.PI - Math.PI / 3 - sweepAngle;
                endAngle = Math.PI + Math.PI / 3 - sweepAngle;
                break;
            case 'down':
                arcY += 30;
                startAngle = Math.PI / 2 - Math.PI / 3 + sweepAngle;
                endAngle = Math.PI / 2 + Math.PI / 3 + sweepAngle;
                break;
            case 'up':
                arcY -= 30;
                startAngle = -Math.PI / 2 - Math.PI / 3 - sweepAngle;
                endAngle = -Math.PI / 2 + Math.PI / 3 - sweepAngle;
                break;
        }

        // Main slash arc
        ctx.strokeStyle = `rgba(255, 220, 150, ${alpha * 0.8})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(arcX, arcY, radius, startAngle, endAngle);
        ctx.stroke();

        // Inner glow
        ctx.strokeStyle = `rgba(255, 150, 50, ${alpha * 0.5})`;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(arcX, arcY, innerRadius, startAngle, endAngle);
        ctx.stroke();

        // Sparks
        const midAngle = (startAngle + endAngle) / 2;
        for (let i = 0; i < 3; i++) {
            const sparkAngle = midAngle + (i - 1) * 0.3;
            const sparkDist = radius + 10;
            const sparkX = arcX + Math.cos(sparkAngle) * sparkDist;
            const sparkY = arcY + Math.sin(sparkAngle) * sparkDist;
            
            ctx.fillStyle = `rgba(255, 200, 100, ${alpha * (1 - i * 0.2)})`;
            ctx.beginPath();
            ctx.arc(sparkX, sparkY, 3 - i, 0, Math.PI * 2);
            ctx.fill();
        }
    }
};
