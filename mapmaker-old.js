// mapmaker.js
let mapElements = [];
let selectedElement = null;
let elementCounter = 0;

document.addEventListener('DOMContentLoaded', () => {
    initializeMapmaker();

    // Event Listeners
    document.getElementById('btnBack').addEventListener('click', () => {
        window.location.href = 'index.html';
    });

    document.getElementById('btnNewMap').addEventListener('click', newMap);
    document.getElementById('btnSaveMap').addEventListener('click', saveMap);
    document.getElementById('btnLoadMap').addEventListener('click', loadMap);
    document.getElementById('btnExportMap').addEventListener('click', exportMap);

    // Toolbar buttons
    document.getElementById('btnAddRoom').addEventListener('click', () => addElement('room'));
    document.getElementById('btnAddCorridor').addEventListener('click', () => addElement('corridor'));
    document.getElementById('btnAddDoor').addEventListener('click', () => addElement('door'));
    document.getElementById('btnAddTrap').addEventListener('click', () => addElement('trap'));
    document.getElementById('btnAddTreasure').addEventListener('click', () => addElement('treasure'));
    document.getElementById('btnAddMonster').addEventListener('click', () => addElement('monster'));
    document.getElementById('btnDeleteSelected').addEventListener('click', deleteSelectedElement);

    // Canvas click for adding elements
    document.getElementById('mapCanvas').addEventListener('click', handleCanvasClick);
});

function initializeMapmaker() {
    loadMapFromStorage();
    updatePropertiesPanel();
}

function newMap() {
    if (mapElements.length > 0 && !confirm('Create new map? Unsaved changes will be lost.')) {
        return;
    }
    mapElements = [];
    selectedElement = null;
    elementCounter = 0;
    renderMap();
    updatePropertiesPanel();
}

function saveMap() {
    const mapData = {
        elements: mapElements,
        counter: elementCounter,
        timestamp: new Date().toISOString()
    };
    localStorage.setItem('dnd_map', JSON.stringify(mapData));
    alert('Map saved!');
}

function loadMap() {
    const saved = localStorage.getItem('dnd_map');
    if (saved) {
        const mapData = JSON.parse(saved);
        mapElements = mapData.elements || [];
        elementCounter = mapData.counter || 0;
        renderMap();
        updatePropertiesPanel();
        alert('Map loaded!');
    } else {
        alert('No saved map found.');
    }
}

function loadMapFromStorage() {
    const saved = localStorage.getItem('dnd_map');
    if (saved) {
        const mapData = JSON.parse(saved);
        mapElements = mapData.elements || [];
        elementCounter = mapData.counter || 0;
        renderMap();
    }
}

function exportMap() {
    const mapData = {
        version: "1.0",
        elements: mapElements,
        exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(mapData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dungeon-map.json';
    a.click();
    URL.revokeObjectURL(url);
}

function addElement(type) {
    const canvas = document.getElementById('mapCanvas');
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.width / 2 - 25;
    const centerY = rect.height / 2 - 25;

    const element = {
        id: ++elementCounter,
        type: type,
        x: centerX,
        y: centerY,
        width: 50,
        height: 50,
        properties: getDefaultProperties(type)
    };

    mapElements.push(element);
    renderMap();
    selectElement(element);
}

function getDefaultProperties(type) {
    const defaults = {
        room: { name: 'Room', description: '', size: 'Medium' },
        corridor: { name: 'Corridor', description: '', length: 100 },
        door: { name: 'Door', description: '', locked: false },
        trap: { name: 'Trap', description: '', damage: '2d6', type: 'Pit' },
        treasure: { name: 'Treasure', description: '', value: 0, items: [] },
        monster: { name: 'Monster', description: '', level: 1, type: 'Humanoid' }
    };
    return defaults[type] || {};
}

function handleCanvasClick(e) {
    const canvas = document.getElementById('mapCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicking on an existing element
    const clickedElement = mapElements.find(el => {
        return x >= el.x && x <= el.x + el.width && y >= el.y && y <= el.y + el.height;
    });

    if (clickedElement) {
        selectElement(clickedElement);
    } else {
        deselectElement();
    }
}

function selectElement(element) {
    selectedElement = element;
    renderMap();
    updatePropertiesPanel();
}

function deselectElement() {
    selectedElement = null;
    renderMap();
    updatePropertiesPanel();
}

function deleteSelectedElement() {
    if (selectedElement) {
        mapElements = mapElements.filter(el => el.id !== selectedElement.id);
        selectedElement = null;
        renderMap();
        updatePropertiesPanel();
    }
}

function renderMap() {
    const canvas = document.getElementById('mapCanvas');
    canvas.innerHTML = '';

    mapElements.forEach(element => {
        const div = document.createElement('div');
        div.className = `map-element ${element.type} ${selectedElement && selectedElement.id === element.id ? 'selected' : ''}`;
        div.style.left = element.x + 'px';
        div.style.top = element.y + 'px';
        div.style.width = element.width + 'px';
        div.style.height = element.height + 'px';
        div.textContent = element.properties.name || element.type;
        div.addEventListener('click', (e) => {
            e.stopPropagation();
            selectElement(element);
        });

        // Make draggable
        makeDraggable(div, element);

        canvas.appendChild(div);
    });
}

function makeDraggable(element, data) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    element.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = data.x;
        startTop = data.y;
        element.style.cursor = 'grabbing';
        e.stopPropagation();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        data.x = Math.max(0, startLeft + dx);
        data.y = Math.max(0, startTop + dy);

        element.style.left = data.x + 'px';
        element.style.top = data.y + 'px';
    });

    document.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            element.style.cursor = 'move';
        }
    });
}

function updatePropertiesPanel() {
    const panel = document.getElementById('propertiesPanel');

    if (!selectedElement) {
        panel.innerHTML = '<p>Select an element to edit its properties</p>';
        return;
    }

    const props = selectedElement.properties;
    let html = `<h4>${selectedElement.type.toUpperCase()} Properties</h4>`;

    // Common properties
    html += `<div><label>Name:</label><input type="text" id="prop-name" value="${props.name || ''}"></div>`;
    html += `<div><label>Description:</label><textarea id="prop-desc" rows="2">${props.description || ''}</textarea></div>`;

    // Type-specific properties
    switch (selectedElement.type) {
        case 'room':
            html += `<div><label>Size:</label><select id="prop-size">
                <option value="Small" ${props.size === 'Small' ? 'selected' : ''}>Small</option>
                <option value="Medium" ${props.size === 'Medium' ? 'selected' : ''}>Medium</option>
                <option value="Large" ${props.size === 'Large' ? 'selected' : ''}>Large</option>
            </select></div>`;
            break;
        case 'corridor':
            html += `<div><label>Length:</label><input type="number" id="prop-length" value="${props.length || 100}"></div>`;
            break;
        case 'door':
            html += `<div><label>Locked:</label><input type="checkbox" id="prop-locked" ${props.locked ? 'checked' : ''}></div>`;
            break;
        case 'trap':
            html += `<div><label>Damage:</label><input type="text" id="prop-damage" value="${props.damage || ''}"></div>`;
            html += `<div><label>Type:</label><input type="text" id="prop-traptype" value="${props.type || ''}"></div>`;
            break;
        case 'treasure':
            html += `<div><label>Value (gp):</label><input type="number" id="prop-value" value="${props.value || 0}"></div>`;
            break;
        case 'monster':
            html += `<div><label>Level:</label><input type="number" id="prop-level" value="${props.level || 1}"></div>`;
            html += `<div><label>Type:</label><input type="text" id="prop-monstertype" value="${props.type || ''}"></div>`;
            break;
    }

    html += `<button id="btnUpdateProps" style="margin-top: 10px;">Update</button>`;

    panel.innerHTML = html;

    // Add event listener
    document.getElementById('btnUpdateProps').addEventListener('click', updateElementProperties);
}

function updateElementProperties() {
    if (!selectedElement) return;

    const props = selectedElement.properties;

    // Common
    props.name = document.getElementById('prop-name').value;
    props.description = document.getElementById('prop-desc').value;

    // Type-specific
    switch (selectedElement.type) {
        case 'room':
            props.size = document.getElementById('prop-size').value;
            break;
        case 'corridor':
            props.length = parseInt(document.getElementById('prop-length').value);
            break;
        case 'door':
            props.locked = document.getElementById('prop-locked').checked;
            break;
        case 'trap':
            props.damage = document.getElementById('prop-damage').value;
            props.type = document.getElementById('prop-traptype').value;
            break;
        case 'treasure':
            props.value = parseInt(document.getElementById('prop-value').value);
            break;
        case 'monster':
            props.level = parseInt(document.getElementById('prop-level').value);
            props.type = document.getElementById('prop-monstertype').value;
            break;
    }

    renderMap();
}
