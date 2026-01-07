/**
 * Loot Module
 * Item generation, drop tables, and loot management
 */

// Item rarity colors (Diablo 2 style)
const RARITY = {
    NORMAL: { name: 'Normal', color: '#ffffff', statBonus: 0 },
    MAGIC: { name: 'Magic', color: '#4169e1', statBonus: 1 },
    RARE: { name: 'Rare', color: '#ffd700', statBonus: 2 }
};

// Base item templates
const ITEM_TEMPLATES = {
    // Weapons
    weapons: [
        { name: 'Hand Axe', type: 'weapon', baseDamage: 5, icon: 'axe' },
        { name: 'War Axe', type: 'weapon', baseDamage: 10, icon: 'axe' },
        { name: 'Great Axe', type: 'weapon', baseDamage: 15, icon: 'axe' },
        { name: 'Broad Sword', type: 'weapon', baseDamage: 8, icon: 'sword' },
        { name: 'Long Sword', type: 'weapon', baseDamage: 12, icon: 'sword' },
        { name: 'War Hammer', type: 'weapon', baseDamage: 14, icon: 'hammer' }
    ],
    // Armor
    armor: [
        { name: 'Leather Armor', type: 'armor', baseDefense: 3, icon: 'light' },
        { name: 'Hard Leather', type: 'armor', baseDefense: 5, icon: 'light' },
        { name: 'Chain Mail', type: 'armor', baseDefense: 8, icon: 'medium' },
        { name: 'Scale Mail', type: 'armor', baseDefense: 10, icon: 'medium' },
        { name: 'Plate Mail', type: 'armor', baseDefense: 15, icon: 'heavy' }
    ],
    // Potions
    potions: [
        { name: 'Minor Health Potion', type: 'potion', healAmount: 30, icon: 'red' },
        { name: 'Health Potion', type: 'potion', healAmount: 60, icon: 'red' },
        { name: 'Greater Health Potion', type: 'potion', healAmount: 100, icon: 'red' }
    ]
};

// Prefix modifiers for magic/rare items
const PREFIXES = [
    { name: 'Sharp', stat: 'damage', bonus: 3 },
    { name: 'Vicious', stat: 'damage', bonus: 5 },
    { name: 'Deadly', stat: 'damage', bonus: 8 },
    { name: 'Sturdy', stat: 'defense', bonus: 3 },
    { name: 'Strong', stat: 'defense', bonus: 5 },
    { name: 'Fortified', stat: 'defense', bonus: 8 },
    { name: 'Soldier\'s', stat: 'strength', bonus: 2 },
    { name: 'Warrior\'s', stat: 'strength', bonus: 4 },
    { name: 'Vigorous', stat: 'vitality', bonus: 2 },
    { name: 'Stalwart', stat: 'vitality', bonus: 4 }
];

// Suffix modifiers
const SUFFIXES = [
    { name: 'of Power', stat: 'damage', bonus: 2 },
    { name: 'of Might', stat: 'damage', bonus: 4 },
    { name: 'of Protection', stat: 'defense', bonus: 2 },
    { name: 'of Warding', stat: 'defense', bonus: 4 },
    { name: 'of the Bear', stat: 'strength', bonus: 3 },
    { name: 'of the Lion', stat: 'vitality', bonus: 3 },
    { name: 'of Life', stat: 'maxHealth', bonus: 15 },
    { name: 'of Energy', stat: 'maxMana', bonus: 10 }
];

// Ground loot item class
class LootItem {
    constructor(itemData, x, y) {
        this.data = itemData;
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 24;
        this.bobOffset = Math.random() * Math.PI * 2;
        this.pickupRange = 40;
    }

    update(deltaTime) {
        this.bobOffset += deltaTime * 3;
    }

    draw(ctx) {
        const bobY = Math.sin(this.bobOffset) * 3;
        
        ctx.save();
        ctx.translate(this.x, this.y + bobY);

        // Glow based on rarity
        const glowSize = 20;
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, glowSize);
        gradient.addColorStop(0, this.data.rarity.color + '44');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(-glowSize, -glowSize, glowSize * 2, glowSize * 2);

        // Item icon
        this.drawIcon(ctx);

        ctx.restore();
    }

    drawIcon(ctx) {
        const item = this.data;
        
        if (item.type === 'weapon') {
            // Draw weapon
            ctx.fillStyle = '#708090';
            if (item.icon === 'axe') {
                ctx.fillRect(-3, -12, 6, 20);
                ctx.fillRect(-8, -12, 16, 8);
            } else if (item.icon === 'sword') {
                ctx.fillRect(-2, -14, 4, 24);
                ctx.fillRect(-6, 6, 12, 4);
            } else {
                ctx.fillRect(-3, -10, 6, 18);
                ctx.beginPath();
                ctx.arc(0, -10, 8, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (item.type === 'armor') {
            // Draw armor
            ctx.fillStyle = item.icon === 'heavy' ? '#708090' : 
                           item.icon === 'medium' ? '#8b7355' : '#a0826d';
            ctx.fillRect(-10, -8, 20, 16);
            ctx.fillRect(-6, -12, 12, 6);
        } else if (item.type === 'potion') {
            // Draw potion
            ctx.fillStyle = '#cc2222';
            ctx.beginPath();
            ctx.moveTo(-6, -8);
            ctx.lineTo(6, -8);
            ctx.lineTo(8, 8);
            ctx.lineTo(-8, 8);
            ctx.closePath();
            ctx.fill();
            // Bottle neck
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(-3, -12, 6, 5);
        }

        // Rarity border
        ctx.strokeStyle = this.data.rarity.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(-12, -14, 24, 28);
    }

    canPickup(playerX, playerY) {
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.pickupRange;
    }
}

// Loot generation system
const Loot = {
    /**
     * Generate a random item
     */
    generateItem(minLevel = 1) {
        // Determine item category
        const roll = Math.random();
        let category;
        if (roll < 0.4) category = 'weapons';
        else if (roll < 0.7) category = 'armor';
        else category = 'potions';

        // Pick random base item
        const templates = ITEM_TEMPLATES[category];
        const baseItem = templates[Math.floor(Math.random() * templates.length)];

        // Determine rarity
        const rarityRoll = Math.random();
        let rarity;
        if (rarityRoll < 0.6) rarity = RARITY.NORMAL;
        else if (rarityRoll < 0.9) rarity = RARITY.MAGIC;
        else rarity = RARITY.RARE;

        // Create item
        const item = {
            ...baseItem,
            rarity: rarity,
            stats: {},
            fullName: baseItem.name
        };

        // Add modifiers for magic/rare items
        if (rarity !== RARITY.NORMAL && category !== 'potions') {
            this.addModifiers(item, rarity);
        }

        // Scale stats based on level
        if (item.type === 'weapon') {
            item.damage = item.baseDamage + Math.floor(minLevel * 1.5);
            item.stats.damage = item.damage;
        } else if (item.type === 'armor') {
            item.defense = item.baseDefense + Math.floor(minLevel * 0.8);
            item.stats.defense = item.defense;
        }

        return item;
    },

    /**
     * Add prefix/suffix modifiers to item
     */
    addModifiers(item, rarity) {
        const numMods = rarity === RARITY.RARE ? 2 : 1;
        const usedStats = new Set();

        // Add prefix
        if (numMods >= 1) {
            const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
            item.fullName = `${prefix.name} ${item.name}`;
            item.stats[prefix.stat] = (item.stats[prefix.stat] || 0) + prefix.bonus;
            usedStats.add(prefix.stat);
        }

        // Add suffix for rare items
        if (numMods >= 2) {
            let suffix;
            do {
                suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
            } while (usedStats.has(suffix.stat));
            
            item.fullName = `${item.fullName} ${suffix.name}`;
            item.stats[suffix.stat] = (item.stats[suffix.stat] || 0) + suffix.bonus;
        }
    },

    /**
     * Drop loot from enemy
     */
    dropFromEnemy(enemy) {
        const drops = [];
        
        // Chance to drop item based on enemy type
        const dropChance = enemy.type === 'DemonHound' ? 0.4 : 
                          enemy.type === 'Skeleton' ? 0.35 : 0.3;

        if (Math.random() < dropChance) {
            const item = this.generateItem(Game.currentWave);
            drops.push(new LootItem(item, enemy.x, enemy.y));
        }

        // Always chance for potion
        if (Math.random() < 0.2) {
            const potion = {
                name: 'Health Potion',
                type: 'potion',
                healAmount: 40,
                icon: 'red',
                rarity: RARITY.NORMAL,
                fullName: 'Health Potion'
            };
            drops.push(new LootItem(potion, enemy.x + (Math.random() - 0.5) * 20, enemy.y));
        }

        return drops;
    },

    /**
     * Get item tooltip text
     */
    getTooltip(item) {
        let text = item.fullName + '\n';
        text += `[${item.rarity.name}]\n`;
        
        if (item.type === 'weapon') {
            text += `Damage: ${item.damage}\n`;
        } else if (item.type === 'armor') {
            text += `Defense: ${item.defense}\n`;
        } else if (item.type === 'potion') {
            text += `Heals: ${item.healAmount} HP\n`;
        }

        // Bonus stats
        for (const [stat, value] of Object.entries(item.stats)) {
            if (stat !== 'damage' && stat !== 'defense') {
                text += `+${value} ${stat}\n`;
            }
        }

        return text;
    }
};
