// app.js
import { StorageService } from './storage.js';
import { ItemsService } from './items.js';
import { MonstersService } from './monsters.js';

document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('characterGrid');
    
    // Initialize default items if needed
    ItemsService.initializeDefaults();
    
    function renderCharacters() {
        const characters = StorageService.getAll();
        grid.innerHTML = '';
        
        if (characters.length === 0) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No characters found. Create one!</p>';
            return;
        }

        characters.forEach(char => {
            const card = document.createElement('div');
            card.className = 'character-card';
            card.innerHTML = `
                <h3>${char.characterName || 'Unnamed Hero'}</h3>
                <p><strong>Class & Level:</strong> ${char.classLevel || 'Unknown'}</p>
                <p><strong>Race:</strong> ${char.race || 'Unknown'}</p>
                <p><strong>Background:</strong> ${char.background || 'Unknown'}</p>
                <div class="card-actions">
                    <button onclick="window.location.href='character.html?id=${char.id}'">Edit</button>
                    <button class="btn-delete" data-id="${char.id}">Delete</button>
                </div>
            `;
            grid.appendChild(card);
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                if (confirm('Are you sure you want to delete this character?')) {
                    StorageService.delete(id);
                    renderCharacters();
                }
            });
        });
    }

    function updateOverview() {
        const itemsCount = ItemsService.getAll().length;
        const monstersCount = MonstersService.getAll().length;
        
        document.getElementById('itemsCount').textContent = itemsCount;
        document.getElementById('monstersCount').textContent = monstersCount;
    }

    document.getElementById('btnNewChar').addEventListener('click', () => {
        window.location.href = 'character.html?mode=new';
    });

    document.getElementById('btnItems').addEventListener('click', () => {
        window.location.href = 'items.html';
    });

    document.getElementById('btnMonsters').addEventListener('click', () => {
        window.location.href = 'monsters.html';
    });

    document.getElementById('btnMapmaker').addEventListener('click', () => {
        window.location.href = 'mapmaker.html';
    });

    document.getElementById('btnExport').addEventListener('click', () => {
        StorageService.exportJSON();
    });

    document.getElementById('fileImport').addEventListener('change', async (e) => {
        console.log("hehe jestem tu")
        const file = e.target.files[0];
        if (!file) return;
        try {
            await StorageService.importJSON(file);
            renderCharacters();
            alert('Characters imported successfully!');
        } catch (err) {
            alert('Error importing JSON: ' + err.message);
        }
        e.target.value = ''; // Reset input
    });

    renderCharacters();
    updateOverview();
});