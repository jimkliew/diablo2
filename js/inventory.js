/**
 * Inventory Module
 * Equipment system and item management
 */

const Inventory = {
    // Equipment slots
    equipped: {
        weapon: null,
        armor: null
    },

    // Max potions player can carry
    maxPotions: 10,

    /**
     * Initialize inventory
     */
    init() {
        // Start with basic equipment
        this.equipped.weapon = {
            name: 'Rusty Axe',
            fullName: 'Rusty Axe',
            type: 'weapon',
            damage: 5,
            rarity: RARITY.NORMAL,
            stats: { damage: 5 },
            icon: 'axe'
        };

        this.equipped.armor = {
            name: 'Worn Leather',
            fullName: 'Worn Leather',
            type: 'armor',
            defense: 2,
            rarity: RARITY.NORMAL,
            stats: { defense: 2 },
            icon: 'light'
        };

        this.applyEquipmentStats();
    },

    /**
     * Try to pick up a loot item
     */
    pickupItem(lootItem) {
        const item = lootItem.data;

        if (item.type === 'potion') {
            return this.pickupPotion(item);
        } else {
            return this.equipItem(item);
        }
    },

    /**
     * Pick up a potion
     */
    pickupPotion(item) {
        if (Player.potions >= this.maxPotions) {
            console.log('Potion inventory full!');
            return false;
        }

        Player.potions++;
        console.log(`Picked up ${item.name}! Potions: ${Player.potions}`);
        return true;
    },

    /**
     * Equip an item (auto-replace if slot occupied)
     */
    equipItem(item) {
        const slot = item.type; // 'weapon' or 'armor'
        const oldItem = this.equipped[slot];

        // Equip new item
        this.equipped[slot] = item;
        
        // Recalculate stats
        this.applyEquipmentStats();

        // Log the change
        if (oldItem) {
            console.log(`Replaced ${oldItem.fullName} with ${item.fullName}`);
        } else {
            console.log(`Equipped ${item.fullName}`);
        }

        // Show notification
        this.showEquipNotification(item);

        return true;
    },

    /**
     * Apply equipment stats to player
     */
    applyEquipmentStats() {
        // Reset equipment bonuses
        Player.equipmentDamage = 0;
        Player.equipmentDefense = 0;
        Player.equipmentStrength = 0;
        Player.equipmentVitality = 0;
        Player.equipmentMaxHealth = 0;
        Player.equipmentMaxMana = 0;

        // Apply weapon stats
        if (this.equipped.weapon) {
            const weapon = this.equipped.weapon;
            Player.equipmentDamage += weapon.damage || 0;
            this.applyBonusStats(weapon.stats);
        }

        // Apply armor stats
        if (this.equipped.armor) {
            const armor = this.equipped.armor;
            Player.equipmentDefense += armor.defense || 0;
            this.applyBonusStats(armor.stats);
        }

        // Update player derived stats
        Player.calculateDerivedStats();
    },

    /**
     * Apply bonus stats from item
     */
    applyBonusStats(stats) {
        if (!stats) return;

        if (stats.strength) Player.equipmentStrength += stats.strength;
        if (stats.vitality) Player.equipmentVitality += stats.vitality;
        if (stats.damage) Player.equipmentDamage += stats.damage;
        if (stats.defense) Player.equipmentDefense += stats.defense;
        if (stats.maxHealth) Player.equipmentMaxHealth += stats.maxHealth;
        if (stats.maxMana) Player.equipmentMaxMana += stats.maxMana;
    },

    /**
     * Show equip notification
     */
    showEquipNotification(item) {
        const container = document.getElementById('damage-numbers');
        const notif = document.createElement('div');
        notif.className = 'equip-notification';
        notif.innerHTML = `<span style="color: ${item.rarity.color}">${item.fullName}</span> equipped!`;
        notif.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.8);
            border: 2px solid ${item.rarity.color};
            padding: 10px 20px;
            color: #fff;
            font-size: 16px;
            border-radius: 4px;
            z-index: 100;
            animation: fadeOut 2s forwards;
        `;
        container.appendChild(notif);
        setTimeout(() => notif.remove(), 2000);
    },

    /**
     * Get current equipment info for display
     */
    getEquipmentInfo() {
        return {
            weapon: this.equipped.weapon,
            armor: this.equipped.armor,
            totalDamage: Player.equipmentDamage,
            totalDefense: Player.equipmentDefense
        };
    }
};
