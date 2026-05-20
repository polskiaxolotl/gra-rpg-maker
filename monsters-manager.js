// monsters-manager.js
import { MonstersService } from './monsters.js';

let currentFilters = {
    rarity: '',
    type: '',
    minWorth: '',
    maxWorth: '',
    search: ''
};
let currentSort = 'nameAsc';

document.addEventListener('DOMContentLoaded', () => {
    renderMonsters();

    // Event Listeners
    document.getElementById('btnBack').addEventListener('click', () => {
        window.location.href = 'index.html';
    });

    document.getElementById('btnNewMonster').addEventListener('click', () => {
        const newMonster = {
            name: 'New Monster',
            rarity: 'common',
            worth: '0',
            type: 'Humanoid',
            level: '1',
            description: '',
            fullDescription: '',
            hp: 0,
            hpDamageFormula: '1d6',
            attackDistance: 5,
            attackRange: 5,
            attackDamageFormula: '1d8',
            piercing: 0
        };
        editMonster(newMonster, true);
    });

    document.getElementById('btnExport').addEventListener('click', () => {
        MonstersService.exportJSON();
    });

    document.getElementById('fileImport').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await MonstersService.importJSON(file);
            renderMonsters();
            alert('Monsters imported successfully!');
        } catch (err) {
            alert('Error importing JSON: ' + err.message);
        }
        e.target.value = '';
    });

    document.getElementById('btnApplyFilters').addEventListener('click', applyFilters);
    document.getElementById('btnClearFilters').addEventListener('click', clearFilters);
    document.getElementById('sortBy').addEventListener('change', (e) => {
        currentSort = e.target.value;
        applyFilters();
    });

    // Live search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        currentFilters.search = e.target.value;
        applyFilters();
    });
});

function applyFilters() {
    currentFilters = {
        search: document.getElementById('searchInput').value,
        rarity: document.getElementById('filterRarity').value,
        type: document.getElementById('filterType').value,
        minWorth: document.getElementById('filterMinWorth').value,
        maxWorth: document.getElementById('filterMaxWorth').value
    };
    renderMonsters();
}

function clearFilters() {
    currentFilters = { rarity: '', type: '', minWorth: '', maxWorth: '', search: '' };
    document.getElementById('searchInput').value = '';
    document.getElementById('filterRarity').value = '';
    document.getElementById('filterType').value = '';
    document.getElementById('filterMinWorth').value = '';
    document.getElementById('filterMaxWorth').value = '';
    document.getElementById('sortBy').value = 'nameAsc';
    currentSort = 'nameAsc';
    renderMonsters();
}

function renderMonsters() {
    const grid = document.getElementById('monstersGrid');
    let monsters = MonstersService.filter(currentFilters);
    monsters = MonstersService.sort(monsters, currentSort);

    grid.innerHTML = '';
    
    if (monsters.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No monsters found.</p>';
        return;
    }

    monsters.forEach(monster => {
        const card = document.createElement('div');
        card.className = 'item-card';
        const hpInfo = monster.hp ? `<div><strong>HP:</strong> ${monster.hp}</div>` : '';
        const attackInfo = monster.attackDamageFormula ? `<div><strong>Attack:</strong> ${monster.attackDamageFormula}</div>` : '';
        const rangeInfo = monster.attackRange ? `<div><strong>Range:</strong> ${monster.attackRange} ft</div>` : '';
        
        card.innerHTML = `
            <div class="item-card-header">
                <h3>${monster.name}</h3>
                <span class="rarity rarity-${monster.rarity || 'common'}">${monster.rarity || 'Common'}</span>
            </div>
            <div class="item-card-meta">
                <div><strong>Type:</strong> ${monster.type || 'Humanoid'}</div>
                <div><strong>Level:</strong> ${monster.level || '1'}</div>
                <div><strong>Worth:</strong> ${monster.worth || '0'} gp</div>
                ${hpInfo}
                ${attackInfo}
                ${rangeInfo}
            </div>
            <div class="item-card-desc">${monster.description || 'No description'}</div>
            <div class="item-card-actions">
                <button onclick="editMonsterById('${monster.id}')">Edit</button>
                <button class="btn-view-full" onclick="viewFullDescription('${monster.id}')">Details</button>
                <button class="btn-delete" onclick="deleteMonsterById('${monster.id}')">Delete</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

window.editMonsterById = (id) => {
    const monster = MonstersService.getById(id);
    if (monster) {
        editMonster(monster, false, id);
    }
};

window.deleteMonsterById = (id) => {
    if (confirm('Delete this monster?')) {
        MonstersService.delete(id);
        renderMonsters();
    }
};

window.viewFullDescription = (id) => {
    const monster = MonstersService.getById(id);
    if (monster) {
        showDetailModal(monster);
    }
};

function editMonster(monster, isNew, id) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>${isNew ? 'New Monster' : 'Edit Monster'}</h3>
            <div style="display: grid; gap: 10px; max-height: 80vh; overflow-y: auto;">
                <div><label>Name</label><input type="text" id="modal-name" value="${monster.name}"></div>
                <div><label>Type</label><input type="text" id="modal-type" value="${monster.type || ''}"></div>
                <div><label>Level</label><input type="number" id="modal-level" value="${monster.level || 1}"></div>
                <div><label>Rarity</label>
                    <select id="modal-rarity">
                        <option value="common" ${monster.rarity === 'common' ? 'selected' : ''}>Common</option>
                        <option value="uncommon" ${monster.rarity === 'uncommon' ? 'selected' : ''}>Uncommon</option>
                        <option value="rare" ${monster.rarity === 'rare' ? 'selected' : ''}>Rare</option>
                        <option value="veryrare" ${monster.rarity === 'veryrare' ? 'selected' : ''}>Very Rare</option>
                        <option value="mythic" ${monster.rarity === 'mythic' ? 'selected' : ''}>Mythic</option>
                        <option value="legendary" ${monster.rarity === 'legendary' ? 'selected' : ''}>Legendary</option>
                    </select>
                </div>
                <div><label>Worth (gp)</label><input type="number" id="modal-worth" value="${monster.worth || 0}"></div>
                <div><label>Description (Short)</label><textarea id="modal-desc" rows="2">${monster.description || ''}</textarea></div>
                <div><label>Description (Full)</label><textarea id="modal-fullDesc" rows="3">${monster.fullDescription || ''}</textarea></div>
                <hr style="border: 1px solid var(--border-color); margin: 10px 0;">
                <h4>Combat Properties</h4>
                <div><label>HP</label><input type="number" id="modal-hp" value="${monster.hp || 0}"></div>
                <div><label>HP Damage Formula (e.g., 2d6, 1d8+2)</label><input type="text" id="modal-hpDamageFormula" value="${monster.hpDamageFormula || '1d6'}"></div>
                <div><label>Attack Distance (feet)</label><input type="number" id="modal-attackDist" value="${monster.attackDistance || 5}"></div>
                <div><label>Attack Range (feet)</label><input type="number" id="modal-attackRange" value="${monster.attackRange || 5}"></div>
                <div><label>Attack Damage Formula (e.g., 1d8, 2d6+1)</label><input type="text" id="modal-attackDamageFormula" value="${monster.attackDamageFormula || '1d8'}"></div>
                <div><label>Piercing</label><input type="number" id="modal-piercing" value="${monster.piercing || 0}"></div>
            </div>
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="this.closest('.modal').remove()" style="flex: 1; background-color: #5a2a2a;">Cancel</button>
                <button onclick="saveMonster('${isNew}', '${id || ''}')" style="flex: 1;">Save</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

window.saveMonster = (isNewStr, id) => {
    const isNew = isNewStr === 'true';
    const monster = {
        id: isNew ? undefined : id,
        name: document.getElementById('modal-name').value,
        type: document.getElementById('modal-type').value,
        level: document.getElementById('modal-level').value,
        rarity: document.getElementById('modal-rarity').value,
        worth: document.getElementById('modal-worth').value,
        description: document.getElementById('modal-desc').value,
        fullDescription: document.getElementById('modal-fullDesc').value,
        hp: parseInt(document.getElementById('modal-hp').value) || 0,
        hpDamageFormula: document.getElementById('modal-hpDamageFormula').value,
        attackDistance: parseInt(document.getElementById('modal-attackDist').value) || 5,
        attackRange: parseInt(document.getElementById('modal-attackRange').value) || 5,
        attackDamageFormula: document.getElementById('modal-attackDamageFormula').value,
        piercing: parseInt(document.getElementById('modal-piercing').value) || 0
    };
    
    MonstersService.save(monster);
    document.querySelector('.modal').remove();
    renderMonsters();
};

function showDetailModal(monster) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    const hpInfo = monster.hp ? `<div><strong>HP:</strong> ${monster.hp}</div>` : '';
    const hpFormulaInfo = monster.hpDamageFormula ? `<div><strong>HP Damage Formula:</strong> ${monster.hpDamageFormula}</div>` : '';
    const attackInfo = monster.attackDamageFormula ? `<div><strong>Attack Damage:</strong> ${monster.attackDamageFormula}</div>` : '';
    const rangeInfo = monster.attackRange ? `<div><strong>Attack Range:</strong> ${monster.attackRange} feet</div>` : '';
    const distInfo = monster.attackDistance ? `<div><strong>Attack Distance:</strong> ${monster.attackDistance} feet</div>` : '';
    const piercingInfo = monster.piercing ? `<div><strong>Piercing:</strong> ${monster.piercing}</div>` : '';
    
    modal.innerHTML = `
        <div class="modal-content">
            <h3>${monster.name}</h3>
            <div style="display: grid; gap: 10px; margin-bottom: 15px;">
                <div><strong>Type:</strong> ${monster.type}</div>
                <div><strong>Level:</strong> ${monster.level}</div>
                <div><strong>Rarity:</strong> <span class="rarity rarity-${monster.rarity}">${monster.rarity}</span></div>
                <div><strong>Worth:</strong> ${monster.worth} gp</div>
                ${hpInfo}
                ${hpFormulaInfo}
                ${distInfo}
                ${rangeInfo}
                ${attackInfo}
                ${piercingInfo}
                <hr style="border: 1px solid var(--border-color); margin: 10px 0;">
                <div><strong>Full Description:</strong></div>
                <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 4px; max-height: 300px; overflow-y: auto;">
                    ${monster.fullDescription || 'No full description provided.'}
                </div>
            </div>
            <button onclick="this.closest('.modal').remove()" style="width: 100%;">Close</button>
        </div>
    `;
    document.body.appendChild(modal);
}
