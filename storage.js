// storage.js
const STORAGE_KEY = 'dnd_characters';

export const StorageService = {
    getAll() {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },
    
    getById(id) {
        return this.getAll().find(c => c.id === id) || null;
    },
    
    save(character) {
        let characters = this.getAll();
        
        if (!character.id) {
            character.id = crypto.randomUUID();
            character.createdAt = new Date().toISOString();
            character.updatedAt = character.createdAt;
            characters.push(character);
        } else {
            character.updatedAt = new Date().toISOString();
            const index = characters.findIndex(c => c.id === character.id);
            if (index !== -1) {
                characters[index] = character;
            } else {
                characters.push(character);
            }
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
        return character;
    },
    
    delete(id) {
        let characters = this.getAll().filter(c => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
    },
    
    exportJSON() {
        const data = { version: "1.0", characters: this.getAll() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'characters.json';
        a.click();
        URL.revokeObjectURL(url);
    },
    
    async importJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.characters && Array.isArray(data.characters)) {
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.characters));
                        resolve();
                    } else {
                        reject(new Error("Invalid JSON format. Missing 'characters' array."));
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