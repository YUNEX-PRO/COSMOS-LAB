import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

// ==========================================
// 1. СЦЕНА И КАМЕРА
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040a);

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 3, 12);

// ==========================================
// 2. РЕНДЕРЕР
// ==========================================

const canvas = document.querySelector('#blackhole');

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// ==========================================
// 3. СОЗДАНИЕ ЗВЁЗДНОГО ФОНА
// ==========================================

const backgroundGeometry = new THREE.PlaneGeometry(200, 200);

const backgroundMaterial = new THREE.ShaderMaterial({

    uniforms: {
        time: { value: 0 }
    },

    vertexShader: `
        varying vec2 vUv;

        void main() {
            vUv = uv;

            gl_Position = projectionMatrix *
                          modelViewMatrix *
                          vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float time;
        varying vec2 vUv;

        float hash(vec2 p) {
            return fract(
                sin(dot(p, vec2(127.1, 311.7))) *
                43758.5453
            );
        }

        void main() {

            vec2 uv = vUv - 0.5;

            uv.x *= 1.8;

            float radius = length(uv);

            // ИСКРИВЛЕНИЕ СВЕТА

            float distortion = 0.055 /
                (radius * radius + 0.025);

            vec2 warpedUV = uv * (1.0 + distortion);

            warpedUV.x /= 1.8;
            warpedUV += 0.5;

            // ЗВЁЗДЫ

            vec2 grid = warpedUV * 180.0;

            vec2 cell = floor(grid);
            vec2 local = fract(grid) - 0.5;

            float randomValue = hash(cell);

            float star = 0.0;

            if (randomValue > 0.965) {

                float size = 0.025 + randomValue * 0.025;

                star = 1.0 - smoothstep(
                    size * 0.3,
                    size,
                    length(local)
                );
            }

            vec3 color = vec3(0.65, 0.8, 1.0) * star;

            color *= 0.7 +
                sin(time + randomValue * 10.0) * 0.3;

            gl_FragColor = vec4(color, 1.0);
        }
    `,

    depthWrite: false,
    depthTest: false
});

const background = new THREE.Mesh(
    backgroundGeometry,
    backgroundMaterial
);

background.position.set(0, 0, -100);
background.renderOrder = -1;

camera.add(background);
scene.add(camera);

// ==========================================
// 4. ГРУППА ЧЁРНОЙ ДЫРЫ
// ==========================================

const blackHoleGroup = new THREE.Group();

scene.add(blackHoleGroup);

// ==========================================
// 5. ГОРИЗОНТ СОБЫТИЙ
// ==========================================

const blackHole = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 128, 128),
    new THREE.MeshBasicMaterial({
        color: 0x000000
    })
);

blackHoleGroup.add(blackHole);

// ==========================================
// 6. ВНЕШНЕЕ СВЕЧЕНИЕ
// ==========================================

const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.68, 96, 96),
    new THREE.MeshBasicMaterial({
        color: 0xff6828,
        transparent: true,
        opacity: 0.10,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })
);

blackHoleGroup.add(glow);

// ==========================================
// 7. АККРЕЦИОННЫЙ ДИСК
// ==========================================

const diskGeometry = new THREE.RingGeometry(
    1.75,
    4.5,
    512,
    4
);

const diskMaterial = new THREE.ShaderMaterial({

    uniforms: {
        time: { value: 0 },
        speed: { value: 1.0 }
    },

    vertexShader: `
        varying vec2 vPosition;

        void main() {

            vPosition = position.xy;

            gl_Position = projectionMatrix *
                          modelViewMatrix *
                          vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float time;
        uniform float speed;

        varying vec2 vPosition;

        float hash(vec2 p) {
            return fract(
                sin(dot(p, vec2(127.1, 311.7))) *
                43758.5453
            );
        }

        float noise(vec2 p) {

            vec2 i = floor(p);
            vec2 f = fract(p);

            f = f * f * (3.0 - 2.0 * f);

            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));

            return mix(
                mix(a, b, f.x),
                mix(c, d, f.x),
                f.y
            );
        }

        void main() {

            float radius = length(vPosition);

            float angle = atan(
                vPosition.y,
                vPosition.x
            );

            // ДВИЖЕНИЕ ПЛАЗМЫ

            float t = time * speed;

            float rotation = angle * 12.0 - t * 2.5;

            float turbulence = noise(
                vec2(
                    angle * 12.0 + t * 0.3,
                    radius * 8.0 - t
                )
            );

            float clouds = noise(
                vec2(
                    angle * 20.0 - t,
                    radius * 15.0 + t * 0.5
                )
            );

            float waves = sin(
                rotation + turbulence * 5.0
            );

            // ТЕМПЕРАТУРА

            float innerHeat =
                1.0 - smoothstep(1.75, 3.0, radius);

            float outerFade =
                1.0 - smoothstep(3.6, 4.5, radius);

            float heat = innerHeat * 0.75 + 0.25;

            vec3 dark = vec3(0.16, 0.015, 0.005);
            vec3 orange = vec3(1.0, 0.16, 0.015);
            vec3 yellow = vec3(1.0, 0.58, 0.12);
            vec3 white = vec3(1.0, 0.92, 0.72);

            vec3 color = mix(dark, orange, heat);

            color = mix(
                color,
                yellow,
                innerHeat * 0.55
            );

            color = mix(
                color,
                white,
                innerHeat * 0.3
            );

            color *= 0.65 + turbulence * 0.65;

            color += max(waves, 0.0) * 0.12;
            color += clouds * 0.12;

            float alpha = outerFade *
                (0.55 + turbulence * 0.4);

            gl_FragColor = vec4(color, alpha);
        }
    `,

    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
});

const disk = new THREE.Mesh(
    diskGeometry,
    diskMaterial
);

disk.rotation.x = -0.25;
disk.rotation.y = 0.15;

blackHoleGroup.add(disk);

// ==========================================
// 8. РЕАЛИСТИЧНОЕ ФОТОННОЕ КОЛЬЦО
// ==========================================

// МЯГКИЙ СВЕТОВОЙ ОРЕОЛ

const photonHalo = new THREE.Mesh(
    new THREE.TorusGeometry(
        1.57,
        0.065,
        32,
        256
    ),
    new THREE.MeshBasicMaterial({
        color: 0xff9b4a,
        transparent: true,
        opacity: 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })
);

photonHalo.rotation.copy(disk.rotation);

blackHoleGroup.add(photonHalo);

// ТОНКОЕ ФОТОННОЕ КОЛЬЦО

const photonRing = new THREE.Mesh(
    new THREE.TorusGeometry(
        1.56,
        0.018,
        32,
        512
    ),
    new THREE.MeshBasicMaterial({
        color: 0xffd6a0,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })
);

photonRing.rotation.copy(disk.rotation);

blackHoleGroup.add(photonRing);

// ==========================================
// 9. ДОПОЛНИТЕЛЬНЫЙ СВЕТОВОЙ ОРЕОЛ
// ==========================================

const outerGlow = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 64, 64),
    new THREE.MeshBasicMaterial({
        color: 0xff521c,
        transparent: true,
        opacity: 0.045,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })
);

blackHoleGroup.add(outerGlow);

// ==========================================
// 10. УПРАВЛЕНИЕ ПАРАМЕТРАМИ
// ==========================================

let blackHoleMass = 10;
let rotationSpeed = 1.0;

function updateMass() {

    // ВИЗУАЛЬНЫЙ МАСШТАБ МАССЫ

    const scale = blackHoleMass / 10;

    blackHoleGroup.scale.setScalar(scale);

    // ОБНОВЛЕНИЕ ИНФОРМАЦИИ

    const massValue = document.querySelector('#massValue');

    if (massValue) {
        massValue.textContent =
            blackHoleMass + ' M☉';
    }
}

function updateRotation() {

    diskMaterial.uniforms.speed.value = rotationSpeed;

    const speedValue = document.querySelector('#speedValue');

    if (speedValue) {
        speedValue.textContent =
            rotationSpeed.toFixed(1) + 'x';
    }
}

// ==========================================
// 11. ПАНЕЛЬ УПРАВЛЕНИЯ
// ==========================================

const controlPanel = document.createElement('div');

controlPanel.id = 'blackhole-controls';

controlPanel.innerHTML = `

    <div class="bh-panel-title">
        SIMULATION CONTROLS
    </div>

    <div class="bh-control">

        <div class="bh-label">
            <span>BLACK HOLE MASS</span>
            <span id="massValue">10 M☉</span>
        </div>

        <input
            type="range"
            id="massSlider"
            min="5"
            max="20"
            value="10"
            step="1"
        >

    </div>

    <div class="bh-control">

        <div class="bh-label">
            <span>DISK ROTATION</span>
            <span id="speedValue">1.0x</span>
        </div>

        <input
            type="range"
            id="speedSlider"
            min="0"
            max="3"
            value="1"
            step="0.1"
        >

    </div>

    <div class="bh-divider"></div>

    <div class="bh-info">
        <span>OBJECT TYPE</span>
        <strong>STELLAR BLACK HOLE</strong>
    </div>

    <div class="bh-info">
        <span>STATUS</span>
        <strong class="bh-active">SIMULATION ACTIVE</strong>
    </div>

`;

document.body.appendChild(controlPanel);

// СТИЛИ ПАНЕЛИ

const panelStyle = document.createElement('style');

panelStyle.textContent = `

#blackhole-controls {
    position: fixed;
    left: 25px;
    bottom: 25px;
    width: 270px;
    padding: 22px;
    box-sizing: border-box;

    background: rgba(5, 12, 28, 0.88);
    border: 1px solid rgba(90, 150, 255, 0.25);
    border-radius: 12px;

    backdrop-filter: blur(15px);

    color: #dceaff;
    font-family: Arial, sans-serif;

    z-index: 100;
    user-select: none;
}

.bh-panel-title {
    font-size: 12px;
    letter-spacing: 2px;
    color: #6fa8ff;
    margin-bottom: 25px;
    font-weight: bold;
}

.bh-control {
    margin-bottom: 22px;
}

.bh-label {
    display: flex;
    justify-content: space-between;
    align-items: center;

    font-size: 10px;
    letter-spacing: 1px;
    margin-bottom: 12px;
}

.bh-label span:last-child {
    color: #70aaff;
    font-size: 12px;
    font-weight: bold;
}

#blackhole-controls input[type="range"] {
    width: 100%;
    accent-color: #559cff;
    cursor: pointer;
}

.bh-divider {
    height: 1px;
    background: rgba(120, 160, 255, 0.2);
    margin: 20px 0;
}

.bh-info {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 15px;
    font-size: 10px;
    letter-spacing: 1px;
}

.bh-info span {
    color: #7388a8;
}

.bh-info strong {
    font-size: 11px;
    color: #dceaff;
}

.bh-info .bh-active {
    color: #54e5a1;
}

@media (max-width: 600px) {

    #blackhole-controls {
        left: 10px;
        bottom: 10px;
        width: 230px;
        padding: 15px;
    }

}

`;

document.head.appendChild(panelStyle);

// ==========================================
// 12. ПОЛЗУНКИ
// ==========================================

document.querySelector('#massSlider').addEventListener(
    'input',
    (event) => {

        blackHoleMass = Number(event.target.value);

        updateMass();
    }
);

document.querySelector('#speedSlider').addEventListener(
    'input',
    (event) => {

        rotationSpeed = Number(event.target.value);

        updateRotation();
    }
);

// ==========================================
// 13. УПРАВЛЕНИЕ КАМЕРОЙ
// ==========================================

let isDragging = false;

let previousX = 0;
let previousY = 0;

let rotationY = 0;
let rotationX = 0;

let cameraDistance = 12;

canvas.addEventListener('pointerdown', (event) => {

    isDragging = true;

    previousX = event.clientX;
    previousY = event.clientY;

    canvas.setPointerCapture(event.pointerId);

});

canvas.addEventListener('pointermove', (event) => {

    if (!isDragging) return;

    const deltaX = event.clientX - previousX;
    const deltaY = event.clientY - previousY;

    rotationY += deltaX * 0.005;
    rotationX += deltaY * 0.005;

    rotationX = THREE.MathUtils.clamp(
        rotationX,
        -1.2,
        1.2
    );

    previousX = event.clientX;
    previousY = event.clientY;

});

canvas.addEventListener('pointerup', () => {
    isDragging = false;
});

canvas.addEventListener('pointercancel', () => {
    isDragging = false;
});

canvas.addEventListener('wheel', (event) => {

    event.preventDefault();

    cameraDistance += event.deltaY * 0.01;

    cameraDistance = THREE.MathUtils.clamp(
        cameraDistance,
        5,
        30
    );

}, { passive: false });

// ==========================================
// 14. АНИМАЦИЯ
// ==========================================

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();

    // ЗВЁЗДНЫЙ ФОН

    backgroundMaterial.uniforms.time.value = elapsed;

    // АККРЕЦИОННЫЙ ДИСК

    diskMaterial.uniforms.time.value = elapsed;

    disk.rotation.z +=
        0.0015 * rotationSpeed;

    // ФОТОННОЕ КОЛЬЦО

    photonRing.rotation.copy(disk.rotation);

    photonHalo.rotation.copy(disk.rotation);

    // КАМЕРА

    const x = Math.sin(rotationY) * cameraDistance;

    const z = Math.cos(rotationY) * cameraDistance;

    camera.position.set(
        x,
        rotationX * 5 + 3,
        z
    );

    camera.lookAt(0, 0, 0);

    // РЕНДЕР

    renderer.render(scene, camera);
}

updateMass();
updateRotation();

animate();

// ==========================================
// 15. АДАПТАЦИЯ ЭКРАНА
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

});