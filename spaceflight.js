import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ==========================================
// SCENE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040b);
scene.fog = new THREE.FogExp2(0x02040b, 0.000015);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    200000
);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

document.body.appendChild(renderer.domElement);

// ==========================================
// LIGHTING
// ==========================================

const ambient = new THREE.AmbientLight(0x7188aa, 0.5);
scene.add(ambient);

const sunLight = new THREE.PointLight(0xffffff, 3, 100000);
scene.add(sunLight);

// ==========================================
// STARS
// ==========================================

const starGeometry = new THREE.BufferGeometry();
const starPositions = [];

for (let i = 0; i < 12000; i++) {
    starPositions.push(
        (Math.random() - 0.5) * 100000,
        (Math.random() - 0.5) * 100000,
        (Math.random() - 0.5) * 100000
    );
}

starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
);

const starMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 2,
    sizeAttenuation: true
});

const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);

// ==========================================
// NEBULAE
// ==========================================

function createNebula(position, color, size) {
    const geometry = new THREE.SphereGeometry(size, 24, 24);

    const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.045,
        side: THREE.BackSide
    });

    const cloud = new THREE.Mesh(geometry, material);
    cloud.position.copy(position);
    scene.add(cloud);
}

createNebula(new THREE.Vector3(8000, 3000, -12000), 0x3c42ff, 5000);
createNebula(new THREE.Vector3(-12000, -5000, -18000), 0x9d32ff, 6500);
createNebula(new THREE.Vector3(15000, 6000, 10000), 0xff4e8a, 4500);

// ==========================================
// TEXTURE GENERATOR
// ==========================================

function makeCanvasTexture(draw, width = 1024, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    draw(ctx, width, height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    return texture;
}

function seededRandom(seed) {
    let value = seed >>> 0;

    return () => {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 4294967296;
    };
}

// ==========================================
// SUN — PROCEDURAL SURFACE + GLOW
// ==========================================

const sunTexture = makeCanvasTexture((ctx, w, h) => {
    const rand = seededRandom(7);

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#ffb52f');
    gradient.addColorStop(0.45, '#fff0a0');
    gradient.addColorStop(1, '#e85b16');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 1700; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 2 + rand() * 15;

        ctx.beginPath();

        ctx.fillStyle = rand() > 0.5
            ? 'rgba(255,255,220,0.18)'
            : 'rgba(180,45,0,0.12)';

        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
}, 1024, 512);

const sunGeometry = new THREE.SphereGeometry(1800, 96, 96);

const sunMaterial = new THREE.MeshBasicMaterial({
    map: sunTexture
});

const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.position.set(0, 0, -12000);
scene.add(sun);

sunLight.position.copy(sun.position);

// Sun glow
const glowGeometry = new THREE.SphereGeometry(2150, 64, 64);

const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff8b20,
    transparent: true,
    opacity: 0.13,
    side: THREE.BackSide,
    depthWrite: false
});

const sunGlow = new THREE.Mesh(glowGeometry, glowMaterial);
sunGlow.position.copy(sun.position);
scene.add(sunGlow);

// Outer halo
const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeCanvasTexture((ctx, w, h) => {
        const g = ctx.createRadialGradient(
            w / 2, h / 2, 5,
            w / 2, h / 2, w / 2
        );

        g.addColorStop(0, 'rgba(255,210,100,0.32)');
        g.addColorStop(0.35, 'rgba(255,130,35,0.13)');
        g.addColorStop(1, 'rgba(255,100,20,0)');

        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    }, 512, 512),

    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
}));

halo.position.copy(sun.position);
halo.scale.set(9000, 9000, 1);
scene.add(halo);

// ==========================================
// PLANETS — PROCEDURAL TEXTURES
// ==========================================

const planets = [];

// ==========================================
// EARTH TEXTURE
// ==========================================

function createEarthTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const rand = seededRandom(21);

        const ocean = ctx.createLinearGradient(0, 0, 0, h);

        ocean.addColorStop(0, '#073b78');
        ocean.addColorStop(0.5, '#087fc0');
        ocean.addColorStop(1, '#062d65');

        ctx.fillStyle = ocean;
        ctx.fillRect(0, 0, w, h);

        // Ocean currents
        for (let i = 0; i < 500; i++) {
            const x = rand() * w;
            const y = rand() * h;

            ctx.beginPath();

            ctx.strokeStyle =
                `rgba(90,190,230,${0.025 + rand() * 0.045})`;

            ctx.lineWidth = 1 + rand() * 4;

            ctx.ellipse(
                x,
                y,
                8 + rand() * 35,
                2 + rand() * 8,
                rand() * 3,
                0,
                Math.PI * 2
            );

            ctx.stroke();
        }

        // Continents
        const continents = [
            [0.18, 0.34, 0.105, 0.20],
            [0.27, 0.66, 0.055, 0.16],
            [0.49, 0.34, 0.075, 0.12],
            [0.53, 0.62, 0.045, 0.19],
            [0.72, 0.35, 0.12, 0.20],
            [0.82, 0.68, 0.06, 0.11],
            [0.93, 0.38, 0.045, 0.12],
            [0.06, 0.72, 0.05, 0.09]
        ];

        continents.forEach(([cx, cy, rx, ry]) => {
            const points = [];
            const count = 45;

            for (let i = 0; i < count; i++) {
                const a = i / count * Math.PI * 2;
                const wobble = 0.72 + rand() * 0.55;

                points.push([
                    (cx + Math.cos(a) * rx * wobble) * w,
                    (cy + Math.sin(a) * ry * wobble) * h
                ]);
            }

            ctx.beginPath();

            points.forEach(([x, y], i) => {
                if (i) ctx.lineTo(x, y);
                else ctx.moveTo(x, y);
            });

            ctx.closePath();

            const land = ctx.createLinearGradient(
                0,
                cy * h - ry * h,
                0,
                cy * h + ry * h
            );

            land.addColorStop(0, '#8caa65');
            land.addColorStop(0.55, '#477d45');
            land.addColorStop(1, '#b2a477');

            ctx.fillStyle = land;
            ctx.fill();

            ctx.strokeStyle = 'rgba(190,210,140,0.3)';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Terrain details
            for (let j = 0; j < 90; j++) {
                const x = cx * w + (rand() - 0.5) * rx * w * 1.5;
                const y = cy * h + (rand() - 0.5) * ry * h * 1.5;

                ctx.fillStyle = rand() > 0.5
                    ? 'rgba(210,200,150,0.22)'
                    : 'rgba(20,65,35,0.2)';

                ctx.beginPath();
                ctx.arc(x, y, 2 + rand() * 7, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Polar ice
        ctx.fillStyle = 'rgba(220,242,245,0.88)';
        ctx.fillRect(0, 0, w, h * 0.055);
        ctx.fillRect(0, h * 0.945, w, h * 0.055);
    });
}

// ==========================================
// EARTH CLOUD TEXTURE
// ==========================================

function createCloudTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const rand = seededRandom(44);

        ctx.clearRect(0, 0, w, h);

        for (let i = 0; i < 850; i++) {
            const x = rand() * w;
            const y = rand() * h;

            const rx = 12 + rand() * 48;
            const ry = 4 + rand() * 17;

            const g = ctx.createRadialGradient(
                x, y, 1,
                x, y, rx
            );

            g.addColorStop(
                0,
                `rgba(255,255,255,${0.18 + rand() * 0.28})`
            );

            g.addColorStop(1, 'rgba(255,255,255,0)');

            ctx.fillStyle = g;
            ctx.beginPath();

            ctx.ellipse(
                x,
                y,
                rx,
                ry,
                rand() * 0.4,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }
    });
}

// ==========================================
// MARS TEXTURE
// ==========================================

function createMarsTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const rand = seededRandom(62);

        const base = ctx.createLinearGradient(0, 0, 0, h);

        base.addColorStop(0, '#7d3020');
        base.addColorStop(0.5, '#c5683d');
        base.addColorStop(1, '#69291f');

        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);

        // Surface details
        for (let i = 0; i < 4500; i++) {
            const x = rand() * w;
            const y = rand() * h;
            const r = 1 + rand() * 9;

            ctx.fillStyle = rand() > 0.5
                ? 'rgba(255,180,110,0.12)'
                : 'rgba(45,12,10,0.16)';

            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Craters
        for (let i = 0; i < 95; i++) {
            const x = rand() * w;
            const y = rand() * h;
            const r = 5 + rand() * 30;

            const g = ctx.createRadialGradient(
                x - r * 0.25,
                y - r * 0.25,
                r * 0.1,
                x,
                y,
                r
            );

            g.addColorStop(0, 'rgba(65,22,16,0.42)');
            g.addColorStop(0.65, 'rgba(95,35,24,0.24)');
            g.addColorStop(0.88, 'rgba(235,150,95,0.48)');
            g.addColorStop(1, 'rgba(70,25,18,0.08)');

            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Polar ice
        ctx.fillStyle = 'rgba(225,205,170,0.7)';
        ctx.fillRect(0, 0, w, h * 0.035);
    });
}

// ==========================================
// JUPITER TEXTURE
// ==========================================

function createJupiterTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const rand = seededRandom(88);

        const bands = [
            '#b77d56',
            '#e2c49a',
            '#9b6045',
            '#d8b68a',
            '#f0d8ad',
            '#a66b4e',
            '#e8c99e',
            '#8d5944',
            '#d5ad7f',
            '#f0d8b2',
            '#a86c50'
        ];

        let y = 0;

        while (y < h) {
            const bandHeight = 18 + rand() * 48;

            ctx.fillStyle = bands[
                Math.floor(rand() * bands.length)
            ];

            ctx.fillRect(0, y, w, bandHeight + 2);

            for (let i = 0; i < 9; i++) {
                ctx.strokeStyle =
                    `rgba(75,42,30,${0.04 + rand() * 0.12})`;

                ctx.lineWidth = 1 + rand() * 5;

                ctx.beginPath();

                ctx.moveTo(0, y + rand() * bandHeight);

                ctx.bezierCurveTo(
                    w * 0.3,
                    y + rand() * bandHeight,
                    w * 0.7,
                    y + rand() * bandHeight,
                    w,
                    y + rand() * bandHeight
                );

                ctx.stroke();
            }

            y += bandHeight;
        }

        // Great Red Spot
        const x = w * 0.68;
        const sy = h * 0.57;

        const spot = ctx.createRadialGradient(
            x, sy, 4,
            x, sy, 65
        );

        spot.addColorStop(0, '#a9432d');
        spot.addColorStop(0.65, '#c66b4d');
        spot.addColorStop(1, 'rgba(160,75,48,0)');

        ctx.fillStyle = spot;
        ctx.beginPath();

        ctx.ellipse(
            x,
            sy,
            82,
            38,
            -0.08,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });
}

// ==========================================
// SATURN TEXTURE
// ==========================================

function createSaturnTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const bands = [
            '#d9c59c',
            '#b49b73',
            '#ead9b4',
            '#c4ad86',
            '#e6d2a8',
            '#a88e6c'
        ];

        let y = 0;

        bands.forEach((color, i) => {
            const bh = h / bands.length;

            ctx.fillStyle = color;
            ctx.fillRect(0, y, w, bh + 1);

            ctx.fillStyle = `rgba(100,75,50,${i % 2 ? 0.12 : 0.05})`;

            for (let j = 0; j < 8; j++) {
                ctx.fillRect(0, y + j * bh / 8, w, 2);
            }

            y += bh;
        });
    });
}

// ==========================================
// SATURN RING TEXTURE
// ==========================================

function createSaturnRingTexture() {
    return makeCanvasTexture((ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, w, 0);

        grad.addColorStop(0, 'rgba(120,100,72,0.05)');
        grad.addColorStop(0.12, 'rgba(205,185,145,0.72)');
        grad.addColorStop(0.28, 'rgba(110,95,75,0.35)');
        grad.addColorStop(0.43, 'rgba(225,210,175,0.9)');
        grad.addColorStop(0.58, 'rgba(145,125,95,0.35)');
        grad.addColorStop(0.78, 'rgba(220,200,160,0.75)');
        grad.addColorStop(1, 'rgba(120,100,72,0.05)');

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        const rand = seededRandom(101);

        for (let i = 0; i < 180; i++) {
            const x = rand() * w;

            ctx.fillStyle =
                `rgba(70,55,40,${rand() * 0.2})`;

            ctx.fillRect(x, 0, 1 + rand() * 3, h);
        }
    }, 1024, 64);
}

// ==========================================
// CREATE ALL TEXTURES
// ==========================================

const earthTexture = createEarthTexture();
const cloudTexture = createCloudTexture();
const marsTexture = createMarsTexture();
const jupiterTexture = createJupiterTexture();
const saturnTexture = createSaturnTexture();
const saturnRingTexture = createSaturnRingTexture();

// ==========================================
// PLANET ATMOSPHERE
// ==========================================

function addAtmosphere(planet, radius, color, opacity) {
    const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.045, 64, 64),

        new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );

    planet.add(atmosphere);

    return atmosphere;
}

// ==========================================
// PLANET CREATOR
// ==========================================

function createPlanet(name, radius, texture, position, description, options = {}) {
    const geometry = new THREE.SphereGeometry(radius, 96, 96);

    const material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: options.roughness ?? 0.9,
        metalness: 0
    });

    const planet = new THREE.Mesh(geometry, material);

    planet.position.copy(position);
    scene.add(planet);

    // EARTH
    if (name === 'EARTH') {
        addAtmosphere(planet, radius, 0x3c9dff, 0.16);

        const clouds = new THREE.Mesh(
            new THREE.SphereGeometry(radius * 1.012, 64, 64),

            new THREE.MeshStandardMaterial({
                map: cloudTexture,
                transparent: true,
                opacity: 0.48,
                depthWrite: false
            })
        );

        planet.add(clouds);
        planet.userData.clouds = clouds;
    }

    // MARS
    if (name === 'MARS') {
        addAtmosphere(planet, radius, 0xd66b43, 0.035);
    }

    // JUPITER
    if (name === 'JUPITER') {
        addAtmosphere(planet, radius, 0xe7b887, 0.045);
    }

    // SATURN
    if (name === 'SATURN') {
        addAtmosphere(planet, radius, 0xe5d0a7, 0.05);

        const ring = new THREE.Mesh(
            new THREE.RingGeometry(
                radius * 1.35,
                radius * 2.35,
                256
            ),

            new THREE.MeshBasicMaterial({
                map: saturnRingTexture,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.92,
                depthWrite: false
            })
        );

        ring.rotation.x = Math.PI / 2.35;
        planet.add(ring);
    }

    planets.push({
        name,
        mesh: planet,
        radius,
        description
    });

    return planet;
}

// ==========================================
// PLANETS
// ==========================================

createPlanet(
    "EARTH",
    600,
    earthTexture,
    new THREE.Vector3(5000, 0, -7000),
    "Our home planet. The only known world with life."
);

createPlanet(
    "MARS",
    340,
    marsTexture,
    new THREE.Vector3(-5000, 1000, -9000),
    "The red planet. A world of giant volcanoes and ancient valleys."
);

createPlanet(
    "JUPITER",
    1300,
    jupiterTexture,
    new THREE.Vector3(10000, -1000, -16000),
    "The largest planet in the Solar System."
);

createPlanet(
    "SATURN",
    1100,
    saturnTexture,
    new THREE.Vector3(-10000, 3000, -17000),
    "A gas giant famous for its magnificent rings."
);

// ==========================================
// SHIP
// ==========================================

const ship = new THREE.Group();
scene.add(ship);

const shipMaterial = new THREE.MeshStandardMaterial({
    color: 0x9caec0,
    metalness: 0.8,
    roughness: 0.3
});

const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x202b3a,
    metalness: 0.7,
    roughness: 0.4
});

const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x42caff,
    emissive: 0x0876bb,
    emissiveIntensity: 0.8,
    metalness: 0.5,
    roughness: 0.15
});

// Main body
const body = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 5, 8),
    shipMaterial
);

body.rotation.x = -Math.PI / 2;
ship.add(body);

// Cockpit
const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 24, 24),
    glassMaterial
);

cockpit.position.set(0, 0.55, -0.3);
cockpit.scale.set(0.8, 0.7, 1.2);

ship.add(cockpit);

// Wings
function createWing(x) {
    const wing = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.18, 1.8),
        darkMaterial
    );

    wing.position.set(x, 0, 0.8);
    wing.rotation.y = x > 0 ? -0.2 : 0.2;

    ship.add(wing);
}

createWing(-1.5);
createWing(1.5);

// Engine
const engine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.7, 1.2, 16),
    darkMaterial
);

engine.rotation.x = Math.PI / 2;
engine.position.z = 2.5;

ship.add(engine);

// Engine glow
const engineGlow = new THREE.Mesh(
    new THREE.ConeGeometry(0.48, 3, 24),

    new THREE.MeshBasicMaterial({
        color: 0x24aaff,
        transparent: true,
        opacity: 0.7
    })
);

engineGlow.rotation.x = -Math.PI / 2;
engineGlow.position.z = 4;

ship.add(engineGlow);

// Ship starting position
ship.position.set(0, 0, 0);

// ==========================================
// FLIGHT CONTROLS
// ==========================================

const keys = {};

window.addEventListener('keydown', (event) => {
    keys[event.code] = true;
});

window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
});

let speed = 0;
let yaw = 0;
let pitch = 0;

const acceleration = 0.025;
const maxSpeed = 12;

const velocity = new THREE.Vector3();

// ==========================================
// CAMERA CONTROL
// ==========================================

let cameraYaw = 0;
let cameraPitch = 0.15;
let cameraDistance = 18;

let dragging = false;
let previousMouseX = 0;
let previousMouseY = 0;

renderer.domElement.addEventListener('mousedown', (event) => {
    dragging = true;

    previousMouseX = event.clientX;
    previousMouseY = event.clientY;
});

window.addEventListener('mouseup', () => {
    dragging = false;
});

window.addEventListener('mousemove', (event) => {
    if (!dragging) return;

    const dx = event.clientX - previousMouseX;
    const dy = event.clientY - previousMouseY;

    cameraYaw -= dx * 0.005;
    cameraPitch -= dy * 0.005;

    cameraPitch = THREE.MathUtils.clamp(
        cameraPitch,
        -1.1,
        1.1
    );

    previousMouseX = event.clientX;
    previousMouseY = event.clientY;
});

window.addEventListener('wheel', (event) => {
    cameraDistance += event.deltaY * 0.025;

    cameraDistance = THREE.MathUtils.clamp(
        cameraDistance,
        8,
        70
    );
});

// ==========================================
// FLIGHT UPDATE
// ==========================================

const forward = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);

function updateFlight(delta) {
    const boost =
        keys['ShiftLeft'] || keys['ShiftRight'];

    const currentAcceleration = boost
        ? acceleration * 2.5
        : acceleration;

    if (keys['KeyW']) {
        speed += currentAcceleration * delta * 60;
    }

    if (keys['KeyS']) {
        speed -= currentAcceleration * delta * 60;
    }

    speed = THREE.MathUtils.clamp(
        speed,
        -maxSpeed,
        boost ? maxSpeed * 2 : maxSpeed
    );

    // Gradual slowdown
    if (!keys['KeyW'] && !keys['KeyS']) {
        speed *= Math.pow(0.985, delta * 60);

        if (Math.abs(speed) < 0.01) {
            speed = 0;
        }
    }

    if (keys['KeyA']) {
        yaw += 0.025 * delta * 60;
    }

    if (keys['KeyD']) {
        yaw -= 0.025 * delta * 60;
    }

    if (keys['KeyQ']) {
        pitch += 0.018 * delta * 60;
    }

    if (keys['KeyE']) {
        pitch -= 0.018 * delta * 60;
    }

    pitch = THREE.MathUtils.clamp(
        pitch,
        -1.2,
        1.2
    );

    ship.rotation.order = 'YXZ';
    ship.rotation.y = yaw;
    ship.rotation.x = pitch;

    forward.set(0, 0, -1);
    forward.applyQuaternion(ship.quaternion);

    velocity.copy(forward).multiplyScalar(speed);

    ship.position.addScaledVector(
        velocity,
        delta * 60
    );

    // Engine glow
    engineGlow.visible = Math.abs(speed) > 0.1;

    engineGlow.scale.setScalar(
        boost ? 1.5 : 1
    );
}

// ==========================================
// CAMERA FOLLOW
// ==========================================

const cameraTarget = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();

function updateCamera() {
    const behind = new THREE.Vector3(
        Math.sin(cameraYaw) * Math.cos(cameraPitch),
        Math.sin(cameraPitch),
        Math.cos(cameraYaw) * Math.cos(cameraPitch)
    );

    behind.applyQuaternion(ship.quaternion);

    cameraOffset.copy(behind).multiplyScalar(cameraDistance);

    camera.position.copy(ship.position).add(cameraOffset);
    camera.position.y += 2;

    cameraTarget.copy(ship.position);

    const lookDirection = new THREE.Vector3(0, 0, -1);

    lookDirection.applyQuaternion(ship.quaternion);

    cameraTarget.add(
        lookDirection.multiplyScalar(8)
    );

    camera.lookAt(cameraTarget);
}

// ==========================================
// NEAREST PLANET
// ==========================================

function updateNearby() {
    let nearest = null;
    let nearestDistance = Infinity;

    for (const planet of planets) {
        const distance = ship.position.distanceTo(
            planet.mesh.position
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = planet;
        }
    }

    const nearby = document.getElementById('nearby');
    const info = document.getElementById('objectInfo');

    if (nearest && nearestDistance < 10000) {
        nearby.textContent = nearest.name;

        info.textContent =
            nearest.description +
            " Distance: " +
            Math.round(nearestDistance) +
            " km";
    } else {
        nearby.textContent = "DEEP SPACE";

        info.textContent =
            "No nearby celestial objects detected.";
    }
}

// ==========================================
// HUD
// ==========================================

function updateHUD() {
    document.getElementById('speed').textContent =
        Math.abs(speed).toFixed(2);

    document.getElementById('altitude').textContent =
        Math.round(ship.position.length()).toLocaleString();

    document.getElementById('direction').textContent =
        Math.round(
            (THREE.MathUtils.radToDeg(yaw) + 360) % 360
        ) + "°";

    document.getElementById('engine').textContent =
        Math.abs(speed) > 0.1 ? "ACTIVE" : "IDLE";
}

// ==========================================
// ANIMATION
// ==========================================

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updateFlight(delta);
    updateCamera();

    stars.rotation.y += 0.00001;

    sun.rotation.y += 0.0005;

    planets.forEach((planet) => {
        planet.mesh.rotation.y += 0.0004;

        if (planet.mesh.userData.clouds) {
            planet.mesh.userData.clouds.rotation.y += 0.00055;
        }
    });

    updateNearby();
    updateHUD();

    renderer.render(scene, camera);
}

// ==========================================
// RESIZE
// ==========================================

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// ==========================================
// START
// ==========================================

updateCamera();
animate();

setTimeout(() => {
    const loading = document.getElementById('loading');

    loading.style.opacity = '0';

    setTimeout(() => {
        loading.remove();
    }, 800);
}, 700);