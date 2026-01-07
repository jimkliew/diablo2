/**
 * Combat Module
 * Handles hit detection, damage calculations, and combat interactions
 */

const Combat = {
    /**
     * Player attacks in a direction
     */
    playerAttack(x, y, direction, damage, range) {
        // Calculate attack hitbox based on direction
        let hitX = x;
        let hitY = y;
        
        switch (direction) {
            case 'right': hitX += range / 2; break;
            case 'left': hitX -= range / 2; break;
            case 'down': hitY += range / 2; break;
            case 'up': hitY -= range / 2; break;
        }

        // Check all enemies
        let hitCount = 0;
        Game.enemies.forEach(enemy => {
            if (enemy.state === 'dead') return;
            
            const dist = this.distance(hitX, hitY, enemy.x, enemy.y);
            if (dist < range) {
                enemy.takeDamage(damage);
                hitCount++;
            }
        });

        return hitCount;
    },

    /**
     * Player AOE attack (Leap, Whirlwind)
     */
    playerAOEAttack(x, y, damage, radius) {
        let hitCount = 0;
        Game.enemies.forEach(enemy => {
            if (enemy.state === 'dead') return;
            
            const dist = this.distance(x, y, enemy.x, enemy.y);
            if (dist < radius) {
                enemy.takeDamage(damage);
                hitCount++;
            }
        });

        // Show AOE effect
        this.showAOEEffect(x, y, radius);

        return hitCount;
    },

    /**
     * Enemy attacks player
     */
    enemyAttackPlayer(enemy) {
        const damage = enemy.damage;
        Player.takeDamage(damage);
        
        // Show damage on player
        Game.showDamageNumber(Player.x, Player.y - Player.height / 2, damage, 'player-damage');
    },

    /**
     * Calculate distance between two points
     */
    distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * Check if point is in rectangle
     */
    pointInRect(px, py, rx, ry, rw, rh) {
        return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    },

    /**
     * Check collision between two rectangles
     */
    rectCollision(r1x, r1y, r1w, r1h, r2x, r2y, r2w, r2h) {
        return r1x < r2x + r2w &&
               r1x + r1w > r2x &&
               r1y < r2y + r2h &&
               r1y + r1h > r2y;
    },

    /**
     * Show AOE effect visually
     */
    showAOEEffect(x, y, radius) {
        // Store effect for rendering
        if (!Game.effects) Game.effects = [];
        Game.effects.push({
            type: 'aoe',
            x: x,
            y: y,
            radius: radius,
            timer: 0.3,
            maxTimer: 0.3
        });
    },

    /**
     * Update and draw combat effects
     */
    updateEffects(deltaTime) {
        if (!Game.effects) return;

        Game.effects = Game.effects.filter(effect => {
            effect.timer -= deltaTime;
            return effect.timer > 0;
        });
    },

    drawEffects(ctx) {
        if (!Game.effects) return;

        Game.effects.forEach(effect => {
            if (effect.type === 'aoe') {
                const progress = 1 - (effect.timer / effect.maxTimer);
                const alpha = 1 - progress;
                
                ctx.strokeStyle = `rgba(255, 150, 50, ${alpha})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, effect.radius * (0.5 + progress * 0.5), 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = `rgba(255, 100, 0, ${alpha * 0.2})`;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, effect.radius * (0.5 + progress * 0.5), 0, Math.PI * 2);
                ctx.fill();
            }
        });
    },

    /**
     * Get enemies in range of a point
     */
    getEnemiesInRange(x, y, range) {
        return Game.enemies.filter(enemy => {
            if (enemy.state === 'dead') return false;
            return this.distance(x, y, enemy.x, enemy.y) < range;
        });
    },

    /**
     * Get nearest enemy to a point
     */
    getNearestEnemy(x, y) {
        let nearest = null;
        let nearestDist = Infinity;

        Game.enemies.forEach(enemy => {
            if (enemy.state === 'dead') return;
            const dist = this.distance(x, y, enemy.x, enemy.y);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = enemy;
            }
        });

        return nearest;
    }
};
