// items-manager.js
import { ItemsService } from './items.js';

let currentFilters = {
    rarity: '',
    type: '',
    minWorth: '',
    maxWorth: '',
    search: ''
};
let currentSort = 'nameAsc';

document.addEventListener('DOMContentLoaded', () => {
    // Initialize default items if needed
    ItemsService.initializeDefaults();
    
    renderItems();

    // Event Listeners
    document.getElementById('btnBack').addEventListener('click', () => {
        window.location.href = 'index.html';
    });

    document.getElementById('btnNewItem').addEventListener('click', () => {
        const newItem = {
            name: 'New Item',
            rarity: 'common',
            worth: '0',
            type: 'Other',
            level: '-',
            description: '',
            fullDescription: '',
            attackDistance: 0,
            attackRange: 0,
            damageFormula: '',
            armorBonus: 0,
            piercing: 0,
            weight: 0,
            imageUrl: ''
        };
        editItem(newItem, true);
    });

    document.getElementById('btnExport').addEventListener('click', () => {
        ItemsService.exportJSON();
    });

    document.getElementById('fileImport').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await ItemsService.importJSON(file);
            renderItems();
            alert('Items imported successfully!');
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
    renderItems();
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
    renderItems();
}

function renderItems() {
    const grid = document.getElementById('itemsGrid');
    let items = ItemsService.filter(currentFilters);
    items = ItemsService.sort(items, currentSort);

    grid.innerHTML = '';
    
    if (items.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">No items found.</p>';
        return;
    }

    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'item-card';
        const damageInfo = item.damageFormula ? `<div><strong>Damage:</strong> ${item.damageFormula}</div>` : '';
        const armorInfo = item.armorBonus ? `<div><strong>AC Bonus:</strong> +${item.armorBonus}</div>` : '';
        const rangeInfo = item.attackRange ? `<div><strong>Range:</strong> ${item.attackRange} ft</div>` : '';
        
        card.innerHTML = `
            <div class="item-card-header">
                <h3>${item.name}</h3>
                <span class="rarity rarity-${item.rarity || 'common'}">${item.rarity || 'Common'}</span>
            </div>
            <div class="item-card-meta">
                <div><strong>Type:</strong> ${item.type || 'Other'}</div>
                <div><strong>Worth:</strong> ${item.worth || '0'} gp</div>
                <div><strong>Weight:</strong> ${item.weight || '0'} lbs</div>
                <div><strong>Level:</strong> ${item.level || '-'}</div>
                ${damageInfo}
                ${armorInfo}
                ${rangeInfo}
            </div>
            <div class="item-card-desc">${item.description || 'No description'}</div>
            <div class="item-card-actions">
                <button onclick="editItemById('${item.id}')">Edit</button>
                <button class="btn-view-full" onclick="viewFullDescription('${item.id}')">Details</button>
                <button class="btn-delete" onclick="deleteItemById('${item.id}')">Delete</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

window.editItemById = (id) => {
    const item = ItemsService.getById(id);
    if (item) {
        editItem(item, false, id);
    }
};

window.deleteItemById = (id) => {
    if (confirm('Delete this item?')) {
        ItemsService.delete(id);
        renderItems();
    }
};

window.viewFullDescription = (id) => {
    const item = ItemsService.getById(id);
    if (item) {
        showDetailModal(item);
    }
};

function editItem(item, isNew, id) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    const isArmor = item.type === 'Armor';
    const isWeapon = item.type === 'Weapon';
    const isPotion = item.type === 'Potions';
    
    modal.innerHTML = `
        <div class="modal-content">
            <h3>${isNew ? 'New Item' : 'Edit Item'}</h3>
            <div style="display: grid; gap: 10px; max-height: 80vh; overflow-y: auto;">
                <div><label>Name</label><input type="text" id="modal-name" value="${item.name}"></div>
                <div><label>Rarity</label>
                    <select id="modal-rarity">
                        <option value="common" ${item.rarity === 'common' ? 'selected' : ''}>Common</option>
                        <option value="uncommon" ${item.rarity === 'uncommon' ? 'selected' : ''}>Uncommon</option>
                        <option value="rare" ${item.rarity === 'rare' ? 'selected' : ''}>Rare</option>
                        <option value="veryrare" ${item.rarity === 'veryrare' ? 'selected' : ''}>Very Rare</option>
                        <option value="mythic" ${item.rarity === 'mythic' ? 'selected' : ''}>Mythic</option>
                        <option value="legendary" ${item.rarity === 'legendary' ? 'selected' : ''}>Legendary</option>
                    </select>
                </div>
                <div><label>Type</label>
                    <select id="modal-type" onchange="document.getElementById('itemTypeWarning').style.display='block'">
                        <option value="Weapon" ${item.type === 'Weapon' ? 'selected' : ''}>Weapon</option>
                        <option value="Armor" ${item.type === 'Armor' ? 'selected' : ''}>Armor</option>
                        <option value="Potions" ${item.type === 'Potions' ? 'selected' : ''}>Potions</option>
                        <option value="Rings" ${item.type === 'Rings' ? 'selected' : ''}>Rings</option>
                        <option value="Tools" ${item.type === 'Tools' ? 'selected' : ''}>Tools</option>
                        <option value="Other" ${item.type === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                </div>
                <div><label>Worth (gp)</label><input type="number" id="modal-worth" value="${item.worth || 0}"></div>
                <div><label>Level</label><input type="text" id="modal-level" value="${item.level || '-'}"></div>
                <div><label>Weight (lbs)</label><input type="number" id="modal-weight" step="0.1" value="${item.weight || 0}"></div>
                <div><label>Image URL</label><input type="text" id="modal-imageUrl" value="${item.imageUrl || ''}"></div>
                <hr style="border: 1px solid var(--border-color); margin: 10px 0;">
                <div><label>Description (Short)</label><textarea id="modal-desc" rows="2">${item.description || ''}</textarea></div>
                <div><label>Description (Full)</label><textarea id="modal-fullDesc" rows="3">${item.fullDescription || ''}</textarea></div>
                <hr style="border: 1px solid var(--border-color); margin: 10px 0;">
                <h4>Combat Properties</h4>
                <div><label>Piercing</label><input type="number" id="modal-piercing" value="${item.piercing || 0}"></div>
                <div><label>Attack Distance (feet)</label><input type="number" id="modal-attackDist" value="${item.attackDistance || 0}"></div>
                <div><label>Attack Range (feet)</label><input type="number" id="modal-attackRange" value="${item.attackRange || 0}"></div>
                <div><label>Damage Formula (e.g., 1d8, 2d6+1, d4-1)</label><input type="text" id="modal-damageFormula" value="${item.damageFormula || ''}"></div>
                <div id="armorBonusField" style="display: ${isArmor ? 'block' : 'none'}">
                    <label>Armor Bonus to AC</label><input type="number" id="modal-armorBonus" value="${item.armorBonus || 0}">
                </div>
            </div>
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="this.closest('.modal').remove()" style="flex: 1; background-color: #5a2a2a;">Cancel</button>
                <button onclick="saveItem('${isNew}', '${id || ''}')" style="flex: 1;">Save</button>
            </div>
        </div>
    `;
    
    // Add listener for type change to show/hide armor bonus
    setTimeout(() => {
        document.getElementById('modal-type').addEventListener('change', () => {
            const type = document.getElementById('modal-type').value;
            document.getElementById('armorBonusField').style.display = type === 'Armor' ? 'block' : 'none';
        });
    }, 0);
    
    document.body.appendChild(modal);
}

window.saveItem = (isNewStr, id) => {
    const isNew = isNewStr === 'true';
    const type = document.getElementById('modal-type').value;
    const item = {
        id: isNew ? undefined : id,
        name: document.getElementById('modal-name').value,
        rarity: document.getElementById('modal-rarity').value,
        type: type,
        worth: document.getElementById('modal-worth').value,
        level: document.getElementById('modal-level').value,
        description: document.getElementById('modal-desc').value,
        fullDescription: document.getElementById('modal-fullDesc').value,
        weight: parseFloat(document.getElementById('modal-weight').value) || 0,
        imageUrl: document.getElementById('modal-imageUrl').value || '',
        piercing: parseInt(document.getElementById('modal-piercing').value) || 0,
        attackDistance: parseInt(document.getElementById('modal-attackDist').value) || 0,
        attackRange: parseInt(document.getElementById('modal-attackRange').value) || 0,
        damageFormula: document.getElementById('modal-damageFormula').value || '',
        armorBonus: type === 'Armor' ? (parseInt(document.getElementById('modal-armorBonus').value) || 0) : 0
    };
    
    ItemsService.save(item);
    document.querySelector('.modal').remove();
    renderItems();
};

function showDetailModal(item) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    const damageInfo = item.damageFormula ? `<div><strong>Damage:</strong> ${item.damageFormula}</div>` : '';
    const armorInfo = item.armorBonus ? `<div><strong>AC Bonus:</strong> +${item.armorBonus}</div>` : '';
    const piercingInfo = item.piercing ? `<div><strong>Piercing:</strong> ${item.piercing}</div>` : '';
    const rangeInfo = item.attackRange ? `<div><strong>Range:</strong> ${item.attackRange} feet</div>` : '';
    const distInfo = item.attackDistance ? `<div><strong>Attack Distance:</strong> ${item.attackDistance} feet</div>` : '';
    
    modal.innerHTML = `
        <div class="modal-content">
            <h3>${item.name}</h3>
            <div style="display: grid; gap: 10px; margin-bottom: 15px;">
                <div><strong>Rarity:</strong> <span class="rarity rarity-${item.rarity}">${item.rarity}</span></div>
                <div><strong>Type:</strong> ${item.type}</div>
                <div><strong>Worth:</strong> ${item.worth} gp</div>
                <div><strong>Weight:</strong> ${item.weight || 0} lbs</div>
                <div><strong>Level:</strong> ${item.level}</div>
                ${damageInfo}
                ${armorInfo}
                ${piercingInfo}
                ${distInfo}
                ${rangeInfo}
                <hr style="border: 1px solid var(--border-color); margin: 10px 0;">
                <div><strong>Full Description:</strong></div>
                <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 4px; max-height: 300px; overflow-y: auto;">
                    ${item.fullDescription || 'No full description provided.'}
                </div>
            </div>
            <button onclick="this.closest('.modal').remove()" style="width: 100%;">Close</button>
        </div>
    `;
    document.body.appendChild(modal);
}
