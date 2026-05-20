// terrain.js - Terrain management system for mapmaker

const TERRAIN_STORAGE_KEY = 'dnd_terrain';

export const TerrainService = {
    // Terrain types with their properties
    TERRAIN_TYPES: {
        grass: { 
            name: 'Grass', 
            movementMultiplier: 1, 
            passable: true, 
            color: '#4a7c3e',
            description: 'Normal grassland terrain'
        },
        earth: { 
            name: 'Earth', 
            movementMultiplier: 1, 
            passable: true, 
            color: '#8b6f47',
            description: 'Dirt or bare earth'
        },
        sand: { 
            name: 'Sand', 
            movementMultiplier: 1.5, 
            passable: true, 
            color: '#dfd584',
            description: 'Desert sand - slowing movement'
        },
        swamp: { 
            name: 'Swamp', 
            movementMultiplier: 2, 
            passable: true, 
            color: '#6b8e23',
            description: 'Marshy swamp terrain - very slow movement'
        },
        mountain: { 
            name: 'Mountain', 
            movementMultiplier: 2.5, 
            passable: true, 
            color: '#8b7765',
            description: 'Mountain terrain - difficult to traverse'
        },
        hill: { 
            name: 'Hill', 
            movementMultiplier: 1.5, 
            passable: true, 
            color: '#a0826d',
            description: 'Rolling hills'
        },
        water_shallow: { 
            name: 'Shallow Water', 
            movementMultiplier: 2, 
            passable: true, 
            color: '#7ba3d1',
            description: 'Shallow water - can be crossed'
        },
        water_medium: { 
            name: 'Medium Water', 
            movementMultiplier: 3, 
            passable: false, 
            color: '#4682b4',
            description: 'Medium depth water - cannot pass'
        },
        water_deep: { 
            name: 'Deep Water', 
            movementMultiplier: 999, 
            passable: false, 
            color: '#1e3a8a',
            description: 'Deep ocean/water - cannot pass'
        },
        road_plain: { 
            name: 'Plain Road', 
            movementMultiplier: 0.8, 
            passable: true, 
            color: '#a39371',
            description: 'Dirt or plain road - faster travel'
        },
        road_paved: { 
            name: 'Paved Road', 
            movementMultiplier: 0.5, 
            passable: true, 
            color: '#5a5a5a',
            description: 'Stone paved road - much faster travel'
        },
        bridge: { 
            name: 'Bridge', 
            movementMultiplier: 0.7, 
            passable: true, 
            color: '#8b4513',
            description: 'Bridge structure'
        }
    },

    getAll() {
        const data = localStorage.getItem(TERRAIN_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },

    getTerrainType(typeKey) {
        return this.TERRAIN_TYPES[typeKey] || null;
    },

    getAllTerrainTypes() {
        return Object.keys(this.TERRAIN_TYPES);
    },

    save(terrain) {
        let terrains = this.getAll();
        
        if (!terrain.id) {
            terrain.id = crypto.randomUUID();
            terrain.createdAt = new Date().toISOString();
            terrains.push(terrain);
        } else {
            const index = terrains.findIndex(t => t.id === terrain.id);
            if (index !== -1) {
                terrains[index] = terrain;
            } else {
                terrains.push(terrain);
            }
        }
        
        localStorage.setItem(TERRAIN_STORAGE_KEY, JSON.stringify(terrains));
        return terrain;
    },

    delete(id) {
        let terrains = this.getAll().filter(t => t.id !== id);
        localStorage.setItem(TERRAIN_STORAGE_KEY, JSON.stringify(terrains));
    },

    // Generate random terrain for map
    generateRandomTerrain(width, height, options = {}) {
        const terrain = [];
        const defaultTerrainTypes = ['grass', 'earth', 'sand', 'hill'];
        const typesToUse = options.terrainTypes || defaultTerrainTypes;
        
        for (let y = 0; y < height; y++) {
            terrain[y] = [];
            for (let x = 0; x < width; x++) {
                const randomType = typesToUse[Math.floor(Math.random() * typesToUse.length)];
                terrain[y][x] = randomType;
            }
        }
        
        return terrain;
    },

    // Check if terrain is passable
    isPassable(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.passable : false;
    },

    // Get movement cost for terrain
    getMovementCost(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.movementMultiplier : 1;
    },

    // Get color for terrain display
    getTerrainColor(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.color : '#cccccc';
    }
};
