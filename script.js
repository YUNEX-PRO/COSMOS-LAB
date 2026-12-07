import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ==========================================
// 1. СЦЕНА И КАМЕРА
// ==========================================

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.z = 5;

// ==========================================
// 2. РЕНДЕРЕР
// ==========================================

const canvas = document.querySelector('#space');

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// ==========================================
// 3. ОСВЕЩЕНИЕ
// ==========================================

const sunlight = new THREE.DirectionalLight(0xffffff, 3);
sunlight.position.set(5, 3, 5);
scene.add(sunlight);

scene.add(new THREE.AmbientLight(0xffffff, 0.25));

// ==========================================
// 4. ЗАГРУЗКА ТЕКСТУР
// ==========================================

const loader = new THREE.TextureLoader();

// ==========================================
// 5. ЗЕМЛЯ
// ==========================================

const earthTexture = loader.load(
    'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg'
);

const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 96, 96),
    new THREE.MeshStandardMaterial({
        map: earthTexture,
        roughness: 1
    })
);

scene.add(earth);

// ==========================================
// 6. ОБЛАКА
// ==========================================

const cloudTexture = loader.load(
    'https://threejs.org/examples/textures/planets/earth_clouds_1024.png'
);

const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.515, 96, 96),
    new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
    })
);

scene.add(clouds);

// ==========================================
// 7. АТМОСФЕРА
// ==========================================

const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.57, 96, 96),
    new THREE.MeshBasicMaterial({
        color: 0x268cff,
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide
    })
);

scene.add(atmosphere);

// ==========================================
// 8. ЛУНА
// ==========================================

const moonTexture = loader.load(
    'https://threejs.org/examples/textures/planets/moon_1024.jpg'
);

const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 64, 64),
    new THREE.MeshStandardMaterial({
        map: moonTexture,
        roughness: 1
    })
);

const moonOrbit = new THREE.Group();

moon.position.set(2.5, 0, 0);

moonOrbit.add(moon);
scene.add(moonOrbit);

// ЛИНИЯ ОРБИТЫ

const orbitPoints = [];

for (let i = 0; i <= 128; i++) {
    const angle = (i / 128) * Math.PI * 2;

    orbitPoints.push(
        new THREE.Vector3(
            Math.cos(angle) * 2.5,
            Math.sin(angle) * 2.5,
            0
        )
    );
}

const orbitGeometry = new THREE.BufferGeometry();

orbitGeometry.setFromPoints(orbitPoints);

const orbitLine = new THREE.LineLoop(
    orbitGeometry,
    new THREE.LineBasicMaterial({
        color: 0x397dbb,
        transparent: true,
        opacity: 0.25
    })
);

scene.add(orbitLine);

// ==========================================
// 9. ЗВЁЗДЫ
// ==========================================

const starPositions = [];

for (let i = 0; i < 2500; i++) {
    starPositions.push(
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100,
        (Math.random() - 0.5) * 100
    );
}

const starGeometry = new THREE.BufferGeometry();

starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
);

const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.08
    })
);

scene.add(stars);

// ==========================================
// 10. RAYCASTER
// ==========================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function isMouseOverEarth(event) {

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;

    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    return raycaster.intersectObject(earth).length > 0;
}

// ==========================================
// 11. ВРАЩЕНИЕ ЗЕМЛИ
// ==========================================

let isDragging = false;

let previousX = 0;
let previousY = 0;

window.addEventListener('pointerdown', (event) => {

    if (event.button !== 0) return;

    if (!isMouseOverEarth(event)) return;

    isDragging = true;

    previousX = event.clientX;
    previousY = event.clientY;

}, true);

window.addEventListener('pointermove', (event) => {

    if (!isDragging) return;

    const deltaX = event.clientX - previousX;
    const deltaY = event.clientY - previousY;

    earth.rotation.y += deltaX * 0.005;
    earth.rotation.x += deltaY * 0.005;

    clouds.rotation.y += deltaX * 0.005;
    clouds.rotation.x += deltaY * 0.005;

    previousX = event.clientX;
    previousY = event.clientY;

}, true);

window.addEventListener('pointerup', () => {
    isDragging = false;
});

window.addEventListener('pointercancel', () => {
    isDragging = false;
});

// ==========================================
// 12. АНИМАЦИЯ
// ==========================================

function animate() {

    requestAnimationFrame(animate);

    if (!isDragging) {

        earth.rotation.y += 0.0015;

        clouds.rotation.y += 0.0018;

    }

    atmosphere.rotation.copy(earth.rotation);

    moonOrbit.rotation.z += 0.0015;

    moon.rotation.y += 0.002;

    stars.rotation.y += 0.0001;

    renderer.render(scene, camera);
}

animate();

// ==========================================
// 13. АДАПТАЦИЯ ЭКРАНА
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

});