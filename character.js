// character.js
import { StorageService } from './storage.js';

// --- Konfiguracja słowników ---
const abilities = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
const skillsList = {
    acrobatics: 'dexterity', animalHandling: 'wisdom', arcana: 'intelligence', athletics: 'strength',
    deception: 'charisma', history: 'intelligence', insight: 'wisdom', intimidation: 'charisma',
    investigation: 'intelligence', medicine: 'wisdom', nature: 'intelligence', perception: 'wisdom',
    performance: 'charisma', persuasion: 'charisma', religion: 'intelligence', sleightOfHand: 'dexterity',
    stealth: 'dexterity', survival: 'wisdom'
};

// --- Inicjalizacja Domyślnego Obiektu ---
const defaultCharacter = {
    proficiencyBonus: 2,
    abilities: {},
    savingThrows: {},
    skills: {},
    appearance: {},
    spellcasting: { spellSlots: {}, spells: {} },
    equipment: { 
        money: { cp: 0, sp: 0, gp: 0, pp: 0 },
        items: []
    }
};

abilities.forEach(ab => {
    defaultCharacter.abilities[ab] = { score: 10, modifier: 0 };
    defaultCharacter.savingThrows[ab] = { proficient: false, value: 0 };
});
Object.keys(skillsList).forEach(sk => {
    defaultCharacter.skills[sk] = { ability: skillsList[sk], proficient: false, value: 0 };
});

let currentCharacter = {};
let saveTimeout = null;

// --- Helpery dostępu do zagnieżdżonego obiektu wg klucza tekstowego ---
const setProp = (obj, path, value) => {
    const keys = path.split('.');
    let current = obj;
    for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
};

const getProp = (obj, path) => {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

// --- Logika Obliczeniowa ---
function calculateDerivedStats() {
    const profBonus = parseInt(currentCharacter.proficiencyBonus) || 0;

    // 1. Modifiers
    abilities.forEach(ab => {
        const score = parseInt(currentCharacter.abilities[ab].score) || 10;
        const mod = Math.floor((score - 10) / 2);
        currentCharacter.abilities[ab].modifier = mod;
        
        // 2. Saving Throws
        const saveProf = currentCharacter.savingThrows[ab].proficient;
        currentCharacter.savingThrows[ab].value = mod + (saveProf ? profBonus : 0);
    });

    // 3. Skills
    Object.keys(skillsList).forEach(sk => {
        const ab = skillsList[sk];
        const mod = currentCharacter.abilities[ab].modifier;
        const isProf = currentCharacter.skills[sk].proficient;
        currentCharacter.skills[sk].value = mod + (isProf ? profBonus : 0);
    });

    // 4. Passive Perception
    currentCharacter.passivePerception = 10 + currentCharacter.skills.perception.value;

    syncUIToState();
}

// --- Dynamiczne budowanie UI ---
function buildDynamicUI() {
    const abilityContainer = document.getElementById('abilities-container');
    const savesContainer = document.getElementById('saves-container');
    const skillsContainer = document.getElementById('skills-container');

    abilities.forEach(ab => {
        // Abilities - Fixed layout
        abilityContainer.innerHTML += `
            <div class="ability-box">
                <label class="ability-label">${ab.toUpperCase()}</label>
                <input type="number" class="ability-score" data-key="abilities.${ab}.score" value="10">
                <input type="text" class="ability-modifier" data-key="abilities.${ab}.modifier" readonly>
            </div>
        `;
        // Saves - Extended input field
        savesContainer.innerHTML += `
            <div class="flex-row">
                <input type="checkbox" data-key="savingThrows.${ab}.proficient">
                <input type="number" data-key="savingThrows.${ab}.value" readonly style="width:60px" class="extended-input">
                <label style="flex-grow:1; margin-left:10px">${ab}</label>
            </div>
        `;
    });

    Object.keys(skillsList).forEach(sk => {
        const label = sk.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        skillsContainer.innerHTML += `
            <div class="flex-row">
                <input type="checkbox" data-key="skills.${sk}.proficient">
                <input type="number" data-key="skills.${sk}.value" readonly style="width:60px" class="extended-input">
                <label style="flex-grow:1; margin-left:10px">${label} <span style="color:#666">(${skillsList[sk].substring(0,3)})</span></label>
            </div>
        `;
    });
}

// --- Synchronizacja ---
function syncStateToUI() {
    document.querySelectorAll('[data-key]').forEach(el => {
        const key = el.getAttribute('data-key');
        const value = getProp(currentCharacter, key);
        if (el.type === 'checkbox') el.checked = !!value;
        else if (value !== undefined) el.value = value;
    });
}

function syncUIToState() {
    // Odświeża tylko pola readonly z najnowszymi obliczeniami
    document.querySelectorAll('[readonly][data-key]').forEach(el => {
        const key = el.getAttribute('data-key');
        el.value = getProp(currentCharacter, key);
    });
}

// --- Zdarzenia i Cykl Życia ---
document.addEventListener('DOMContentLoaded', () => {
    buildDynamicUI();

    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    const id = urlParams.get('id');

    if (mode !== 'new' && id) {
        const loaded = StorageService.getById(id);
        if (loaded) {
            // Głębokie połączenie z defaultCharacter, by upewnić się o istnieniu kluczy JSON
            currentCharacter = JSON.parse(JSON.stringify({...defaultCharacter, ...loaded}));
        } else {
            alert('Character not found');
            window.location.href = 'index.html';
        }
    } else {
        currentCharacter = JSON.parse(JSON.stringify(defaultCharacter));
    }

    syncStateToUI();
    calculateDerivedStats(); // Wymuś początkowe przeliczenie modyfikatorów i rzutów

    // Render Equipment
    renderEquipmentList();

    document.getElementById('btnAddEquipment')?.addEventListener('click', addEquipmentItem);

    // Event Delegation for inputs
    document.body.addEventListener('input', (e) => {
        if (!e.target.matches('[data-key]')) return;
        
        const key = e.target.getAttribute('data-key');
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        
        setProp(currentCharacter, key, value);
        calculateDerivedStats();
        scheduleAutoSave();
    });

    // Tab Navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            e.target.classList.add('active');
            document.getElementById(e.target.getAttribute('data-target')).classList.add('active');
        });
    });

    // Navigation Buttons
    document.getElementById('btnBack').addEventListener('click', () => {
        window.location.href = 'index.html';
    });

    document.getElementById('btnSave').addEventListener('click', () => {
        forceSave();
        window.location.href = 'index.html';
    });
});

function scheduleAutoSave() {
    const statusLabel = document.getElementById('saveStatus');
    statusLabel.textContent = 'Saving...';
    clearTimeout(saveTimeout);
    
    saveTimeout = setTimeout(() => {
        forceSave();
    }, 500); // 500ms debounce
}

function forceSave() {
    currentCharacter = StorageService.save(currentCharacter);
    
    // Jeśli to nowa postać, aktualizuj URL, by po odświeżeniu nie zniknęła
    const urlParams = new URLSearchParams(window.location.search);
    if (!urlParams.get('id')) {
        window.history.replaceState({}, '', `character.html?id=${currentCharacter.id}`);
    }
    
    document.getElementById('saveStatus').textContent = 'Saved at ' + new Date().toLocaleTimeString();
}

// --- Equipment Management ---
function renderEquipmentList() {
    const equipmentList = document.getElementById('equipment-list');
    if (!currentCharacter.equipment.items) {
        currentCharacter.equipment.items = [];
    }
    
    equipmentList.innerHTML = '';
    currentCharacter.equipment.items.forEach((item, idx) => {
        equipmentList.innerHTML += `
            <div class="equipment-item">
                <div class="equipment-item-header">
                    <strong>${item.name}</strong>
                    <span class="equipment-rarity rarity-${item.rarity || 'common'}">${item.rarity || 'Common'}</span>
                </div>
                <div class="equipment-item-details">
                    <span><strong>Worth:</strong> ${item.worth || '0'} gp</span>
                    <span><strong>Type:</strong> ${item.type || 'Other'}</span>
                    <span><strong>Level:</strong> ${item.level || '-'}</span>
                </div>
                <div class="equipment-item-desc">${item.description || ''}</div>
                <div style="display: flex; gap: 5px; margin-top: 8px;">
                    <button onclick="editEquipmentItem(${idx})" style="flex: 1;">Edit</button>
                    <button onclick="deleteEquipmentItem(${idx})" style="flex: 1; background-color: #5a2a2a;">Delete</button>
                </div>
            </div>
        `;
    });
}

function addEquipmentItem() {
    const item = {
        name: 'New Item',
        rarity: 'common',
        worth: '0',
        type: 'Other',
        level: '-',
        description: '',
        fullDescription: ''
    };
    if (!currentCharacter.equipment.items) {
        currentCharacter.equipment.items = [];
    }
    currentCharacter.equipment.items.push(item);
    editEquipmentItem(currentCharacter.equipment.items.length - 1);
}

function editEquipmentItem(idx) {
    const item = currentCharacter.equipment.items[idx];
    showEquipmentModal(item, (edited) => {
        currentCharacter.equipment.items[idx] = edited;
        renderEquipmentList();
        scheduleAutoSave();
    });
}

function deleteEquipmentItem(idx) {
    if (confirm('Delete this item?')) {
        currentCharacter.equipment.items.splice(idx, 1);
        renderEquipmentList();
        scheduleAutoSave();
    }
}

function showEquipmentModal(item, callback) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>Edit Item</h3>
            <div style="display: grid; gap: 10px;">
                <div><label>Name</label><input type="text" id="equipModal-name" value="${item.name}"></div>
                <div><label>Rarity</label>
                    <select id="equipModal-rarity">
                        <option value="common" ${item.rarity === 'common' ? 'selected' : ''}>Common</option>
                        <option value="uncommon" ${item.rarity === 'uncommon' ? 'selected' : ''}>Uncommon</option>
                        <option value="rare" ${item.rarity === 'rare' ? 'selected' : ''}>Rare</option>
                        <option value="veryrare" ${item.rarity === 'veryrare' ? 'selected' : ''}>Very Rare</option>
                        <option value="legendary" ${item.rarity === 'legendary' ? 'selected' : ''}>Legendary</option>
                    </select>
                </div>
                <div><label>Worth (gp)</label><input type="number" id="equipModal-worth" value="${item.worth}"></div>
                <div><label>Type</label><input type="text" id="equipModal-type" value="${item.type}"></div>
                <div><label>Level</label><input type="text" id="equipModal-level" value="${item.level}"></div>
                <div><label>Description (Short)</label><textarea id="equipModal-desc" rows="2">${item.description}</textarea></div>
                <div><label>Description (Full)</label><textarea id="equipModal-fullDesc" rows="3">${item.fullDescription || ''}</textarea></div>
            </div>
            <div style="display: flex; gap: 10px; margin-top: 15px;">
                <button onclick="this.closest('.modal').remove()" style="flex: 1; background-color: #5a2a2a;">Cancel</button>
                <button onclick="saveEquipmentEdit()" style="flex: 1;">Save</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    window.saveEquipmentEdit = () => {
        const edited = {
            name: document.getElementById('equipModal-name').value,
            rarity: document.getElementById('equipModal-rarity').value,
            worth: document.getElementById('equipModal-worth').value,
            type: document.getElementById('equipModal-type').value,
            level: document.getElementById('equipModal-level').value,
            description: document.getElementById('equipModal-desc').value,
            fullDescription: document.getElementById('equipModal-fullDesc').value
        };
        modal.remove();
        callback(edited);
    };
}