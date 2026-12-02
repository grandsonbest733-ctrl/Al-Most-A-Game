// 1. Scene, Camera, Renderer Setup
const canvas = document.getElementById('webglCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a1a);

const width = canvas.clientWidth || 600;
const height = canvas.clientHeight || 380;

const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setSize(width, height, false);

window.addEventListener('resize', () => {
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 380;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
});

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);

// Web Audio API Sound & Explosion Synthesizer
let audioCtx = null;
function playCrashSound(isExplosion = false) {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const duration = isExplosion ? 1.2 : 0.15;
        const bufferSize = audioCtx.sampleRate * duration;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
       
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isExplosion ? 200 : 400, audioCtx.currentTime);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(isExplosion ? 1.0 : 0.8, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        noise.start();
    } catch (e) {}
}

// 2. Build Arena
const arenaGroup = new THREE.Group();
scene.add(arenaGroup);
const arenaRadius = 20;

const floorGeo = new THREE.CylinderGeometry(arenaRadius, arenaRadius, 0.2, 32);
const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.8 });
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.position.y = -0.1;
arenaGroup.add(floorMesh);

const wallGeo = new THREE.CylinderGeometry(arenaRadius, arenaRadius, 3.0, 32, 1, true);
const wallMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.9, side: THREE.DoubleSide });
const wallMesh = new THREE.Mesh(wallGeo, wallMat);
wallMesh.position.y = 1.4;
arenaGroup.add(wallMesh);

// Helper to build distinct 3D vehicle shapes
function createVehicleMesh(primaryColor, style) {
    const group = new THREE.Group();
    let bodyW = 2.1, bodyH = 1.2, bodyL = 4.3, bodyY = 1.0;
    let cabinW = 1.85, cabinH = 0.95, cabinL = 2.2, cabinY = 1.85, cabinZ = -0.1;
    let wheelR = 0.44, wheelW = 0.46, wheelX = 1.15, wheelZ = 1.35;

    if (style === 'sedan') {
        bodyW = 1.9; bodyH = 0.9; bodyL = 4.2; bodyY = 0.85;
        cabinW = 1.65; cabinH = 0.78; cabinL = 2.0; cabinY = 1.52; cabinZ = -0.1;
        wheelR = 0.38; wheelW = 0.4; wheelX = 1.0; wheelZ = 1.3;
    } else if (style === 'compact') {
        bodyW = 1.75; bodyH = 0.88; bodyL = 3.7; bodyY = 0.8;
        cabinW = 1.55; cabinH = 0.82; cabinL = 1.85; cabinY = 1.48; cabinZ = -0.15;
        wheelR = 0.35; wheelW = 0.36; wheelX = 0.92; wheelZ = 1.15;
    } else if (style === 'classic_sedan') {
        bodyW = 2.05; bodyH = 1.05; bodyL = 4.8; bodyY = 0.92;
        cabinW = 1.75; cabinH = 0.85; cabinL = 2.2; cabinY = 1.68; cabinZ = -0.1;
        wheelR = 0.4; wheelW = 0.42; wheelX = 1.08; wheelZ = 1.55;
    } else if (style === 'truck_heavy') {
        bodyW = 2.45; bodyH = 1.5; bodyL = 5.0; bodyY = 1.25;
        cabinW = 2.2; cabinH = 1.15; cabinL = 2.2; cabinY = 2.22; cabinZ = 0.35;
        wheelR = 0.56; wheelW = 0.6; wheelX = 1.38; wheelZ = 1.65;
    } else if (style === 'cyber') {
        bodyW = 2.35; bodyH = 1.25; bodyL = 4.8; bodyY = 1.1;
        cabinW = 2.0; cabinH = 0.95; cabinL = 2.5; cabinY = 1.95; cabinZ = 0.1;
        wheelR = 0.5; wheelW = 0.52; wheelX = 1.28; wheelZ = 1.55;
    } else if (style === 'truck') {
        bodyW = 2.3; bodyH = 1.38; bodyL = 4.65; bodyY = 1.12;
        cabinW = 2.05; cabinH = 1.08; cabinL = 2.2; cabinY = 2.0; cabinZ = 0.3;
        wheelR = 0.5; wheelW = 0.52; wheelX = 1.26; wheelZ = 1.5;
    }

    const bodyGeo = new THREE.BoxGeometry(bodyW, bodyH, bodyL);
    const bodyMat = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.4, metalness: 0.35 });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = bodyY;
    group.add(bodyMesh);

    const cabinGeo = new THREE.BoxGeometry(cabinW, cabinH, cabinL);
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.25 });
    const cabinMesh = new THREE.Mesh(cabinGeo, cabinMat);
    cabinMesh.position.set(0, cabinY, cabinZ);
    group.add(cabinMesh);

    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    [
        [-wheelX, wheelR, wheelZ],
        [wheelX, wheelR, wheelZ],
        [-wheelX, wheelR, -wheelZ],
        [wheelX, wheelR, -wheelZ]
    ].forEach(pos => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(...pos);
        group.add(wheel);
    });

    scene.add(group);
    return { group, bodyMat, cabinMat };
}// 10 Vehicles: Speed & Durability judged around 10 = Average
const vehicleTypes = {
    yukon: {
        name: "2001 GMC Yukon",
        speedRating: 10,
        durabilityRating: 11,
        maxSpeed: 0.35,
        acceleration: 0.01,
        turnSpeed: 0.04,
        damageMultiplier: 0.95,
        color: 0x4a525a,
        style: 'suv'
    },
    camry: {
        name: "2013 Toyota Camry",
        speedRating: 12,
        durabilityRating: 7,
        maxSpeed: 0.41,
        acceleration: 0.0125,
        turnSpeed: 0.048,
        damageMultiplier: 1.35,
        color: 0x2980b9,
        style: 'sedan'
    },
    ram: {
        name: "2012 Dodge Ram",
        speedRating: 9,
        durabilityRating: 14,
        maxSpeed: 0.32,
        acceleration: 0.0092,
        turnSpeed: 0.036,
        damageMultiplier: 0.72,
        color: 0x27ae60,
        style: 'truck'
    },
    bronco: {
        name: "2026 Ford Bronco",
        speedRating: 11,
        durabilityRating: 11,
        maxSpeed: 0.38,
        acceleration: 0.0115,
        turnSpeed: 0.044,
        damageMultiplier: 0.92,
        color: 0xd35400,
        style: 'suv'
    },
    f150: {
        name: "2025 Ford F-150",
        speedRating: 12,
        durabilityRating: 12,
        maxSpeed: 0.40,
        acceleration: 0.012,
        turnSpeed: 0.04,
        damageMultiplier: 0.85,
        color: 0x34495e,
        style: 'truck'
    },
    f350: {
        name: "2006 Ford F-350 6.0 Powerstroke",
        speedRating: 8,
        durabilityRating: 16,
        maxSpeed: 0.29,
        acceleration: 0.0085,
        turnSpeed: 0.032,
        damageMultiplier: 0.62,
        color: 0x7f8c8d,
        style: 'truck_heavy'
    },
    silverado: {
        name: "2015 Chevrolet Silverado Z71",
        speedRating: 10,
        durabilityRating: 13,
        maxSpeed: 0.35,
        acceleration: 0.0105,
        turnSpeed: 0.039,
        damageMultiplier: 0.78,
        color: 0x1f618d,
        style: 'truck'
    },
    cybertruck: {
        name: "2024 Tesla Cybertruck",
        speedRating: 15,
        durabilityRating: 15,
        maxSpeed: 0.48,
        acceleration: 0.016,
        turnSpeed: 0.045,
        damageMultiplier: 0.68,
        color: 0xbdc3c7,
        style: 'cyber'
    },
    towncar: {
        name: "1987 Lincoln Town Car",
        speedRating: 7,
        durabilityRating: 12,
        maxSpeed: 0.27,
        acceleration: 0.008,
        turnSpeed: 0.034,
        damageMultiplier: 0.86,
        color: 0x8e44ad,
        style: 'classic_sedan'
    },
    focus: {
        name: "2007 Ford Focus",
        speedRating: 11,
        durabilityRating: 5,
        maxSpeed: 0.38,
        acceleration: 0.012,
        turnSpeed: 0.052,
        damageMultiplier: 1.65,
        color: 0xf39c12,
        style: 'compact'
    }
};let gameMode = 'normal';
let playerVehicleType = 'yukon';
let aiVehicleType = 'camry';

let playerCar = null;
let aiCar = null;

const playerHealth = { engine: 100, body: 100, fl: 100, fr: 100, rl: 100, rr: 100 };
const aiHealth = { engine: 100, body: 100, fl: 100, fr: 100, rl: 100, rr: 100 };

let gameStarted = false;
let countdownActive = false;
let isGameOver = false;

const playerState = {
    x: -6, z: 0, y: 5.0, velocityY: 0, angle: 0, speed: 0,
    maxSpeed: 0.35, acceleration: 0.01, friction: 0.96, turnSpeed: 0.04, damageMultiplier: 1.0
};

const aiState = {
    x: 6, z: 0, y: 5.0, velocityY: 0, angle: Math.PI, speed: 0,
    maxSpeed: 0.33, acceleration: 0.01, friction: 0.96, turnSpeed: 0.04, damageMultiplier: 1.0
};

function updateVehicleStatBars(vehKey) {
    const conf = vehicleTypes[vehKey] || vehicleTypes.yukon;
    const speedNum = conf.speedRating;
    const durNum = conf.durabilityRating;

    document.getElementById('speedStatNum').innerText = speedNum;
    document.getElementById('durabilityStatNum').innerText = durNum;

    const speedPct = Math.max(8, Math.min(100, (speedNum / 20) * 100));
    const durPct = Math.max(8, Math.min(100, (durNum / 20) * 100));

    const speedFill = document.getElementById('speedBarFill');
    const durFill = document.getElementById('durabilityBarFill');

    speedFill.style.width = speedPct + '%';
    speedFill.style.backgroundColor = speedNum >= 11 ? '#2ecc71' : (speedNum === 10 ? '#3498db' : '#e67e22');

    durFill.style.width = durPct + '%';
    durFill.style.backgroundColor = durNum >= 11 ? '#2ecc71' : (durNum === 10 ? '#3498db' : '#e74c3c');
}

function updateModeDescription(mode) {
    const desc = document.getElementById('modeDesc');
    if (mode === 'duel') {
        desc.innerText = "Duel Mode: You and the AI both drive your selected vehicle.";
    } else {
        desc.innerText = "Normal Mode: Pick your ride and face a random opponent.";
    }
}

function initMatch(pType, mode = 'normal') {
    playerVehicleType = pType;
    gameMode = mode;

    const keysArr = Object.keys(vehicleTypes);
    if (gameMode === 'duel') {
        aiVehicleType = playerVehicleType;
    } else {
        const availableAI = keysArr.filter(k => k !== playerVehicleType);
        aiVehicleType = availableAI[Math.floor(Math.random() * availableAI.length)] || playerVehicleType;
    }

    const pConf = vehicleTypes[playerVehicleType];
    const aiConf = vehicleTypes[aiVehicleType];

    document.getElementById('playerMatchupText').innerText = `YOU: ${pConf.name}`;
    document.getElementById('aiMatchupText').innerText = `AI: ${aiConf.name}`;

    if (playerCar) scene.remove(playerCar.group);
    if (aiCar) scene.remove(aiCar.group);

    playerCar = createVehicleMesh(pConf.color, pConf.style);
    const aiColor = gameMode === 'duel' ? 0x8b0000 : (aiConf.color === 0x8b0000 ? 0xc0392b : aiConf.color);
    aiCar = createVehicleMesh(aiColor, aiConf.style);

    playerState.maxSpeed = pConf.maxSpeed;
    playerState.acceleration = pConf.acceleration;
    playerState.turnSpeed = pConf.turnSpeed;
    playerState.damageMultiplier = pConf.damageMultiplier;

    aiState.maxSpeed = aiConf.maxSpeed;
    aiState.acceleration = aiConf.acceleration;
    aiState.turnSpeed = aiConf.turnSpeed;
    aiState.damageMultiplier = aiConf.damageMultiplier;

    for (let part in playerHealth) playerHealth[part] = 100;
    for (let part in aiHealth) aiHealth[part] = 100;
    updateHealthUI();

    playerState.x = -6; playerState.z = 0; playerState.y = 5.0; playerState.velocityY = 0; playerState.angle = 0; playerState.speed = 0;
    aiState.x = 6; aiState.z = 0; aiState.y = 5.0; aiState.velocityY = 0; aiState.angle = Math.PI; aiState.speed = 0;
}

function updateHealthUI() {
    for (let part in playerHealth) {
        let hp = Math.max(0, playerHealth[part]);
        const elem = document.getElementById(`hud-${part}`);
        if (!elem) continue;

        if (hp > 65) {
            elem.style.backgroundColor = '#ffffff';
            elem.style.color = '#000';
        } else if (hp > 55) {
            elem.style.backgroundColor = '#f1c40f';
            elem.style.color = '#000';
        } else if (hp > 45) {
            elem.style.backgroundColor = '#e67e22';
            elem.style.color = '#fff';
        } else if (hp > 12) {
            elem.style.backgroundColor = '#e74c3c';
            elem.style.color = '#fff';
        } else {
            elem.style.backgroundColor = '#111111';
            elem.style.color = '#444';
        }
    }
}

const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

const wheelContainer = document.getElementById('wheelContainer');
const wheelKnob = document.getElementById('wheelKnob');
let joystickInput = { x: 0, y: 0, active: false };

function handleTouchMove(clientX, clientY) {
    const rect = wheelContainer.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
   
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);
    const maxDist = 35;

    if (distance > maxDist) {
        dx = (dx / distance) * maxDist;
        dy = (dy / distance) * maxDist;
    }

    wheelKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joystickInput.x = dx / maxDist;
    joystickInput.y = dy / maxDist;
    joystickInput.active = true;
}

function resetJoystick() {
    wheelKnob.style.transform = `translate(0px, 0px)`;
    joystickInput.x = 0;
    joystickInput.y = 0;
    joystickInput.active = false;
}

wheelContainer.addEventListener('pointerdown', e => {
    e.preventDefault();
    handleTouchMove(e.clientX, e.clientY);
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
});
window.addEventListener('pointermove', e => { if (joystickInput.active) handleTouchMove(e.clientX, e.clientY); });
window.addEventListener('pointerup', () => resetJoystick());

const vehSelectElem = document.getElementById('vehicleSelect');
if (vehSelectElem) {
    vehSelectElem.addEventListener('change', (e) => {
        updateVehicleStatBars(e.target.value);
    });
}

const modeSelectElem = document.getElementById('modeSelect');
if (modeSelectElem) {
    modeSelectElem.addEventListener('change', (e) => {
        updateModeDescription(e.target.value);
    });
}// Start Button & Countdown Sequence
const startBtn = document.getElementById('startButton');
if (startBtn) {
    startBtn.addEventListener('click', () => {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
       
        const vehicleSelectElem = document.getElementById('vehicleSelect');
        const modeSelectElem = document.getElementById('modeSelect');
        const selectedVeh = vehicleSelectElem ? vehicleSelectElem.value : 'yukon';
        const selectedMode = modeSelectElem ? modeSelectElem.value : 'normal';
        initMatch(selectedVeh, selectedMode);

        document.getElementById('startScreen').style.display = 'none';
       
        window.dispatchEvent(new Event('resize'));

        const cdScreen = document.getElementById('countdownScreen');
        cdScreen.style.display = 'block';
        countdownActive = true;

        let count = 5;
        cdScreen.innerText = count;

        let cdInterval = setInterval(() => {
            count--;
            if (count > 0) {
                cdScreen.innerText = count;
            } else if (count === 0) {
                cdScreen.innerText = "GO!";
            } else {
                clearInterval(cdInterval);
                cdScreen.style.display = 'none';
                countdownActive = false;
                gameStarted = true;
            }
        }, 1000);
    });
}

// Home Screen Reset Function
document.getElementById('homeButton').addEventListener('click', () => {
    isGameOver = false;
    gameStarted = false;

    document.getElementById('resultScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';
    document.getElementById('ui').innerText = "Destroy the AI opponent before it wrecks you!";
});

function updateCarPhysics(state, health, isAI) {
    let wheelHealthFactor = (health.fl + health.fr + health.rl + health.rr) / 400;
    let engineHealthFactor = health.engine / 100;

    let currentAccel = state.acceleration * engineHealthFactor;
    let currentTurn = state.turnSpeed * wheelHealthFactor;

    if (!isAI) {
        let throttleInput = 0;
        let steerInput = 0;

        if (keys['ArrowUp'] || keys['KeyW']) throttleInput -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) throttleInput += 1;
        if (keys['ArrowLeft'] || keys['KeyA']) steerInput -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) steerInput += 1;

        if (joystickInput.active) {
            throttleInput = joystickInput.y;
            steerInput = joystickInput.x;
        }

        if (throttleInput < -0.1) state.speed += currentAccel;
        else if (throttleInput > 0.1) state.speed -= currentAccel;

        if (Math.abs(steerInput) > 0.1) {
            state.angle -= currentTurn * steerInput * (Math.abs(state.speed) / state.maxSpeed || 0.3);
        }
    } else {
        const dx = playerState.x - state.x;
        const dz = playerState.z - state.z;
        const targetAngle = Math.atan2(dx, dz);
       
        let angleDiff = targetAngle - state.angle;
        angleDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff));

        const playerSpeedMag = Math.abs(playerState.speed);
        const distToPlayer = Math.hypot(dx, dz);
        if (playerSpeedMag > 0.15 && distToPlayer < 7.0) {
            state.angle -= currentTurn * (angleDiff > 0 ? 1.5 : -1.5);
        } else {
            state.angle += Math.max(-currentTurn, Math.min(currentTurn, angleDiff));
        }

        state.speed += currentAccel * 0.8;
    }

    state.speed *= state.friction;
    state.speed = Math.max(-state.maxSpeed / 2, Math.min(state.maxSpeed, state.speed));

    state.x += Math.sin(state.angle) * state.speed;
    state.z += Math.cos(state.angle) * state.speed;

    const groundHeight = 0.0;
    if (state.y > groundHeight) {
        state.velocityY -= 0.02;
    } else {
        state.y = groundHeight;
        state.velocityY = 0;
    }
    state.y += state.velocityY;

    const distFromCenter = Math.hypot(state.x, state.z);
    const wallLimit = arenaRadius - 1.8;

    if (distFromCenter > wallLimit) {
        let impactVelocity = Math.abs(state.speed);
        if (impactVelocity > 0.04) {
            playCrashSound(false);
            let kineticForce = Math.round(impactVelocity * impactVelocity * 350 * state.damageMultiplier);
           
            health.engine -= kineticForce * 0.5;
            health.body -= kineticForce * 0.4;
            health.fl -= kineticForce * 0.2;
            health.fr -= kineticForce * 0.2;

            if (!isAI) updateHealthUI();
        }

        const hitAngle = Math.atan2(state.x, state.z);
        state.x = Math.sin(hitAngle) * wallLimit;
        state.z = Math.cos(hitAngle) * wallLimit;
        state.speed = -state.speed * 0.3;
    }
}

function checkCarVsCarCollision() {
    const dx = aiState.x - playerState.x;
    const dz = aiState.z - playerState.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 2.2) {
        playCrashSound(false);
       
        let relativeSpeed = Math.abs(playerState.speed - aiState.speed) + 0.15;
        let baseForce = relativeSpeed * relativeSpeed * 500;

        let playerDamage = Math.round(baseForce * playerState.damageMultiplier);
        let aiDamage = Math.round(baseForce * aiState.damageMultiplier);

        playerHealth.body -= playerDamage * 0.6;
        playerHealth.engine -= playerDamage * 0.4;
        aiHealth.body -= aiDamage * 0.6;
        aiHealth.engine -= aiDamage * 0.4;

        updateHealthUI();

        const collisionAngle = Math.atan2(dx, dz);
        playerState.x -= Math.sin(collisionAngle) * 0.5;
        playerState.z -= Math.cos(collisionAngle) * 0.5;
        aiState.x += Math.sin(collisionAngle) * 0.5;
        aiState.z += Math.cos(collisionAngle) * 0.5;

        playerState.speed = -playerState.speed * 0.4;
        aiState.speed = -aiState.speed * 0.4;
    }
}

function updateGame() {
    if (playerCar && aiCar) {
        playerCar.group.position.set(playerState.x, playerState.y, playerState.z);
        playerCar.group.rotation.y = playerState.angle;
        aiCar.group.position.set(aiState.x, aiState.y, aiState.z);
        aiCar.group.rotation.y = aiState.angle;
    }

    const camDist = 9;
    const camHeight = 4.5;
    camera.position.x = playerState.x - Math.sin(playerState.angle) * camDist;
    camera.position.z = playerState.z - Math.cos(playerState.angle) * camDist;
    camera.position.y = playerState.y + camHeight;
    camera.lookAt(playerState.x, playerState.y + 1.0, playerState.z);

    const groundHeight = 0.0;
    if (playerState.y > groundHeight) { playerState.y -= 0.02; }
    if (aiState.y > groundHeight) { aiState.y -= 0.02; }

    if (!gameStarted || isGameOver) return;

    updateCarPhysics(playerState, playerHealth, false);
    updateCarPhysics(aiState, aiHealth, true);
    checkCarVsCarCollision();

    let playerAvgHP = (playerHealth.engine + playerHealth.body + playerHealth.fl + playerHealth.fr + playerHealth.rl + playerHealth.rr) / 6;
    let aiAvgHP = (aiHealth.engine + aiHealth.body + aiHealth.fl + aiHealth.fr + aiHealth.rl + aiHealth.rr) / 6;

    let aiDead = aiAvgHP <= 10 || aiHealth.engine <= 0 || aiHealth.body <= 0;
    let playerDead = playerAvgHP <= 10 || playerHealth.engine <= 0 || playerHealth.body <= 0;

    if (aiDead && !playerDead) {
        isGameOver = true;
        playCrashSound(true);
        aiCar.bodyMat.color.setHex(0x111111);
        aiCar.cabinMat.color.setHex(0x111111);
        document.getElementById('resultText').innerText = "VICTORY!\nYou destroyed the opponent AI!";
        document.getElementById('resultScreen').style.display = 'flex';
        return;
    }

    if (playerDead && !aiDead) {
        isGameOver = true;
        playCrashSound(true);
        playerCar.bodyMat.color.setHex(0x111111);
        playerCar.cabinMat.color.setHex(0x111111);
        document.getElementById('resultText').innerText = "DEFEAT!\nYour vehicle was totaled.";
        document.getElementById('resultScreen').style.display = 'flex';
        return;
    }

    if (playerDead && aiDead) {
        isGameOver = true;
        playCrashSound(true);
        playerCar.bodyMat.color.setHex(0x111111);
        playerCar.cabinMat.color.setHex(0x111111);
        aiCar.bodyMat.color.setHex(0x111111);
        aiCar.cabinMat.color.setHex(0x111111);
        document.getElementById('resultText').innerText = "DRAW!\nBoth vehicles totaled simultaneously.";
        document.getElementById('resultScreen').style.display = 'flex';
        return;
    }
}

function animate() {
    requestAnimationFrame(animate);
    updateGame();
    renderer.render(scene, camera);
}

// Initialize default layout preview on home screen
updateVehicleStatBars('yukon');
updateModeDescription('normal');
initMatch('yukon', 'normal');
updateHealthUI();
animate();
