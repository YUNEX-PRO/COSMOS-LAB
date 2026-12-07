import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// =====================================================
// COSMOS LAB — ASTEROID LAB 2.0
// =====================================================

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040b);

const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    10000
);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.body.appendChild(renderer.domElement);

// =====================================================
// LIGHTING
// =====================================================

scene.add(new THREE.AmbientLight(0x8494aa, 0.65));

const sunLight = new THREE.DirectionalLight(0xffffff, 3.2);
sunLight.position.set(8, 10, 12);
scene.add(sunLight);

const blueLight = new THREE.PointLight(0x297cff, 2, 100);
blueLight.position.set(-10, -5, -10);
scene.add(blueLight);

const warmLight = new THREE.PointLight(0xffa66b, 1.5, 80);
warmLight.position.set(5, 4, -12);
scene.add(warmLight);

// =====================================================
// STARS
// =====================================================

const starGeometry = new THREE.BufferGeometry();
const starPositions = [];

for (let i = 0; i < 12000; i++) {
    starPositions.push(
        (Math.random() - 0.5) * 5000,
        (Math.random() - 0.5) * 5000,
        (Math.random() - 0.5) * 5000
    );
}

starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
);

const starMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.5,
    sizeAttenuation: true
});

const stars = new THREE.Points(starGeometry, starMaterial);
scene.add(stars);

// =====================================================
// NEBULAE
// =====================================================

function createNebula(x, y, z, color, size) {
    const geometry = new THREE.SphereGeometry(size, 32, 32);

    const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.035,
        side: THREE.BackSide,
        depthWrite: false
    });

    const nebula = new THREE.Mesh(geometry, material);
    nebula.position.set(x, y, z);
    scene.add(nebula);
}

createNebula(100, 50, -500, 0x4534ff, 350);
createNebula(-250, -100, -700, 0x8c35ff, 400);
createNebula(300, 150, -900, 0xff527e, 350);

// =====================================================
// RANDOM
// =====================================================

function randomSeed(seed) {
    let value = seed >>> 0;

    return function () {
        value = (value * 1664525 + 1013904223) >>> 0;
        return value / 4294967296;
    };
}

// =====================================================
// ASTEROID CONFIGURATION
// =====================================================

const asteroidTypes = {

    rocky: {
        name: 'ASTEROID 001',
        description: 'A rocky asteroid with a heavily cratered surface.',
        composition: 'ROCKY',
        seed: 12,
        colors: ['#514b43', '#756b5e', '#37332e', '#928474'],
        roughness: 0.96,
        metalness: 0.02,
        shape: 'rocky'
    },

    metal: {
        name: 'ASTEROID 002',
        description: 'A metallic asteroid rich in iron and nickel.',
        composition: 'METALLIC',
        seed: 45,
        colors: ['#515c65', '#a0a8aa', '#333d47', '#727d83'],
        roughness: 0.38,
        metalness: 0.85,
        shape: 'metal'
    },

    ice: {
        name: 'ASTEROID 003',
        description: 'An icy celestial body covered with frozen material.',
        composition: 'ICY',
        seed: 78,
        colors: ['#8db8ce', '#d7f2fa', '#56899f', '#b6dce9'],
        roughness: 0.35,
        metalness: 0.08,
        shape: 'ice'
    },

    carbon: {
        name: 'ASTEROID 004',
        description: 'A dark carbon-rich asteroid with a primitive surface.',
        composition: 'CARBON',
        seed: 99,
        colors: ['#191c20', '#45403b', '#292b2b', '#62564b'],
        roughness: 1,
        metalness: 0,
        shape: 'carbon'
    }
};

let currentType = 'rocky';
let currentSize = 1;
let rotationSpeed = 1;
let paused = false;

const asteroidGroup = new THREE.Group();
scene.add(asteroidGroup);

let asteroidMesh = null;
let asteroidTexture = null;

// =====================================================
// SMOOTH PROCEDURAL NOISE
// =====================================================

function smoothNoise(x, y, z, seed) {

    return (
        Math.sin(x * 2.1 + seed) *
        Math.cos(y * 2.4 + seed * 0.7) *

        0.5 +

        Math.sin(y * 4.2 + z * 2.3 + seed) *
        0.25 +

        Math.cos(z * 3.4 - x * 2.1 + seed) *
        0.2
    );
}

// =====================================================
// ASTEROID GEOMETRY
// =====================================================

function createAsteroidGeometry(type, radius) {

    const settings = asteroidTypes[type];

    const geometry = new THREE.SphereGeometry(
        radius,
        128,
        96
    );

    const positions = geometry.attributes.position;

    const seed = settings.seed;

    for (let i = 0; i < positions.count; i++) {

        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        const direction = new THREE.Vector3(
            x,
            y,
            z
        ).normalize();

        const noise = smoothNoise(
            direction.x,
            direction.y,
            direction.z,
            seed
        );

        let displacement = 1;

        if (type === 'rocky') {
            displacement =
                1 +
                noise * 0.045 +
                Math.sin(direction.x * 8 + seed) * 0.018;
        }

        if (type === 'metal') {
            displacement =
                1 +
                noise * 0.035 +
                Math.sin(direction.y * 5 + seed) * 0.025;
        }

        if (type === 'ice') {
            displacement =
                1 +
                noise * 0.035 +
                Math.cos(direction.z * 7 + seed) * 0.018;
        }

        if (type === 'carbon') {
            displacement =
                1 +
                noise * 0.055 +
                Math.sin(direction.x * 6 + seed) * 0.025;
        }

        const newRadius = radius * displacement;

        positions.setXYZ(
            i,
            direction.x * newRadius,
            direction.y * newRadius,
            direction.z * newRadius
        );
    }

    // Different silhouettes
    if (type === 'rocky') {
        geometry.scale(1.08, 0.94, 1);
    }

    if (type === 'metal') {
        geometry.scale(1.12, 0.84, 0.94);
    }

    if (type === 'ice') {
        geometry.scale(0.92, 1.12, 0.96);
    }

    if (type === 'carbon') {
        geometry.scale(1.15, 0.82, 1.03);
    }

    geometry.computeVertexNormals();

    return geometry;
}

// =====================================================
// TEXTURE GENERATOR
// =====================================================

function createAsteroidTexture(type) {

    const settings = asteroidTypes[type];

    const canvas = document.createElement('canvas');

    canvas.width = 2048;
    canvas.height = 1024;

    const ctx = canvas.getContext('2d');

    const rand = randomSeed(settings.seed);

    const colors = settings.colors;

    // Base surface
    const gradient = ctx.createLinearGradient(
        0, 0, 0, 1024
    );

    gradient.addColorStop(0, colors[1]);
    gradient.addColorStop(0.5, colors[0]);
    gradient.addColorStop(1, colors[2]);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2048, 1024);

    // Surface noise
    for (let i = 0; i < 18000; i++) {

        const x = rand() * 2048;
        const y = rand() * 1024;

        ctx.fillStyle = colors[
            Math.floor(rand() * colors.length)
        ];

        ctx.globalAlpha = 0.06 + rand() * 0.16;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            1 + rand() * 7,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    ctx.globalAlpha = 1;

    // CRATERS
    const craterCount =
        type === 'ice' ? 65 :
        type === 'metal' ? 100 :
        type === 'carbon' ? 115 : 180;

    for (let i = 0; i < craterCount; i++) {

        const x = rand() * 2048;
        const y = rand() * 1024;

        const radius = 5 + rand() * (
            type === 'rocky' ? 42 : 30
        );

        const crater = ctx.createRadialGradient(
            x - radius * 0.25,
            y - radius * 0.25,
            radius * 0.1,
            x,
            y,
            radius
        );

        crater.addColorStop(0, 'rgba(10,10,10,0.65)');
        crater.addColorStop(0.55, 'rgba(15,15,15,0.4)');
        crater.addColorStop(0.78, 'rgba(180,170,160,0.3)');
        crater.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = crater;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    // ICE CRACKS
    if (type === 'ice') {

        for (let i = 0; i < 180; i++) {

            let x = rand() * 2048;
            let y = rand() * 1024;

            ctx.beginPath();
            ctx.moveTo(x, y);

            ctx.strokeStyle = 'rgba(235,250,255,0.55)';
            ctx.lineWidth = 1 + rand() * 2;

            for (let j = 0; j < 5; j++) {

                x += (rand() - 0.5) * 65;
                y += (rand() - 0.5) * 45;

                ctx.lineTo(x, y);
            }

            ctx.stroke();
        }
    }

    // METALLIC DETAILS
    if (type === 'metal') {

        for (let i = 0; i < 450; i++) {

            const x = rand() * 2048;
            const y = rand() * 1024;

            ctx.fillStyle = 'rgba(220,235,245,0.3)';

            ctx.fillRect(
                x,
                y,
                2 + rand() * 15,
                1 + rand() * 3
            );
        }
    }

    // CARBON PATCHES
    if (type === 'carbon') {

        for (let i = 0; i < 100; i++) {

            const x = rand() * 2048;
            const y = rand() * 1024;
            const r = 15 + rand() * 55;

            ctx.fillStyle = 'rgba(5,5,5,0.35)';

            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    return texture;
}

// =====================================================
// BUILD ASTEROID
// =====================================================

function buildAsteroid() {

    if (asteroidMesh) {

        asteroidGroup.remove(asteroidMesh);

        asteroidMesh.geometry.dispose();
        asteroidMesh.material.dispose();
    }

    if (asteroidTexture) {
        asteroidTexture.dispose();
    }

    const settings = asteroidTypes[currentType];

    const geometry = createAsteroidGeometry(
        currentType,
        4 * currentSize
    );

    asteroidTexture = createAsteroidTexture(currentType);

    const material = new THREE.MeshStandardMaterial({

        map: asteroidTexture,

        roughness: settings.roughness,

        metalness: settings.metalness,

        color: 0xffffff
    });

    asteroidMesh = new THREE.Mesh(
        geometry,
        material
    );

    asteroidGroup.add(asteroidMesh);

    asteroidGroup.rotation.set(0.3, 0.4, 0.1);
}

buildAsteroid();

// =====================================================
// ASTEROID DUST
// =====================================================

const dustGroup = new THREE.Group();
scene.add(dustGroup);

const dustMaterial = new THREE.MeshStandardMaterial({
    color: 0x77736d,
    roughness: 1
});

for (let i = 0; i < 65; i++) {

    const size = 0.04 + Math.random() * 0.12;

    const rock = new THREE.Mesh(
        new THREE.IcosahedronGeometry(size, 1),
        dustMaterial
    );

    const angle = Math.random() * Math.PI * 2;
    const distance = 8 + Math.random() * 9;

    rock.position.set(
        Math.cos(angle) * distance,
        (Math.random() - 0.5) * 10,
        Math.sin(angle) * distance
    );

    rock.userData.speed = 0.1 + Math.random() * 0.4;

    dustGroup.add(rock);
}

// =====================================================
// CAMERA
// =====================================================

let cameraYaw = 0.4;
let cameraPitch = 0.15;
let cameraDistance = 19;

function updateCamera() {

    camera.position.set(
        Math.sin(cameraYaw) *
        Math.cos(cameraPitch) *
        cameraDistance,

        Math.sin(cameraPitch) *
        cameraDistance,

        Math.cos(cameraYaw) *
        Math.cos(cameraPitch) *
        cameraDistance
    );

    camera.lookAt(0, 0, 0);
}

updateCamera();

// =====================================================
// MOUSE
// =====================================================

let dragging = false;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener('pointerdown', e => {

    if (e.button !== 0) return;

    dragging = true;

    lastX = e.clientX;
    lastY = e.clientY;

    renderer.domElement.setPointerCapture(e.pointerId);
});

renderer.domElement.addEventListener('pointerup', () => {
    dragging = false;
});

renderer.domElement.addEventListener('pointercancel', () => {
    dragging = false;
});

renderer.domElement.addEventListener('pointermove', e => {

    if (!dragging) return;

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    cameraYaw -= dx * 0.005;
    cameraPitch -= dy * 0.005;

    cameraPitch = THREE.MathUtils.clamp(
        cameraPitch,
        -1.35,
        1.35
    );

    lastX = e.clientX;
    lastY = e.clientY;

    updateCamera();
});

renderer.domElement.addEventListener('wheel', e => {

    cameraDistance += e.deltaY * 0.015;

    cameraDistance = THREE.MathUtils.clamp(
        cameraDistance,
        8,
        55
    );

    updateCamera();

}, { passive: true });

// =====================================================
// TYPE BUTTONS
// =====================================================

function selectType(type) {

    currentType = type;

    buildAsteroid();

    const settings = asteroidTypes[type];

    document.getElementById('asteroidName').textContent =
        settings.name;

    document.getElementById('asteroidDescription').textContent =
        settings.description;

    document.getElementById('compositionValue').textContent =
        settings.composition;

    document.querySelectorAll('.type-button').forEach(button => {

        button.classList.toggle(
            'active',
            button.dataset.type === type
        );

    });

    document.getElementById('simulationInfo').textContent =
        settings.composition + ' asteroid loaded successfully.';
}

document.querySelectorAll('.type-button').forEach(button => {

    button.addEventListener('click', () => {

        if (impactActive) return;

        selectType(button.dataset.type);

    });

});

// =====================================================
// SIZE
// =====================================================

const sizeSlider = document.getElementById('sizeSlider');

sizeSlider.addEventListener('input', () => {

    if (impactActive) return;

    currentSize = Number(sizeSlider.value);

    document.getElementById('sizeLabel').textContent =
        currentSize.toFixed(1) + 'x';

    document.getElementById('diameterValue').textContent =
        currentSize.toFixed(1) + ' km';

    buildAsteroid();

});

// =====================================================
// SPEED
// =====================================================

const speedSlider = document.getElementById('speedSlider');

speedSlider.addEventListener('input', () => {

    rotationSpeed = Number(speedSlider.value);

    document.getElementById('speedLabel').textContent =
        rotationSpeed.toFixed(1) + 'x';

    document.getElementById('rotationValue').textContent =
        rotationSpeed.toFixed(1) + 'x';

});

// =====================================================
// PAUSE
// =====================================================

const pauseButton = document.getElementById('pauseButton');

pauseButton.addEventListener('click', () => {

    if (impactActive) return;

    paused = !paused;

    pauseButton.textContent = paused
        ? 'RESUME ROTATION'
        : 'PAUSE ROTATION';

    document.getElementById('simulationInfo').textContent =
        paused
            ? 'Asteroid rotation paused.'
            : 'Asteroid rotation resumed.';

});

// =====================================================
// RESET
// =====================================================

document.getElementById('resetButton').addEventListener('click', () => {

    if (impactActive) return;

    currentSize = 1;
    rotationSpeed = 1;
    paused = false;

    sizeSlider.value = 1;
    speedSlider.value = 1;

    document.getElementById('sizeLabel').textContent = '1.0x';
    document.getElementById('speedLabel').textContent = '1.0x';

    document.getElementById('diameterValue').textContent = '1.0 km';
    document.getElementById('rotationValue').textContent = '1.0x';

    pauseButton.textContent = 'PAUSE ROTATION';

    selectType('rocky');

});

// =====================================================
// IMPACT PLANET
// =====================================================

const impactGroup = new THREE.Group();
scene.add(impactGroup);

const planetGeometry = new THREE.SphereGeometry(
    5,
    96,
    96
);

function createPlanetTexture() {

    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 512;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#164f78';
    ctx.fillRect(0, 0, 1024, 512);

    const rand = randomSeed(700);

    // Continents
    for (let i = 0; i < 140; i++) {

        const x = rand() * 1024;
        const y = rand() * 512;

        ctx.fillStyle = [
            '#477d45',
            '#6d9850',
            '#305d3a',
            '#8a9c5c'
        ][Math.floor(rand() * 4)];

        ctx.beginPath();

        ctx.ellipse(
            x,
            y,
            8 + rand() * 45,
            5 + rand() * 25,
            rand() * Math.PI,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    // Clouds
    for (let i = 0; i < 900; i++) {

        ctx.fillStyle = 'rgba(230,245,255,0.16)';

        ctx.beginPath();

        ctx.ellipse(
            rand() * 1024,
            rand() * 512,
            5 + rand() * 25,
            2 + rand() * 8,
            rand() * Math.PI,
            0,
            Math.PI * 2
        );

        ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
}

const planet = new THREE.Mesh(
    planetGeometry,
    new THREE.MeshStandardMaterial({
        map: createPlanetTexture(),
        roughness: 0.85,
        metalness: 0
    })
);

planet.position.set(0, 0, -15);
impactGroup.add(planet);

// Planet atmosphere
const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(5.12, 64, 64),

    new THREE.MeshBasicMaterial({
        color: 0x45baff,
        transparent: true,
        opacity: 0.13,
        side: THREE.BackSide
    })
);

atmosphere.position.copy(planet.position);
impactGroup.add(atmosphere);

// =====================================================
// IMPACT ASTEROID
// =====================================================

let impactAsteroid = null;

function createImpactAsteroid() {

    if (impactAsteroid) {

        impactGroup.remove(impactAsteroid);

        impactAsteroid.traverse(object => {

            if (object.geometry) object.geometry.dispose();

            if (object.material) {

                if (Array.isArray(object.material)) {
                    object.material.forEach(m => m.dispose());
                } else {
                    object.material.dispose();
                }

            }

        });
    }

    // Use the ACTUAL selected asteroid model.
    const geometry = asteroidMesh.geometry.clone();

    const material = asteroidMesh.material.clone();

    impactAsteroid = new THREE.Mesh(
        geometry,
        material
    );

    impactAsteroid.scale.setScalar(1);

    impactAsteroid.visible = false;

    impactGroup.add(impactAsteroid);
}

// =====================================================
// SHOCKWAVE
// =====================================================

const shockwave = new THREE.Mesh(

    new THREE.RingGeometry(0.1, 1, 128),

    new THREE.MeshBasicMaterial({
        color: 0xffb36a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
    })

);

shockwave.position.set(0, 0, -9.9);
shockwave.visible = false;

impactGroup.add(shockwave);

// =====================================================
// IMPACT FLASH
// =====================================================

const impactFlash = document.getElementById('impactFlash');

let impactActive = false;
let impactTime = 0;

const impactButton = document.getElementById('impactButton');

// =====================================================
// START IMPACT
// =====================================================

function startImpact() {

    if (impactActive) return;

    createImpactAsteroid();

    impactActive = true;
    impactTime = 0;

    asteroidGroup.visible = false;
    dustGroup.visible = false;

    planet.visible = true;
    atmosphere.visible = true;

    impactAsteroid.visible = true;

    impactAsteroid.position.set(
        0,
        0,
        12
    );

    impactAsteroid.rotation.set(
        0.3,
        0.5,
        0.2
    );

    impactAsteroid.scale.setScalar(
        currentSize
    );

    shockwave.visible = false;

    document.getElementById('statusValue').textContent =
        'SIMULATING';

    document.getElementById('simulationInfo').textContent =
        'Selected asteroid approaching the planet...';

    impactButton.textContent = 'SIMULATION RUNNING';
    impactButton.disabled = true;

    document.querySelectorAll('.type-button').forEach(button => {
        button.disabled = true;
    });

    sizeSlider.disabled = true;

}

// =====================================================
// IMPACT ANIMATION
// =====================================================

function updateImpact(delta) {

    if (!impactActive) return;

    impactTime += delta;

    // APPROACH
    if (impactTime < 2.7) {

        impactAsteroid.position.z -= delta * 10;

        impactAsteroid.position.y +=
            Math.sin(impactTime * 2) * delta * 0.3;

        impactAsteroid.rotation.x += delta * 1.5;
        impactAsteroid.rotation.y += delta * 2;

    }

    // IMPACT
    if (impactTime >= 2.7 && impactTime < 2.85) {

        impactAsteroid.visible = false;

        shockwave.visible = true;

        shockwave.scale.setScalar(0.7);

        shockwave.material.opacity = 0.95;

        impactFlash.style.opacity = '0.85';

        document.getElementById('simulationInfo').textContent =
            'IMPACT DETECTED — Shockwave expanding.';

        document.getElementById('statusValue').textContent =
            'IMPACT';

    }

    // SHOCKWAVE
    if (impactTime >= 2.7) {

        const t = impactTime - 2.7;

        shockwave.scale.setScalar(
            0.7 + t * 3.2
        );

        shockwave.material.opacity = Math.max(
            0,
            0.95 - t * 0.35
        );

        impactFlash.style.opacity = String(
            Math.max(0, 0.85 - t * 2.5)
        );

    }

    // END
    if (impactTime > 5.5) {

        impactActive = false;

        asteroidGroup.visible = true;
        dustGroup.visible = true;

        planet.visible = false;
        atmosphere.visible = false;

        impactAsteroid.visible = false;
        shockwave.visible = false;

        impactFlash.style.opacity = '0';

        impactButton.disabled = false;
        impactButton.textContent = 'START IMPACT SIMULATION';

        document.querySelectorAll('.type-button').forEach(button => {
            button.disabled = false;
        });

        sizeSlider.disabled = false;

        document.getElementById('statusValue').textContent =
            'STABLE';

        document.getElementById('simulationInfo').textContent =
            'Impact simulation completed. Laboratory restored.';

    }

}

impactButton.addEventListener('click', startImpact);

// =====================================================
// KEYBOARD
// =====================================================

window.addEventListener('keydown', event => {

    if (event.code === 'Space') {

        event.preventDefault();

        if (impactActive) return;

        paused = !paused;

        pauseButton.textContent = paused
            ? 'RESUME ROTATION'
            : 'PAUSE ROTATION';

    }

});

// =====================================================
// ANIMATION
// =====================================================

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (!paused && !impactActive) {

        asteroidGroup.rotation.y +=
            delta * 0.25 * rotationSpeed;

        asteroidGroup.rotation.x +=
            delta * 0.035 * rotationSpeed;

    }

    dustGroup.children.forEach((rock, index) => {

        rock.rotation.x += delta * rock.userData.speed;
        rock.rotation.y += delta * 0.3;

    });

    stars.rotation.y += delta * 0.001;

    if (planet.visible) {
        planet.rotation.y += delta * 0.08;
    }

    updateImpact(delta);

    renderer.render(scene, camera);

}

// =====================================================
// RESIZE
// =====================================================

window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

});

// =====================================================
// START
// =====================================================

animate();

setTimeout(() => {

    const loading = document.getElementById('loading');

    if (loading) {

        loading.style.opacity = '0';

        setTimeout(() => loading.remove(), 700);

    }

}, 900);