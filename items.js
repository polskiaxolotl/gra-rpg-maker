// items.js
import { StorageService } from './storage.js';

const ITEMS_STORAGE_KEY = 'dnd_items';

// Default items for new maps
const DEFAULT_ITEMS = [
    { name: 'Longsword', type: 'Weapon', attackDistance: 5, attackRange: 5, damageFormula: '1d8', piercing: 0, weight: 3, imageUrl: '', rarity: 'common', worth: 15, level: '1', description: 'A standard longsword', fullDescription: 'A well-crafted longsword, suitable for any adventurer.' },
    { name: 'Shortsword', type: 'Weapon', attackDistance: 5, attackRange: 5, damageFormula: '1d6', piercing: 0, weight: 2, imageUrl: '', rarity: 'common', worth: 10, level: '1', description: 'A short but reliable blade', fullDescription: 'A nimble shortsword for quick strikes.' },
    { name: 'Battleaxe', type: 'Weapon', attackDistance: 5, attackRange: 5, damageFormula: '1d12', piercing: 0, weight: 4, imageUrl: '', rarity: 'uncommon', worth: 20, level: '2', description: 'A two-handed battleaxe', fullDescription: 'A mighty two-handed battleaxe for devastating blows.' },
    { name: 'Bow', type: 'Weapon', attackDistance: 5, attackRange: 150, damageFormula: '1d8', piercing: 1, weight: 2, imageUrl: '', rarity: 'common', worth: 25, level: '1', description: 'Ranged weapon - arrows required', fullDescription: 'A standard bow for ranged combat. Requires arrows.' },
    { name: 'Crossbow', type: 'Weapon', attackDistance: 5, attackRange: 100, damageFormula: '1d10', piercing: 2, weight: 3, imageUrl: '', rarity: 'uncommon', worth: 35, level: '2', description: 'High damage ranged weapon', fullDescription: 'A crossbow dealing high piercing damage.' },
    { name: 'Dagger', type: 'Weapon', attackDistance: 5, attackRange: 20, damageFormula: '1d4', piercing: 1, weight: 1, imageUrl: '', rarity: 'common', worth: 2, level: '1', description: 'A small, quick weapon', fullDescription: 'A small dagger for quick strikes or throwing.' },
    { name: 'Leather Armor', type: 'Armor', attackDistance: 0, attackRange: 0, damageFormula: '', armorBonus: 1, piercing: 0, weight: 10, imageUrl: '', rarity: 'common', worth: 5, level: '1', description: '+1 AC', fullDescription: 'Light leather armor providing basic protection.' },
    { name: 'Chain Mail', type: 'Armor', attackDistance: 0, attackRange: 0, damageFormula: '', armorBonus: 2, piercing: 0, weight: 30, imageUrl: '', rarity: 'uncommon', worth: 75, level: '2', description: '+2 AC', fullDescription: 'Medium armor made of interlocking metal rings.' },
    { name: 'Plate Armor', type: 'Armor', attackDistance: 0, attackRange: 0, damageFormula: '', armorBonus: 3, piercing: 0, weight: 50, imageUrl: '', rarity: 'rare', worth: 150, level: '3', description: '+3 AC', fullDescription: 'Heavy plate armor providing excellent protection.' },
    { name: 'Shield', type: 'Armor', attackDistance: 0, attackRange: 0, damageFormula: '', armorBonus: 1, piercing: 0, weight: 6, imageUrl: '', rarity: 'common', worth: 10, level: '1', description: '+1 AC', fullDescription: 'A sturdy shield for defense.' },
    { name: 'Potion of Healing', type: 'Potions', attackDistance: 0, attackRange: 0, damageFormula: '2d4+2', piercing: 0, weight: 0.5, imageUrl: '', rarity: 'common', worth: 50, level: '1', description: 'Restores 2d4+2 HP', fullDescription: 'A standard healing potion restoring 2d4+2 hit points.' },
    { name: 'Potion of Greater Healing', type: 'Potions', attackDistance: 0, attackRange: 0, damageFormula: '4d4+4', piercing: 0, weight: 0.5, imageUrl: '', rarity: 'uncommon', worth: 100, level: '2', description: 'Restores 4d4+4 HP', fullDescription: 'A greater healing potion restoring 4d4+4 hit points.' },
    { name: 'Magical Amulet', type: 'Rings', attackDistance: 0, attackRange: 0, damageFormula: '', armorBonus: 1, piercing: 0, weight: 0.1, imageUrl: '', rarity: 'rare', worth: 200, level: '3', description: '+1 to AC', fullDescription: 'A magical amulet providing protection and luck.' },
    { name: 'Thieves\' Tools', type: 'Tools', attackDistance: 0, attackRange: 0, damageFormula: '', piercing: 0, weight: 1, imageUrl: '', rarity: 'common', worth: 25, level: '1', description: 'For picking locks and disarming traps', fullDescription: 'A complete set of thieves\' tools for lockpicking.' },
    { name: 'Healing Kit', type: 'Tools', attackDistance: 0, attackRange: 0, damageFormula: '1d8', piercing: 0, weight: 3, imageUrl: '', rarity: 'common', worth: 5, level: '1', description: 'Restores 1d8 HP', fullDescription: 'A healing kit for treating wounds in the field.' },
    { name: 'Rope (50ft)', type: 'Tools', attackDistance: 0, attackRange: 0, damageFormula: '', piercing: 0, weight: 5, imageUrl: '', rarity: 'common', worth: 1, level: '1', description: 'Standard adventuring rope', fullDescription: 'Fifty feet of sturdy rope.' },
    { name: 'Torch', type: 'Other', attackDistance: 0, attackRange: 0, damageFormula: '1d4', piercing: 0, weight: 0.5, imageUrl: '', rarity: 'common', worth: 0.1, level: '1', description: 'Provides light, can be used as weapon', fullDescription: 'A burning torch providing light and warmth.' },
    { name: 'Magic Wand', type: 'Weapon', attackDistance: 30, attackRange: 60, damageFormula: '2d6', piercing: 0, weight: 1, imageUrl: '', rarity: 'rare', worth: 500, level: '3', description: 'Ranged spell attack', fullDescription: 'A magical wand for casting ranged spells.' },
    { name: 'Holy Symbol', type: 'Other', attackDistance: 0, attackRange: 0, damageFormula: '', piercing: 0, weight: 1, imageUrl: '', rarity: 'uncommon', worth: 25, level: '2', description: 'For divine spellcasting', fullDescription: 'A holy symbol used to channel divine magic.' },
    { name: 'Spellbook', type: 'Other', attackDistance: 0, attackRange: 0, damageFormula: '', piercing: 0, weight: 3, imageUrl: '', rarity: 'uncommon', worth: 50, level: '2', description: 'Contains arcane spells', fullDescription: 'A spellbook containing various arcane spells.' }
];

export const ItemsService = {
    getAll() {
        const data = localStorage.getItem(ITEMS_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },

    getById(id) {
        return this.getAll().find(item => item.id === id) || null;
    },

    save(item) {
        let items = this.getAll();
        
        if (!item.id) {
            item.id = crypto.randomUUID();
            item.createdAt = new Date().toISOString();
            item.updatedAt = item.createdAt;
            items.push(item);
        } else {
            item.updatedAt = new Date().toISOString();
            const index = items.findIndex(i => i.id === item.id);
            if (index !== -1) {
                items[index] = item;
            } else {
                items.push(item);
            }
        }
        
        localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
        return item;
    },

    delete(id) {
        let items = this.getAll().filter(i => i.id !== id);
        localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
    },

    // Initialize default items if storage is empty
    initializeDefaults() {
        if (this.getAll().length === 0) {
            DEFAULT_ITEMS.forEach(item => this.save(item));
        }
    },

    filter(options = {}) {
        let items = this.getAll();
        
        if (options.rarity) {
            items = items.filter(i => i.rarity === options.rarity);
        }
        
        if (options.type) {
            items = items.filter(i => i.type === options.type);
        }
        
        if (options.minWorth) {
            items = items.filter(i => parseInt(i.worth) >= parseInt(options.minWorth));
        }
        
        if (options.maxWorth) {
            items = items.filter(i => parseInt(i.worth) <= parseInt(options.maxWorth));
        }
        
        if (options.search) {
            const search = options.search.toLowerCase();
            items = items.filter(i => i.name.toLowerCase().includes(search));
        }
        
        return items;
    },

    sort(items, sortBy = 'nameAsc') {
        let sorted = [...items];
        
        switch(sortBy) {
            case 'nameAsc':
                sorted.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'nameDesc':
                sorted.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case 'levelUp':
                sorted.sort((a, b) => (parseInt(b.level) || 0) - (parseInt(a.level) || 0));
                break;
            case 'levelDown':
                sorted.sort((a, b) => (parseInt(a.level) || 0) - (parseInt(b.level) || 0));
                break;
            case 'worthUp':
                sorted.sort((a, b) => (parseInt(b.worth) || 0) - (parseInt(a.worth) || 0));
                break;
            case 'worthDown':
                sorted.sort((a, b) => (parseInt(a.worth) || 0) - (parseInt(b.worth) || 0));
                break;
        }
        
        return sorted;
    },

    exportJSON() {
        const data = { version: "1.0", items: this.getAll() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'items.json';
        a.click();
        URL.revokeObjectURL(url);
    },

    async importJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.items && Array.isArray(data.items)) {
                        localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(data.items));
                        resolve();
                    } else {
                        reject(new Error("Invalid JSON format. Missing 'items' array."));
                    }
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error("File read error"));
            reader.readAsText(file);
        });
    }
};
