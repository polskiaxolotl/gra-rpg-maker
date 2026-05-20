// monsters.js
import { StorageService } from './storage.js';

const MONSTERS_STORAGE_KEY = 'dnd_monsters';

export const MonstersService = {
    getAll() {
        const data = localStorage.getItem(MONSTERS_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },

    getById(id) {
        return this.getAll().find(monster => monster.id === id) || null;
    },

    save(monster) {
        let monsters = this.getAll();
        
        if (!monster.id) {
            monster.id = crypto.randomUUID();
            monster.createdAt = new Date().toISOString();
            monster.updatedAt = monster.createdAt;
            monsters.push(monster);
        } else {
            monster.updatedAt = new Date().toISOString();
            const index = monsters.findIndex(m => m.id === monster.id);
            if (index !== -1) {
                monsters[index] = monster;
            } else {
                monsters.push(monster);
            }
        }
        
        localStorage.setItem(MONSTERS_STORAGE_KEY, JSON.stringify(monsters));
        return monster;
    },

    delete(id) {
        let monsters = this.getAll().filter(m => m.id !== id);
        localStorage.setItem(MONSTERS_STORAGE_KEY, JSON.stringify(monsters));
    },

    filter(options = {}) {
        let monsters = this.getAll();
        
        if (options.rarity) {
            monsters = monsters.filter(m => m.rarity === options.rarity);
        }
        
        if (options.type) {
            monsters = monsters.filter(m => m.type === options.type);
        }
        
        if (options.minWorth) {
            monsters = monsters.filter(m => parseInt(m.worth) >= parseInt(options.minWorth));
        }
        
        if (options.maxWorth) {
            monsters = monsters.filter(m => parseInt(m.worth) <= parseInt(options.maxWorth));
        }
        
        if (options.search) {
            const search = options.search.toLowerCase();
            monsters = monsters.filter(m => m.name.toLowerCase().includes(search));
        }
        
        return monsters;
    },

    sort(monsters, sortBy = 'nameAsc') {
        let sorted = [...monsters];
        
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
        const data = { version: "1.0", monsters: this.getAll() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'monsters.json';
        a.click();
        URL.revokeObjectURL(url);
    },

    async importJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.monsters && Array.isArray(data.monsters)) {
                        localStorage.setItem(MONSTERS_STORAGE_KEY, JSON.stringify(data.monsters));
                        resolve();
                    } else {
                        reject(new Error("Invalid JSON format. Missing 'monsters' array."));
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
