// terrain.js - Terrain management system for mapmaker

const TERRAIN_STORAGE_KEY = 'dnd_terrain';

export const TerrainService = {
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
            if (index !== -1) terrains[index] = terrain;
            else terrains.push(terrain);
        }
        localStorage.setItem(TERRAIN_STORAGE_KEY, JSON.stringify(terrains));
        return terrain;
    },

    delete(id) {
        let terrains = this.getAll().filter(t => t.id !== id);
        localStorage.setItem(TERRAIN_STORAGE_KEY, JSON.stringify(terrains));
    },

    // Generate terrain in blobs using Voronoi zones + smoothing passes
    generateRandomTerrain(width, height, options = {}) {
        const terrain = [];
        for (let y = 0; y < height; y++) terrain[y] = new Array(width).fill('grass');

        const defaultWeights = [
            { type: 'grass',         weight: 30 },
            { type: 'earth',         weight: 15 },
            { type: 'sand',          weight: 8  },
            { type: 'hill',          weight: 15 },
            { type: 'mountain',      weight: 10 },
            { type: 'swamp',         weight: 7  },
            { type: 'water_shallow', weight: 8  },
            { type: 'water_medium',  weight: 5  },
            { type: 'water_deep',    weight: 2  },
        ];
        const weights = options.weights || defaultWeights;
        const totalWeight = weights.reduce((s, w) => s + w.weight, 0);

        const numZones = Math.max(20, Math.floor(Math.sqrt(width * height) * 1.5));
        const zones = [];
        for (let i = 0; i < numZones; i++) {
            let r = Math.random() * totalWeight;
            let type = weights[weights.length - 1].type;
            for (const w of weights) {
                r -= w.weight;
                if (r <= 0) { type = w.type; break; }
            }
            zones.push({ x: Math.random() * width, y: Math.random() * height, type });
        }

        // Voronoi: each tile gets the nearest zone's type
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let minDist = Infinity, best = 'grass';
                for (const z of zones) {
                    const d = (x - z.x) ** 2 + (y - z.y) ** 2;
                    if (d < minDist) { minDist = d; best = z.type; }
                }
                terrain[y][x] = best;
            }
        }

        // Two smoothing passes (majority rule) to merge isolated specks into blobs
        for (let pass = 0; pass < 2; pass++) {
            const next = terrain.map(row => [...row]);
            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    const nb = [
                        terrain[y-1][x-1], terrain[y-1][x], terrain[y-1][x+1],
                        terrain[y][x-1],   terrain[y][x],   terrain[y][x+1],
                        terrain[y+1][x-1], terrain[y+1][x], terrain[y+1][x+1]
                    ];
                    const counts = {};
                    nb.forEach(t => counts[t] = (counts[t] || 0) + 1);
                    next[y][x] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
                }
            }
            for (let y = 0; y < height; y++) terrain[y] = next[y];
        }

        return terrain;
    },

    // Carve rivers flowing from mountain tiles downhill toward water
    generateRivers(terrain, width, height) {
        const ELEVATION = {
            mountain: 8, hill: 6, grass: 4, earth: 4, sand: 3,
            swamp: 2, road_plain: 4, road_paved: 4, bridge: 1,
            water_shallow: 1, water_medium: 0, water_deep: -1
        };
        const isWater = t => t === 'water_shallow' || t === 'water_medium' || t === 'water_deep';
        const dirs = [{dx:0,dy:1},{dx:0,dy:-1},{dx:1,dy:0},{dx:-1,dy:0}];

        const mountains = [];
        for (let y = 0; y < height; y++)
            for (let x = 0; x < width; x++)
                if (terrain[y][x] === 'mountain') mountains.push({x, y});

        if (mountains.length === 0) return;

        const maxRivers = Math.min(8, Math.max(1, Math.floor(mountains.length * 0.05)));
        const sources = [...mountains].sort(() => Math.random() - 0.5).slice(0, maxRivers);

        sources.forEach(src => {
            let x = src.x, y = src.y;
            const visited = new Set();

            for (let step = 0; step < (width + height) * 2; step++) {
                const key = `${x},${y}`;
                if (visited.has(key)) break;
                visited.add(key);
                if (isWater(terrain[y][x])) break;
                if (step > 0) terrain[y][x] = 'water_shallow';

                const neighbors = dirs
                    .map(d => ({x: x + d.dx, y: y + d.dy}))
                    .filter(n => n.x >= 0 && n.y >= 0 && n.x < width && n.y < height);

                // Flow directly into adjacent water if possible
                const waterN = neighbors.find(n => isWater(terrain[n.y][n.x]));
                if (waterN) { terrain[y][x] = 'water_shallow'; break; }

                // Otherwise flow toward lower elevation with slight randomness for natural curves
                neighbors.sort((a, b) => {
                    const ea = (ELEVATION[terrain[a.y][a.x]] ?? 4) + Math.random() * 1.5;
                    const eb = (ELEVATION[terrain[b.y][b.x]] ?? 4) + Math.random() * 1.5;
                    return ea - eb;
                });
                x = neighbors[0].x;
                y = neighbors[0].y;
            }
        });
    },

    isPassable(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.passable : false;
    },

    getMovementCost(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.movementMultiplier : 1;
    },

    getTerrainColor(terrainType) {
        const type = this.TERRAIN_TYPES[terrainType];
        return type ? type.color : '#cccccc';
    }
};
