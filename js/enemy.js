/**
 * Enemy Module
 * Enemy types, AI behavior, and spawning
 */

// Base Enemy class
class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = 32;
        this.height = 40;
        
        // Stats (overridden by subclasses)
        this.maxHealth = 30;
        this.health = 30;
        this.damage = 5;
        this.defense = 0;
        this.speed = 60;
        this.xpReward = 20;
        
        // AI State
        this.state = 'idle'; // 'idle', 'chase', 'attack', 'hurt', 'dead'
        this.direction = 'down';
        this.targetX = x;
        this.targetY = y;
        
        // Combat
        this.attackRange = 40;
        this.aggroRange = 200;
        this.attackCooldown = 0;
        this.attackSpeed = 1.5; // seconds between attacks
        
        // Animation
        this.hurtTimer = 0;
        this.deathTimer = 0;
        this.animTimer = 0;
    }

    update(deltaTime) {
        if (this.state === 'dead') {
            this.deathTimer -= deltaTime;
            return;
        }

        // Update hurt state
        if (this.hurtTimer > 0) {
            this.hurtTimer -= deltaTime;
        }

        // Update attack cooldown
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }

        // Animation timer
        this.animTimer += deltaTime;

        // AI behavior
        this.updateAI(deltaTime);
    }

    updateAI(deltaTime) {
        const distToPlayer = this.distanceTo(Player.x, Player.y);

        // Check if player is in aggro range
        if (distToPlayer < this.aggroRange) {
            if (distToPlayer < this.attackRange) {
                // In attack range
                this.state = 'attack';
                this.tryAttack();
            } else {
                // Chase player
                this.state = 'chase';
                this.moveTowards(Player.x, Player.y, deltaTime);
            }
        } else {
            // Idle - wander randomly
            this.state = 'idle';
            this.wander(deltaTime);
        }

        // Update facing direction
        this.updateDirection();
    }

    moveTowards(targetX, targetY, deltaTime) {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            const moveX = (dx / dist) * this.speed * deltaTime;
            const moveY = (dy / dist) * this.speed * deltaTime;

            this.x += moveX;
            this.y += moveY;

            // Keep in bounds
            this.x = Math.max(this.width / 2, Math.min(Game.width - this.width / 2, this.x));
            this.y = Math.max(this.height / 2, Math.min(Game.height - this.height / 2, this.y));
        }
    }

    wander(deltaTime) {
        // Random wandering
        if (Math.random() < 0.01) {
            this.targetX = this.x + (Math.random() - 0.5) * 100;
            this.targetY = this.y + (Math.random() - 0.5) * 100;
        }

        const dist = this.distanceTo(this.targetX, this.targetY);
        if (dist > 5) {
            this.moveTowards(this.targetX, this.targetY, deltaTime * 0.5);
        }
    }

    updateDirection() {
        const dx = Player.x - this.x;
        const dy = Player.y - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            this.direction = dx > 0 ? 'right' : 'left';
        } else {
            this.direction = dy > 0 ? 'down' : 'up';
        }
    }

    tryAttack() {
        if (this.attackCooldown <= 0) {
            this.attackCooldown = this.attackSpeed;
            this.performAttack();
        }
    }

    performAttack() {
        const dist = this.distanceTo(Player.x, Player.y);
        if (dist < this.attackRange + 20) {
            Combat.enemyAttackPlayer(this);
        }
    }

    takeDamage(amount) {
        const actualDamage = Math.max(1, amount - this.defense);
        this.health -= actualDamage;
        this.hurtTimer = 0.2;
        this.state = 'hurt';

        // Show damage number
        Game.showDamageNumber(this.x, this.y - this.height / 2, actualDamage);

        // Knockback
        const knockbackForce = 20;
        const dx = this.x - Player.x;
        const dy = this.y - Player.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        this.x += (dx / dist) * knockbackForce;
        this.y += (dy / dist) * knockbackForce;

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.state = 'dead';
        this.deathTimer = 1;
        Player.addXP(this.xpReward);
        console.log(`${this.type} defeated! +${this.xpReward} XP`);

        // Drop loot
        const drops = Loot.dropFromEnemy(this);
        drops.forEach(item => Game.loot.push(item));
    }

    distanceTo(x, y) {
        const dx = x - this.x;
        const dy = y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    draw(ctx) {
        if (this.state === 'dead' && this.deathTimer <= 0) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Death fade
        if (this.state === 'dead') {
            ctx.globalAlpha = this.deathTimer;
        }

        // Hurt flash
        if (this.hurtTimer > 0) {
            ctx.filter = 'brightness(2)';
        }

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, this.height / 2 - 3, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw specific enemy type
        this.drawBody(ctx);

        // Health bar
        if (this.state !== 'dead') {
            this.drawHealthBar(ctx);
        }

        ctx.restore();
    }

    drawBody(ctx) {
        // Override in subclasses
        ctx.fillStyle = '#666';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    }

    drawHealthBar(ctx) {
        const barWidth = 30;
        const barHeight = 4;
        const barY = -this.height / 2 - 8;

        ctx.fillStyle = '#333';
        ctx.fillRect(-barWidth / 2, barY, barWidth, barHeight);

        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = '#cc2222';
        ctx.fillRect(-barWidth / 2, barY, barWidth * healthPercent, barHeight);
    }
}

// Zombie - slow but tanky
class Zombie extends Enemy {
    constructor(x, y) {
        super(x, y, 'Zombie');
        this.maxHealth = 40;
        this.health = 40;
        this.damage = 8;
        this.defense = 2;
        this.speed = 40;
        this.xpReward = 15;
        this.attackSpeed = 2;
        this.width = 28;
        this.height = 44;
    }

    drawBody(ctx) {
        // Legs
        ctx.fillStyle = '#3a4a3a';
        ctx.fillRect(-8, 6, 6, 14);
        ctx.fillRect(2, 6, 6, 14);

        // Body - decayed
        ctx.fillStyle = '#5a6a5a';
        ctx.fillRect(-10, -10, 20, 20);

        // Arms hanging
        ctx.fillStyle = '#5a6a5a';
        ctx.fillRect(-14, -5, 6, 18);
        ctx.fillRect(8, -5, 6, 18);

        // Head
        ctx.fillStyle = '#6a7a6a';
        ctx.beginPath();
        ctx.arc(0, -16, 9, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (glowing)
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(-5, -18, 3, 3);
        ctx.fillRect(2, -18, 3, 3);

        // Wound
        ctx.fillStyle = '#8b0000';
        ctx.fillRect(-6, -6, 4, 6);
    }
}

// Skeleton - medium speed, uses weapon
class Skeleton extends Enemy {
    constructor(x, y) {
        super(x, y, 'Skeleton');
        this.maxHealth = 25;
        this.health = 25;
        this.damage = 12;
        this.defense = 0;
        this.speed = 70;
        this.xpReward = 20;
        this.attackRange = 45;
        this.attackSpeed = 1.2;
    }

    drawBody(ctx) {
        // Legs (bones)
        ctx.fillStyle = '#d4c8b0';
        ctx.fillRect(-7, 8, 4, 14);
        ctx.fillRect(3, 8, 4, 14);

        // Ribcage
        ctx.fillStyle = '#d4c8b0';
        ctx.fillRect(-8, -8, 16, 18);
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-5, -5, 3, 12);
        ctx.fillRect(2, -5, 3, 12);

        // Arms
        ctx.fillStyle = '#d4c8b0';
        ctx.fillRect(-12, -6, 4, 14);
        ctx.fillRect(8, -6, 4, 14);

        // Skull
        ctx.fillStyle = '#e8dcc8';
        ctx.beginPath();
        ctx.arc(0, -14, 8, 0, Math.PI * 2);
        ctx.fill();

        // Eye sockets
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-3, -15, 2, 0, Math.PI * 2);
        ctx.arc(3, -15, 2, 0, Math.PI * 2);
        ctx.fill();

        // Red eyes
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(-3, -15, 1, 0, Math.PI * 2);
        ctx.arc(3, -15, 1, 0, Math.PI * 2);
        ctx.fill();

        // Sword
        ctx.fillStyle = '#708090';
        ctx.fillRect(12, -10, 4, 25);
        ctx.fillStyle = '#5a4030';
        ctx.fillRect(10, 12, 8, 4);
    }
}

// Demon Hound - fast but weak
class DemonHound extends Enemy {
    constructor(x, y) {
        super(x, y, 'DemonHound');
        this.maxHealth = 20;
        this.health = 20;
        this.damage = 10;
        this.defense = 0;
        this.speed = 120;
        this.xpReward = 25;
        this.attackRange = 35;
        this.attackSpeed = 0.8;
        this.aggroRange = 250;
        this.width = 36;
        this.height = 24;
    }

    drawBody(ctx) {
        // Body (quadruped)
        ctx.fillStyle = '#4a2020';
        ctx.fillRect(-16, -6, 32, 14);

        // Legs
        ctx.fillStyle = '#3a1515';
        ctx.fillRect(-14, 6, 5, 10);
        ctx.fillRect(-4, 6, 5, 10);
        ctx.fillRect(4, 6, 5, 10);
        ctx.fillRect(10, 6, 5, 10);

        // Head
        ctx.fillStyle = '#5a2525';
        const headX = this.direction === 'left' ? -20 : (this.direction === 'right' ? 12 : 0);
        ctx.beginPath();
        ctx.ellipse(headX, -4, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (glowing red)
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.arc(headX - 3, -6, 2, 0, Math.PI * 2);
        ctx.arc(headX + 3, -6, 2, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.strokeStyle = '#4a2020';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, -2);
        ctx.quadraticCurveTo(24, -8, 20, -14);
        ctx.stroke();
    }
}

// BOSS - The Butcher (Act 1 Boss)
class TheBoss extends Enemy {
    constructor(x, y) {
        super(x, y, 'The Butcher');
        this.maxHealth = 500;
        this.health = 500;
        this.damage = 25;
        this.defense = 10;
        this.speed = 50;
        this.xpReward = 200;
        this.attackRange = 60;
        this.attackSpeed = 1.8;
        this.aggroRange = 400;
        this.width = 48;
        this.height = 64;
        this.isBoss = true;

        // Boss abilities
        this.chargeTimer = 0;
        this.chargeCooldown = 5;
        this.isCharging = false;
        this.chargeTargetX = 0;
        this.chargeTargetY = 0;
    }

    updateAI(deltaTime) {
        const distToPlayer = this.distanceTo(Player.x, Player.y);

        // Update charge cooldown
        if (this.chargeTimer > 0) {
            this.chargeTimer -= deltaTime;
        }

        // Charging attack
        if (this.isCharging) {
            const speed = 400;
            const dx = this.chargeTargetX - this.x;
            const dy = this.chargeTargetY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 20) {
                this.x += (dx / dist) * speed * deltaTime;
                this.y += (dy / dist) * speed * deltaTime;
                
                // Check if hit player during charge
                if (this.distanceTo(Player.x, Player.y) < 50) {
                    Combat.enemyAttackPlayer(this);
                    this.isCharging = false;
                }
            } else {
                this.isCharging = false;
            }
            return;
        }

        // Try to charge
        if (distToPlayer < 300 && distToPlayer > 100 && this.chargeTimer <= 0) {
            this.startCharge();
            return;
        }

        // Normal AI
        if (distToPlayer < this.attackRange) {
            this.state = 'attack';
            this.tryAttack();
        } else {
            this.state = 'chase';
            this.moveTowards(Player.x, Player.y, deltaTime);
        }

        this.updateDirection();
    }

    startCharge() {
        this.isCharging = true;
        this.chargeTimer = this.chargeCooldown;
        this.chargeTargetX = Player.x;
        this.chargeTargetY = Player.y;
        console.log('The Butcher charges!');
    }

    drawBody(ctx) {
        // Massive body
        ctx.fillStyle = '#5a3030';
        ctx.fillRect(-22, -20, 44, 50);

        // Legs
        ctx.fillStyle = '#4a2020';
        ctx.fillRect(-18, 28, 14, 20);
        ctx.fillRect(4, 28, 14, 20);

        // Arms (huge)
        ctx.fillStyle = '#6a4040';
        ctx.fillRect(-32, -15, 14, 35);
        ctx.fillRect(18, -15, 14, 35);

        // Head
        ctx.fillStyle = '#7a5050';
        ctx.beginPath();
        ctx.arc(0, -28, 16, 0, Math.PI * 2);
        ctx.fill();

        // Horns
        ctx.fillStyle = '#3a2020';
        ctx.beginPath();
        ctx.moveTo(-12, -38);
        ctx.lineTo(-18, -55);
        ctx.lineTo(-8, -42);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(12, -38);
        ctx.lineTo(18, -55);
        ctx.lineTo(8, -42);
        ctx.fill();

        // Glowing eyes
        ctx.fillStyle = '#ff0000';
        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(-6, -30, 4, 0, Math.PI * 2);
        ctx.arc(6, -30, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Cleaver weapon
        ctx.fillStyle = '#708090';
        ctx.fillRect(28, -25, 8, 45);
        ctx.fillStyle = '#505050';
        ctx.beginPath();
        ctx.moveTo(36, -25);
        ctx.lineTo(55, -15);
        ctx.lineTo(55, 15);
        ctx.lineTo(36, 20);
        ctx.closePath();
        ctx.fill();

        // Charge indicator
        if (this.isCharging) {
            ctx.strokeStyle = '#ff4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 40 + Math.sin(Date.now() * 0.02) * 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Boss health bar (larger)
        if (this.state !== 'dead') {
            this.drawBossHealthBar(ctx);
        }
    }

    drawBossHealthBar(ctx) {
        const barWidth = 60;
        const barHeight = 8;
        const barY = -this.height / 2 - 15;

        // Background
        ctx.fillStyle = '#222';
        ctx.fillRect(-barWidth / 2 - 2, barY - 2, barWidth + 4, barHeight + 4);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(-barWidth / 2, barY, barWidth, barHeight);

        // Health fill
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = '#cc2222';
        ctx.fillRect(-barWidth / 2, barY, barWidth * healthPercent, barHeight);

        // Boss name
        ctx.fillStyle = '#ff6666';
        ctx.font = 'bold 12px serif';
        ctx.textAlign = 'center';
        ctx.fillText('THE BUTCHER', 0, barY - 5);
    }

    drawHealthBar(ctx) {
        // Override - use boss health bar instead
    }

    die() {
        this.state = 'dead';
        this.deathTimer = 2;
        Player.addXP(this.xpReward);
        console.log('THE BUTCHER HAS BEEN DEFEATED!');

        // Drop epic loot
        const drops = [];
        for (let i = 0; i < 5; i++) {
            const item = Loot.generateItem(Game.currentWave + 3);
            // Force higher rarity for boss drops
            if (Math.random() < 0.5) {
                item.rarity = RARITY.RARE;
                Loot.addModifiers(item, RARITY.RARE);
            }
            const offsetX = (Math.random() - 0.5) * 80;
            const offsetY = (Math.random() - 0.5) * 80;
            drops.push(new LootItem(item, this.x + offsetX, this.y + offsetY));
        }
        drops.forEach(item => Game.loot.push(item));

        // Trigger victory
        setTimeout(() => {
            Game.victory();
        }, 2000);
    }
}

// Enemy spawner utility
const EnemySpawner = {
    spawnZombie(x, y) {
        return new Zombie(x, y);
    },

    spawnSkeleton(x, y) {
        return new Skeleton(x, y);
    },

    spawnDemonHound(x, y) {
        return new DemonHound(x, y);
    },

    spawnRandom(x, y) {
        const types = [Zombie, Skeleton, DemonHound];
        const EnemyClass = types[Math.floor(Math.random() * types.length)];
        return new EnemyClass(x, y);
    },

    spawnWave(count, avoidX, avoidY, minDist = 150) {
        const enemies = [];
        for (let i = 0; i < count; i++) {
            let x, y, attempts = 0;
            do {
                x = 50 + Math.random() * (Game.width - 100);
                y = 50 + Math.random() * (Game.height - 200);
                attempts++;
            } while (
                Math.sqrt((x - avoidX) ** 2 + (y - avoidY) ** 2) < minDist && 
                attempts < 20
            );
            enemies.push(this.spawnRandom(x, y));
        }
        return enemies;
    },

    spawnBoss(avoidX, avoidY) {
        // Spawn boss on opposite side of player
        let x = avoidX < Game.width / 2 ? Game.width - 100 : 100;
        let y = Game.height / 2;
        return new TheBoss(x, y);
    }
};
