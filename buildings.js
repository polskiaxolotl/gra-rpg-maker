// buildings.js - Building management system for mapmaker

const BUILDINGS_STORAGE_KEY = 'dnd_buildings';

export const BuildingsService = {
    BUILDING_TYPES: [
        'tavern', 'shop', 'house', 'tower', 'castle', 'temple', 'inn',
        'warehouse', 'forge', 'library', 'market', 'guard_post'
    ],

    BUILDING_SIZES: {
        small:  { name: 'Mały',    widthTiles: 2, heightTiles: 2 },
        medium: { name: 'Średni',  widthTiles: 3, heightTiles: 3 },
        large:  { name: 'Duży',    widthTiles: 5, heightTiles: 4 },
        huge:   { name: 'Ogromny', widthTiles: 7, heightTiles: 6 },
    },

    BUILDING_SHAPES: {
        rect:    { name: 'Prostokąt' },
        l_shape: { name: 'L-kształt' },
        t_shape: { name: 'T-kształt' },
        u_shape: { name: 'U-kształt' },
    },

    BUILDING_COLORS: {
        house:      '#8b4513', tavern:    '#a0522d', shop:       '#cd853f',
        tower:      '#696969', castle:    '#708090', temple:     '#9370db',
        inn:        '#b8860b', warehouse: '#808080', forge:      '#c0392b',
        library:    '#5c8a5c', market:    '#daa520', guard_post: '#4682b4',
    },

    DECORATION_TYPES: {
        table:     { name: 'Stół',        color: '#8b6f47', symbol: '⊞' },
        chair:     { name: 'Krzesło',     color: '#a0826d', symbol: '⊓' },
        bed:       { name: 'Łóżko',       color: '#6b8e23', symbol: '▬' },
        chest:     { name: 'Skrzynia',    color: '#daa520', symbol: '◼' },
        barrel:    { name: 'Beczka',      color: '#8b4513', symbol: '◉' },
        shelf:     { name: 'Półka',       color: '#5c4033', symbol: '≡' },
        fireplace: { name: 'Kominek',     color: '#ff4500', symbol: '♨' },
        carpet:    { name: 'Dywan',       color: '#9b2226', symbol: '▪' },
        bookcase:  { name: 'Biblioteczka',color: '#3d2b1f', symbol: '≣' },
        fountain:  { name: 'Fontanna',    color: '#4682b4', symbol: '◈' },
        altar:     { name: 'Ołtarz',      color: '#9370db', symbol: '✦' },
        anvil:     { name: 'Kowadło',     color: '#555555', symbol: '⚒' },
    },

    // Returns 2D boolean mask of which tiles within bounding box belong to the shape
    generateTileMask(widthTiles, heightTiles, shape) {
        const w = widthTiles, h = heightTiles;
        const mask = Array.from({length: h}, () => new Array(w).fill(false));

        switch (shape) {
            case 'rect':
                for (let y = 0; y < h; y++)
                    for (let x = 0; x < w; x++)
                        mask[y][x] = true;
                break;

            case 'l_shape':
                // Left column + bottom row
                for (let y = 0; y < h; y++) mask[y][0] = true;
                for (let x = 0; x < w; x++) mask[h - 1][x] = true;
                break;

            case 't_shape': {
                // Top row + center column
                for (let x = 0; x < w; x++) mask[0][x] = true;
                const cx = Math.floor(w / 2);
                for (let y = 0; y < h; y++) mask[y][cx] = true;
                break;
            }

            case 'u_shape':
                // Left column + right column + bottom row
                for (let y = 0; y < h; y++) { mask[y][0] = true; mask[y][w - 1] = true; }
                for (let x = 0; x < w; x++) mask[h - 1][x] = true;
                break;

            default:
                for (let y = 0; y < h; y++)
                    for (let x = 0; x < w; x++)
                        mask[y][x] = true;
        }

        return mask;
    },

    getAll() {
        const data = localStorage.getItem(BUILDINGS_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },

    getById(id) {
        return this.getAll().find(b => b.id === id) || null;
    },

    save(building) {
        let buildings = this.getAll();
        if (!building.id) {
            building.id = crypto.randomUUID();
            building.createdAt = new Date().toISOString();
            building.updatedAt = building.createdAt;
            buildings.push(building);
        } else {
            building.updatedAt = new Date().toISOString();
            const index = buildings.findIndex(b => b.id === building.id);
            if (index !== -1) buildings[index] = building;
            else buildings.push(building);
        }
        localStorage.setItem(BUILDINGS_STORAGE_KEY, JSON.stringify(buildings));
        return building;
    },

    delete(id) {
        let buildings = this.getAll().filter(b => b.id !== id);
        localStorage.setItem(BUILDINGS_STORAGE_KEY, JSON.stringify(buildings));
    },

    getByMapId(mapId) {
        return this.getAll().filter(b => b.mapId === mapId);
    },

    createDefaultBuilding(mapId) {
        return {
            mapId: mapId,
            name: 'New Building',
            type: 'house',
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            description: '',
            entrance: { x: 0, y: 0 },
            items: [],
            shapes: [{ x: 0, y: 0, width: 100, height: 100 }],
            floorPlan: []
        };
    }
};
