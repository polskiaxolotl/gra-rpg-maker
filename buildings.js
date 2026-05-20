// buildings.js - Building management system for mapmaker

const BUILDINGS_STORAGE_KEY = 'dnd_buildings';

export const BuildingsService = {
    // Building types
    BUILDING_TYPES: [
        'tavern', 'shop', 'house', 'tower', 'castle', 'temple', 'inn', 
        'warehouse', 'forge', 'library', 'market', 'guard_post'
    ],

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
            if (index !== -1) {
                buildings[index] = building;
            } else {
                buildings.push(building);
            }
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
            shapes: [
                { x: 0, y: 0, width: 100, height: 100 } // Default rectangular shape
            ],
            floorPlan: [] // Grid of tiles inside building
        };
    }
};
