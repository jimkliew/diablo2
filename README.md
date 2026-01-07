# Diablo II - Simplified

A simplified web-based tribute to Diablo II, featuring the iconic Barbarian class in a single-act dungeon crawler.

## Game Overview

- **Class**: Barbarian only
- **Acts**: 1 Act
- **Difficulty**: Easy (single difficulty)
- **Platform**: Web (HTML5 Canvas + JavaScript)

## Controls

| Key | Action |
|-----|--------|
| **WASD** | Move |
| **SPACE** | Basic Attack |
| **1** | Bash (200% damage, 8 mana) |
| **2** | Leap (Jump + AOE, 15 mana) |
| **3** | Whirlwind (AOE spin, 20 mana) |
| **Q** | Use Health Potion |
| **E** | Interact / Pick up |

## Current Features

### Barbarian Stats
- **Strength** → Increases damage
- **Vitality** → Increases max HP & defense
- **Energy** → Increases max mana
- Auto-calculates derived stats on level up

### Skills
| Skill | Mana | Cooldown | Effect |
|-------|------|----------|--------|
| Bash | 8 | 1.5s | 200% damage single hit |
| Leap | 15 | 3s | Jump forward + AOE on landing |
| Whirlwind | 20 | 4s | 150% AOE damage around player |

### Visual Features
- Diablo II style health/mana orbs
- Dark dungeon atmosphere with torch lighting
- Detailed Barbarian sprite with battle axe
- Attack slash effects with sparks
- Floating damage numbers
- Gothic UI theme

---

## Build Order

### Phase 1 – Core ✅
- `index.html` - Main HTML with canvas and HUD
- `css/style.css` - Diablo II gothic styling
- `js/game.js` - Game loop, rendering, state management
- `js/input.js` - Keyboard input handler

### Phase 2 – Player ✅
- `js/player.js` - Barbarian class, stats, skills, movement

### Phase 3 – World (Pending)
- `js/map.js` - Tilemap, collision, area transitions

### Phase 4 – Combat ✅
- `js/enemy.js` - Enemy types (Zombie, Skeleton, Demon Hound), AI behavior, spawning
- `js/combat.js` - Damage calculations, hit detection, AOE effects

### Phase 5 – Progression ✅
- `js/loot.js` - Item generation, rarity system, drop tables
- `js/inventory.js` - Equipment system, auto-equip, stat bonuses

### Phase 6 – Polish ✅
- Boss fight: The Butcher (appears Wave 5)
- Victory screen on boss defeat
- Game over screen with stats
- Restart functionality (R key)
- Boss warning animation

---

## File Structure

```
diablo2/
├── index.html          # Main HTML file
├── README.md           # This file
├── css/
│   └── style.css       # Game styling, UI layout
├── js/
│   ├── game.js         # Main game loop, initialization
│   ├── input.js        # Keyboard/mouse handling
│   ├── player.js       # Barbarian class, stats, skills
│   ├── enemy.js        # (TODO) Enemy types, AI
│   ├── combat.js       # (TODO) Damage calculations
│   ├── loot.js         # (TODO) Item generation
│   ├── inventory.js    # (TODO) Equipment system
│   ├── map.js          # (TODO) Level generation
│   └── ui.js           # (TODO) UI components
└── assets/
    ├── images/         # (TODO) Sprites
    └── audio/          # (TODO) Sound effects
```

---

## Running the Game

1. Start a local server:
   ```bash
   cd /Users/jim/Desktop/Projects/diablo2
   python3 -m http.server 8080
   ```

2. Open in browser: `http://localhost:8080`

---

## Game Design Notes

### Act 1 Structure (Planned)
1. **Camp/Town** – Safe zone, buy potions
2. **Wilderness** – Open area with basic monsters
3. **Dungeon/Cave** – Tougher enemies, better loot
4. **Boss Arena** – Final fight

### Enemy Types (Planned)
- **Zombies** – Slow, low damage, low HP
- **Skeletons** – Medium speed, weapons
- **Demon Hounds** – Fast, low HP
- **Boss** – High HP, multiple attacks

### Win/Lose Conditions
- **Win**: Defeat the Act boss
- **Lose**: HP reaches 0 (respawn in town or game over)

---

## Credits

Inspired by Mike M. andBlizzard Entertainment's Diablo II 