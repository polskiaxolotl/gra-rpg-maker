// mapmaker.js - Enhanced mapmaker with terrain, buildings, and combat features
import { TerrainService } from './terrain.js';
import { BuildingsService } from './buildings.js';
import { ItemsService } from './items.js';
import { MonstersService } from './monsters.js';

// Map state
let mapState = {
    id: null,
    width: 50, // in tiles
    height: 50,
    tileSize: 40, // pixels per tile
    terrain: [],
    buildings: [],
    players: [],
    monsters: [],
    decorations: [],
    zoom: 1,
    offsetX: 0,
    offsetY: 0
};

let uiState = {
    selectedMode: 'terrain',
    selectedTerrain: 'grass',
    selectedBuilding: null,
    selectedBuildingSize: 'medium',
    selectedBuildingShape: 'rect',
    selectedBuildingType: 'house',
    selectedDecoration: 'table',
    selectedElement: null,
    showConsole: false,
    showGrid: true
};

document.addEventListener('DOMContentLoaded', () => {
    // Initialize canvas
    const canvas = document.getElementById('mapCanvas');
    if (canvas) {
        canvas.width = canvas.offsetWidth;
        canvas.height = 600;
    }
    
    initializeMapmaker();
    setupEventListeners();
    renderMap();
});

function initializeMapmaker() {
    loadMapFromStorage();
    if (!mapState.terrain || mapState.terrain.length === 0) {
        generateDefaultTerrain();
    }
}

function setupEventListeners() {
    // Navigation
    document.getElementById('btnBack')?.addEventListener('click', () => {
        window.location.href = 'index.html';
    });

    // Map operations
    document.getElementById('btnNewMap')?.addEventListener('click', newMap);
    document.getElementById('btnSaveMap')?.addEventListener('click', saveMap);
    document.getElementById('btnLoadMap')?.addEventListener('click', loadMap);
    document.getElementById('btnExportMap')?.addEventListener('click', exportMap);

    // Terrain tools
    document.getElementById('btnDrawTerrain')?.addEventListener('click', () => {
        uiState.selectedMode = 'terrain';
        updateToolbar();
    });

    document.getElementById('btnAddBuilding')?.addEventListener('click', () => {
        uiState.selectedMode = 'building';
        updateToolbar();
    });

    document.getElementById('btnAddPlayer')?.addEventListener('click', () => {
        uiState.selectedMode = 'player';
        updateToolbar();
    });

    document.getElementById('btnAddMonster')?.addEventListener('click', () => {
        uiState.selectedMode = 'monster';
        updateToolbar();
    });

    document.getElementById('btnRandomTerrain')?.addEventListener('click', generateRandomTerrain);
    document.getElementById('btnToggleConsole')?.addEventListener('click', toggleConsole);
    document.getElementById('btnToggleGrid')?.addEventListener('click', () => {
        uiState.showGrid = !uiState.showGrid;
        renderMap();
    });

    document.getElementById('btnAddDecoration')?.addEventListener('click', () => {
        uiState.selectedMode = 'decoration';
        updateToolbar();
    });
    document.getElementById('buildingTypeSelect')?.addEventListener('change', e => { uiState.selectedBuildingType = e.target.value; });
    document.getElementById('buildingSizeSelect')?.addEventListener('change', e => { uiState.selectedBuildingSize = e.target.value; });
    document.getElementById('buildingShapeSelect')?.addEventListener('change', e => { uiState.selectedBuildingShape = e.target.value; });
    document.getElementById('decorationSelect')?.addEventListener('change', e => { uiState.selectedDecoration = e.target.value; });

    // Map settings
    document.getElementById('mapWidth')?.addEventListener('change', (e) => {
        mapState.width = parseInt(e.target.value);
        generateDefaultTerrain();
        renderMap();
    });

    document.getElementById('mapHeight')?.addEventListener('change', (e) => {
        mapState.height = parseInt(e.target.value);
        generateDefaultTerrain();
        renderMap();
    });

    document.getElementById('terrainSelect')?.addEventListener('change', (e) => {
        uiState.selectedTerrain = e.target.value;
    });

    // Canvas events
    const canvas = document.getElementById('mapCanvas');
    if (canvas) {
        canvas.addEventListener('click', handleCanvasClick);
        canvas.addEventListener('mousedown', handleCanvasMouseDown);
        canvas.addEventListener('mousemove', handleCanvasMouseMove);
        canvas.addEventListener('mouseup', handleCanvasMouseUp);
        canvas.addEventListener('mouseleave', handleCanvasMouseUp);
        canvas.addEventListener('wheel', handleZoom);
    }

    // Console commands
    document.getElementById('btnConsoleSend')?.addEventListener('click', executeConsoleCommand);
    const consoleInput = document.getElementById('consoleInput');
    if (consoleInput) {
        consoleInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') executeConsoleCommand();
        });
    }
}

function generateDefaultTerrain() {
    mapState.terrain = TerrainService.generateRandomTerrain(mapState.width, mapState.height);
    TerrainService.generateRivers(mapState.terrain, mapState.width, mapState.height);
    saveMapSilent();
}

function saveMapSilent() {
    const mapData = { ...mapState, timestamp: new Date().toISOString() };
    localStorage.setItem('dnd_current_map', JSON.stringify(mapData));
}

function generateRandomTerrain() {
    if (!confirm('Generate random terrain? This will overwrite current terrain.')) return;
    generateDefaultTerrain();
    renderMap();
}

let dragState = {
    isDragging: false,
    hasMoved: false,
    dragElement: null,
    dragType: null,
    startX: 0,
    startY: 0
};

function getTileFromEvent(e) {
    const canvas = document.getElementById('mapCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - mapState.offsetX) / (mapState.tileSize * mapState.zoom);
    const y = (e.clientY - rect.top - mapState.offsetY) / (mapState.tileSize * mapState.zoom);
    return { tileX: Math.floor(x), tileY: Math.floor(y) };
}

function handleCanvasMouseDown(e) {
    const { tileX, tileY } = getTileFromEvent(e);
    const clickedPlayer  = mapState.players.find(p => Math.floor(p.x) === tileX && Math.floor(p.y) === tileY);
    const clickedMonster = mapState.monsters.find(m => Math.floor(m.x) === tileX && Math.floor(m.y) === tileY);
    const entity = clickedPlayer || clickedMonster;
    if (entity) {
        dragState.isDragging = true;
        dragState.hasMoved   = false;
        dragState.dragElement = entity;
        dragState.dragType    = clickedPlayer ? 'player' : 'monster';
        dragState.startX = e.clientX;
        dragState.startY = e.clientY;
    }
}

function handleCanvasClick(e) {
    const { tileX, tileY } = getTileFromEvent(e);
    if (tileX < 0 || tileY < 0 || tileX >= mapState.width || tileY >= mapState.height) return;

    // Player/monster clicks are handled via mousedown/mouseup (drag + stats)
    const onPlayer  = mapState.players.find(p => Math.floor(p.x) === tileX && Math.floor(p.y) === tileY);
    const onMonster = mapState.monsters.find(m => Math.floor(m.x) === tileX && Math.floor(m.y) === tileY);
    if (onPlayer || onMonster) return;

    switch (uiState.selectedMode) {
        case 'terrain':
            if (mapState.terrain[tileY]) mapState.terrain[tileY][tileX] = uiState.selectedTerrain;
            break;
        case 'building':
            addBuilding(tileX, tileY);
            break;
        case 'player':
            addPlayer(tileX, tileY);
            break;
        case 'monster':
            addMonster(tileX, tileY);
            break;
        case 'decoration':
            addDecoration(tileX, tileY);
            break;
    }

    renderMap();
}

function handleCanvasMouseMove(e) {
    if (dragState.isDragging && dragState.dragElement) {
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;

        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragState.hasMoved = true;

        if (dragState.hasMoved) {
            dragState.dragElement.x += dx / (mapState.tileSize * mapState.zoom);
            dragState.dragElement.y += dy / (mapState.tileSize * mapState.zoom);
            dragState.dragElement.x = Math.max(0, Math.min(mapState.width - 1, dragState.dragElement.x));
            dragState.dragElement.y = Math.max(0, Math.min(mapState.height - 1, dragState.dragElement.y));
            dragState.startX = e.clientX;
            dragState.startY = e.clientY;
            renderMap();
        }
    }
    handleCanvasHover(e);
}

function handleCanvasMouseUp(e) {
    if (dragState.isDragging) {
        if (!dragState.hasMoved && dragState.dragElement) {
            showStats(dragState.dragElement, dragState.dragType);
        }
        dragState.isDragging  = false;
        dragState.hasMoved    = false;
        dragState.dragElement = null;
        dragState.dragType    = null;
        renderMap();
    }
}

function handleCanvasHover(e) {
    const canvas = document.getElementById('mapCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - mapState.offsetX) / (mapState.tileSize * mapState.zoom);
    const y = (e.clientY - rect.top - mapState.offsetY) / (mapState.tileSize * mapState.zoom);
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);

    if (tileX >= 0 && tileY >= 0 && tileX < mapState.width && tileY < mapState.height) {
        const coordsDisplay = document.getElementById('coordinatesDisplay');
        if (coordsDisplay) {
            const terrain = mapState.terrain[tileY]?.[tileX] || 'unknown';
            const terrainType = TerrainService.getTerrainType(terrain);
            coordsDisplay.textContent = `Tile (${tileX}, ${tileY}) - ${terrainType?.name || terrain}`;
        }
    }
}

function handleZoom(e) {
    e.preventDefault();
    const scrollDelta = e.deltaY > 0 ? -0.1 : 0.1;
    mapState.zoom = Math.max(0.5, Math.min(3, mapState.zoom + scrollDelta));
    renderMap();
}

function addBuilding(x, y) {
    const sizeKey  = uiState.selectedBuildingSize  || 'medium';
    const shapeKey = uiState.selectedBuildingShape || 'rect';
    const typeKey  = uiState.selectedBuildingType  || 'house';
    const size     = BuildingsService.BUILDING_SIZES[sizeKey];
    const mask     = BuildingsService.generateTileMask(size.widthTiles, size.heightTiles, shapeKey);

    const building = {
        id:          crypto.randomUUID(),
        mapId:       mapState.id,
        name:        typeKey.charAt(0).toUpperCase() + typeKey.slice(1).replace('_', ' '),
        type:        typeKey,
        x:           x,
        y:           y,
        widthTiles:  size.widthTiles,
        heightTiles: size.heightTiles,
        shape:       shapeKey,
        mask:        mask,
        createdAt:   new Date().toISOString()
    };

    mapState.buildings.push(building);
}

function addPlayer(x, y) {
    const player = {
        id: crypto.randomUUID(),
        name: 'New Player',
        x: x,
        y: y,
        hp: 20,
        maxHp: 20,
        items: []
    };
    mapState.players.push(player);
}

function addMonster(x, y) {
    const monster = {
        id: crypto.randomUUID(),
        name: 'New Monster',
        x: x,
        y: y,
        hp: 10,
        maxHp: 10
    };
    mapState.monsters.push(monster);
}

function addDecoration(x, y) {
    if (!mapState.decorations) mapState.decorations = [];
    const idx = mapState.decorations.findIndex(d => d.x === x && d.y === y);
    if (idx !== -1) {
        mapState.decorations.splice(idx, 1);
    } else {
        mapState.decorations.push({ id: crypto.randomUUID(), x, y, type: uiState.selectedDecoration });
    }
}

function showStats(entity, type) {
    const panel = document.getElementById('statsPanel');
    if (!panel) return;
    const icon = type === 'player' ? '👤' : '👹';
    const hpPct = Math.round((entity.hp / entity.maxHp) * 100);
    const hpColor = hpPct > 60 ? '#4caf50' : hpPct > 30 ? '#ff9800' : '#f44336';
    panel.innerHTML = `
        <div class="stats-header">
            <span>${icon} ${entity.name}</span>
            <button onclick="document.getElementById('statsPanel').style.display='none'">✕</button>
        </div>
        <div class="stat-row">
            <span class="stat-label">HP</span>
            <div class="hp-bar-wrap"><div class="hp-bar" style="width:${hpPct}%;background:${hpColor}"></div></div>
            <span>${entity.hp}/${entity.maxHp}</span>
        </div>
        <div class="stat-row"><span class="stat-label">Pozycja</span><span>(${Math.floor(entity.x)}, ${Math.floor(entity.y)})</span></div>
        ${entity.items?.length ? `<div class="stat-row"><span class="stat-label">Przedmioty</span><span>${entity.items.length}</span></div>` : ''}
        ${entity.attackBonus  !== undefined ? `<div class="stat-row"><span class="stat-label">Atak</span><span>+${entity.attackBonus}</span></div>` : ''}
        ${entity.armorClass   !== undefined ? `<div class="stat-row"><span class="stat-label">AC</span><span>${entity.armorClass}</span></div>` : ''}
        ${entity.speed        !== undefined ? `<div class="stat-row"><span class="stat-label">Szybkość</span><span>${entity.speed}</span></div>` : ''}
    `;
    panel.style.display = 'block';
}

function renderMap() {
    const canvas = document.getElementById('mapCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const tileSize = mapState.tileSize * mapState.zoom;

    // Clear canvas
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(mapState.offsetX, mapState.offsetY);

    // Draw terrain grid
    for (let y = 0; y < mapState.height; y++) {
        for (let x = 0; x < mapState.width; x++) {
            if (mapState.terrain[y]?.[x]) {
                const terrainType = mapState.terrain[y][x];
                const color = TerrainService.getTerrainColor(terrainType);
                ctx.fillStyle = color;
                ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);

                // Draw grid lines
                if (uiState.showGrid) {
                    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
                }
            }
        }
    }

    // Draw buildings
    mapState.buildings.forEach(building => {
        if (!building.mask) return;
        const wallColor = BuildingsService.BUILDING_COLORS[building.type] || '#8b4513';

        for (let dy = 0; dy < building.heightTiles; dy++) {
            for (let dx = 0; dx < building.widthTiles; dx++) {
                if (!building.mask[dy]?.[dx]) continue;
                const tx = (building.x + dx) * tileSize;
                const ty = (building.y + dy) * tileSize;

                ctx.globalAlpha = 0.8;
                ctx.fillStyle = wallColor;
                ctx.fillRect(tx, ty, tileSize, tileSize);
                ctx.globalAlpha = 1;

                ctx.strokeStyle = 'rgba(255,255,255,0.5)';
                ctx.lineWidth = 1;
                ctx.strokeRect(tx + 0.5, ty + 0.5, tileSize - 1, tileSize - 1);
            }
        }

        // Building type initial at center
        const bCx = (building.x + building.widthTiles  / 2) * tileSize;
        const bCy = (building.y + building.heightTiles / 2) * tileSize;
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.max(9, Math.floor(12 * mapState.zoom))}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(building.type.charAt(0).toUpperCase(), bCx, bCy);
        ctx.textBaseline = 'alphabetic';
    });

    // Draw decorations
    (mapState.decorations || []).forEach(dec => {
        const decType = BuildingsService.DECORATION_TYPES[dec.type];
        if (!decType) return;
        const tx = dec.x * tileSize;
        const ty = dec.y * tileSize;
        const pad = tileSize * 0.12;

        ctx.globalAlpha = 0.88;
        ctx.fillStyle = decType.color;
        ctx.fillRect(tx + pad, ty + pad, tileSize - pad * 2, tileSize - pad * 2);
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#fff';
        ctx.font = `${Math.max(8, Math.floor(tileSize * 0.42))}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(decType.symbol, tx + tileSize / 2, ty + tileSize / 2);
        ctx.textBaseline = 'alphabetic';
    });

    // Draw players with range indicators
    mapState.players.forEach(player => {
        ctx.fillStyle = '#4169e1';
        ctx.fillRect(player.x * tileSize, player.y * tileSize, tileSize, tileSize);
        
        // Draw attack range circle
        ctx.strokeStyle = 'rgba(65, 105, 225, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
            player.x * tileSize + tileSize / 2,
            player.y * tileSize + tileSize / 2,
            30 * mapState.zoom,
            0,
            Math.PI * 2
        );
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('P', player.x * tileSize + tileSize / 2, player.y * tileSize + tileSize / 2);
    });

    // Draw monsters with range indicators
    mapState.monsters.forEach(monster => {
        ctx.fillStyle = '#dc143c';
        ctx.fillRect(monster.x * tileSize, monster.y * tileSize, tileSize, tileSize);
        
        // Draw attack range circle
        ctx.strokeStyle = 'rgba(220, 20, 60, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
            monster.x * tileSize + tileSize / 2,
            monster.y * tileSize + tileSize / 2,
            25 * mapState.zoom,
            0,
            Math.PI * 2
        );
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('M', monster.x * tileSize + tileSize / 2, monster.y * tileSize + tileSize / 2);
    });

    ctx.restore();

    // Draw HUD
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, 300, 60);
    
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Zoom: ${(mapState.zoom * 100).toFixed(0)}%`, 10, 20);
    ctx.fillText(`Map: ${mapState.width}x${mapState.height} tiles`, 10, 40);
}

function newMap() {
    if (!confirm('Create new map? Unsaved changes will be lost.')) return;
    mapState = {
        id: crypto.randomUUID(),
        width: 50,
        height: 50,
        tileSize: 40,
        terrain: [],
        buildings: [],
        players: [],
        monsters: [],
        decorations: [],
        zoom: 1,
        offsetX: 0,
        offsetY: 0
    };
    generateDefaultTerrain();
    renderMap();
}

function saveMap() {
    const mapData = {
        ...mapState,
        timestamp: new Date().toISOString()
    };
    localStorage.setItem('dnd_current_map', JSON.stringify(mapData));
    alert('Map saved!');
}

function loadMap() {
    const saved = localStorage.getItem('dnd_current_map');
    if (saved) {
        const mapData = JSON.parse(saved);
        mapState = mapData;
        renderMap();
        alert('Map loaded!');
    } else {
        alert('No saved map found.');
    }
}

function loadMapFromStorage() {
    const saved = localStorage.getItem('dnd_current_map');
    if (saved) {
        const mapData = JSON.parse(saved);
        mapState = mapData;
        if (!mapState.decorations) mapState.decorations = [];
    } else {
        mapState.id = crypto.randomUUID();
    }
}

function exportMap() {
    const mapData = {
        version: '2.0',
        ...mapState,
        exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(mapData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `map-${mapState.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function updateToolbar() {
    document.querySelectorAll('.map-tool').forEach(btn => btn.classList.remove('active'));
    const activeBtn = {
        'terrain':    'btnDrawTerrain',
        'building':   'btnAddBuilding',
        'player':     'btnAddPlayer',
        'monster':    'btnAddMonster',
        'decoration': 'btnAddDecoration'
    }[uiState.selectedMode];
    document.getElementById(activeBtn)?.classList.add('active');

    const bOpts = document.getElementById('buildingOptions');
    if (bOpts) bOpts.style.display = uiState.selectedMode === 'building' ? 'flex' : 'none';
    const dPal = document.getElementById('decorationPalette');
    if (dPal) dPal.style.display = uiState.selectedMode === 'decoration' ? 'flex' : 'none';
}

function toggleConsole() {
    uiState.showConsole = !uiState.showConsole;
    const console = document.getElementById('mapConsole');
    if (console) {
        console.style.display = uiState.showConsole ? 'block' : 'none';
    }
}

function executeConsoleCommand() {
    const input = document.getElementById('consoleInput');
    if (!input) return;

    const command = input.value.trim();
    const output = document.getElementById('consoleOutput');

    if (!command) return;

    let result = 'Unknown command';

    // Parse commands
    const parts = command.split(' ');
    const cmd = parts[0].toLowerCase();

    if (cmd === 'help') {
        result = `Available commands:
- help: Show this help
- roll [dice]: Roll dice (e.g., roll d20, roll 2d6+1, roll k4 for d4)
- player hp [value]: Set first player HP
- player add [name]: Add new player
- monster hp [value]: Set first monster HP  
- monster add [name]: Add new monster
- list players: Show all players
- list monsters: Show all monsters
- clear: Clear console`;
    } else if (cmd === 'roll') {
        result = rollDice(parts.slice(1).join(' '));
    } else if (cmd === 'player') {
        if (parts[1] === 'hp') {
            const value = parseInt(parts[2]);
            if (mapState.players.length > 0) {
                mapState.players[0].hp = value;
                mapState.players[0].maxHp = Math.max(mapState.players[0].maxHp, value);
                result = `${mapState.players[0].name} HP set to ${value}/${mapState.players[0].maxHp}`;
            } else {
                result = 'No players on map';
            }
        } else if (parts[1] === 'add') {
            const name = parts.slice(2).join(' ') || 'Player';
            addPlayer(0, 0);
            mapState.players[mapState.players.length - 1].name = name;
            result = `Added player: ${name}`;
        } else if (parts[1] === 'heal') {
            const value = parseInt(parts[2]) || 0;
            if (mapState.players.length > 0) {
                mapState.players[0].hp = Math.min(mapState.players[0].maxHp, mapState.players[0].hp + value);
                result = `${mapState.players[0].name} healed by ${value}. Current HP: ${mapState.players[0].hp}/${mapState.players[0].maxHp}`;
            }
        } else if (parts[1] === 'damage') {
            const value = parseInt(parts[2]) || 0;
            if (mapState.players.length > 0) {
                mapState.players[0].hp = Math.max(0, mapState.players[0].hp - value);
                result = `${mapState.players[0].name} took ${value} damage. Current HP: ${mapState.players[0].hp}/${mapState.players[0].maxHp}`;
            }
        }
    } else if (cmd === 'monster') {
        if (parts[1] === 'hp') {
            const value = parseInt(parts[2]);
            if (mapState.monsters.length > 0) {
                mapState.monsters[0].hp = value;
                mapState.monsters[0].maxHp = Math.max(mapState.monsters[0].maxHp, value);
                result = `${mapState.monsters[0].name} HP set to ${value}/${mapState.monsters[0].maxHp}`;
            } else {
                result = 'No monsters on map';
            }
        } else if (parts[1] === 'add') {
            const name = parts.slice(2).join(' ') || 'Monster';
            addMonster(0, 0);
            mapState.monsters[mapState.monsters.length - 1].name = name;
            result = `Added monster: ${name}`;
        }
    } else if (cmd === 'list') {
        if (parts[1] === 'players') {
            if (mapState.players.length === 0) {
                result = 'No players on map';
            } else {
                result = 'Players:\\n' + mapState.players.map((p, i) => `  ${i+1}. ${p.name} (HP: ${p.hp}/${p.maxHp})`).join('\\n');
            }
        } else if (parts[1] === 'monsters') {
            if (mapState.monsters.length === 0) {
                result = 'No monsters on map';
            } else {
                result = 'Monsters:\\n' + mapState.monsters.map((m, i) => `  ${i+1}. ${m.name} (HP: ${m.hp}/${m.maxHp})`).join('\\n');
            }
        }
    } else if (cmd === 'clear') {
        output.innerHTML = '';
        input.value = '';
        return;
    }

    if (output) {
        const line = document.createElement('div');
        line.textContent = `> ${command}`;
        output.appendChild(line);

        const resultLine = document.createElement('div');
        resultLine.style.color = '#90ee90';
        resultLine.textContent = result;
        output.appendChild(resultLine);

        output.scrollTop = output.scrollHeight;
    }

    input.value = '';
    renderMap();
}

function rollDice(diceStr) {
    // Support both d20 and k20 format (Polish 'k' = dice)
    const normalized = diceStr.replace(/^k/i, 'd').toLowerCase();
    const diceRegex = /^(\d+)?d(\d+)([\+\-]\d+)?$/;
    const match = normalized.match(diceRegex);

    if (!match) return `Invalid dice format. Use: d20, 2d6, k8+2, 1d6-1, etc.`;

    const count = parseInt(match[1]) || 1;
    const sides = parseInt(match[2]);
    const modifier = match[3] ? parseInt(match[3]) : 0;

    let total = 0;
    const rolls = [];

    for (let i = 0; i < count; i++) {
        const roll = Math.floor(Math.random() * sides) + 1;
        rolls.push(roll);
        total += roll;
    }

    total += modifier;

    const modStr = modifier >= 0 ? `+${modifier}` : `${modifier}`;
    return `${diceStr}: [${rolls.join(', ')}] ${modStr === '+0' ? '' : modStr} = ${total}`;
}
