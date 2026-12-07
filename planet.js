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

camera.position.set(0, 0, 9);

// ==========================================
// 2. РЕНДЕРЕР
// ==========================================

const canvas = document.querySelector('#planetCanvas');

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ==========================================
// 3. ОСВЕЩЕНИЕ
// ==========================================

const ambientLight = new THREE.AmbientLight(0x263d62, 0.65);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 3.2);
sunLight.position.set(-5, 3, 6);
scene.add(sunLight);

// ==========================================
// 4. ЗВЁЗДНЫЙ ФОН
// ==========================================

const starGeometry = new THREE.BufferGeometry();
const starCount = 4500;
const starPositions = new Float32Array(starCount * 3);

for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;

    starPositions[i3] = (Math.random() - 0.5) * 180;
    starPositions[i3 + 1] = (Math.random() - 0.5) * 100;
    starPositions[i3 + 2] = -Math.random() * 100 - 10;
}

starGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(starPositions, 3)
);

const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
        color: 0xb8d8ff,
        size: 0.11,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true
    })
);

scene.add(stars);

// ==========================================
// 5. ГРУППА ПЛАНЕТЫ
// ==========================================

const planetGroup = new THREE.Group();
scene.add(planetGroup);

// ==========================================
// 6. ШЕЙДЕР ПОВЕРХНОСТИ
// ==========================================

const surfaceMaterial = new THREE.ShaderMaterial({

    uniforms: {
        time: { value: 0 },

        planetMode: { value: 0 },

        color1: { value: new THREE.Color('#174c32') },
        color2: { value: new THREE.Color('#388c52') },
        color3: { value: new THREE.Color('#145b9e') },
        color4: { value: new THREE.Color('#d0d9ca') }
    },

    vertexShader: `
        varying vec3 vPosition;
        varying vec3 vNormal;

        void main() {
            vPosition = position;

            vNormal = normalize(normalMatrix * normal);

            gl_Position = projectionMatrix *
                          modelViewMatrix *
                          vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float time;
        uniform int planetMode;

        uniform vec3 color1;
        uniform vec3 color2;
        uniform vec3 color3;
        uniform vec3 color4;

        varying vec3 vPosition;
        varying vec3 vNormal;

        float hash(vec3 p) {
            p = fract(p * 0.3183099 + vec3(0.1));
            p *= 17.0;

            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);

            f = f * f * (3.0 - 2.0 * f);

            float n000 = hash(i);
            float n100 = hash(i + vec3(1.0, 0.0, 0.0));
            float n010 = hash(i + vec3(0.0, 1.0, 0.0));
            float n110 = hash(i + vec3(1.0, 1.0, 0.0));

            float n001 = hash(i + vec3(0.0, 0.0, 1.0));
            float n101 = hash(i + vec3(1.0, 0.0, 1.0));
            float n011 = hash(i + vec3(0.0, 1.0, 1.0));
            float n111 = hash(i + vec3(1.0, 1.0, 1.0));

            float x00 = mix(n000, n100, f.x);
            float x10 = mix(n010, n110, f.x);
            float x01 = mix(n001, n101, f.x);
            float x11 = mix(n011, n111, f.x);

            return mix(
                mix(x00, x10, f.y),
                mix(x01, x11, f.y),
                f.z
            );
        }

        float fbm(vec3 p) {
            float value = 0.0;
            float amplitude = 0.5;

            for (int i = 0; i < 5; i++) {
                value += noise(p) * amplitude;
                p *= 2.0;
                amplitude *= 0.5;
            }

            return value;
        }

        void main() {

            vec3 p = normalize(vPosition);

            float terrain = fbm(p * 4.0);
            float detail = fbm(p * 13.0);
            float fineDetail = fbm(p * 35.0);

            vec3 color;

            // EARTH
            if (planetMode == 0) {

                float continents = smoothstep(
                    0.43,
                    0.53,
                    terrain + detail * 0.12
                );

                vec3 land = mix(
                    color1,
                    color2,
                    smoothstep(0.45, 0.7, detail)
                );

                land = mix(
                    land,
                    color4,
                    smoothstep(0.68, 0.83, fineDetail) * 0.25
                );

                color = mix(color3, land, continents);

                float latitude = abs(p.y);

                float ice = smoothstep(0.82, 0.96, latitude);

                color = mix(color, color4, ice * 0.9);

            }

            // MARS
            else if (planetMode == 1) {

                color = mix(
                    color1,
                    color2,
                    smoothstep(0.35, 0.68, terrain)
                );

                color = mix(
                    color,
                    color4,
                    smoothstep(0.7, 0.9, detail) * 0.5
                );

                color = mix(
                    color,
                    color3,
                    smoothstep(0.78, 0.95, abs(p.y)) * 0.55
                );

            }

            // ICE WORLD
            else if (planetMode == 2) {

                color = mix(
                    color1,
                    color2,
                    smoothstep(0.25, 0.7, terrain)
                );

                color = mix(
                    color,
                    color3,
                    smoothstep(0.45, 0.75, detail) * 0.45
                );

                color = mix(
                    color,
                    color4,
                    smoothstep(0.5, 0.8, fineDetail) * 0.6
                );

            }

            // LAVA WORLD
            else if (planetMode == 3) {

                float cracks = smoothstep(
                    0.52,
                    0.62,
                    terrain + detail * 0.15
                );

                color = mix(color1, color2, cracks);

                float hotAreas = smoothstep(
                    0.55,
                    0.8,
                    detail
                );

                color = mix(color, color3, hotAreas * 0.8);

                color = mix(
                    color,
                    color4,
                    smoothstep(0.7, 0.9, fineDetail) * hotAreas
                );

            }

            // GAS GIANT
            else {

                float bands = sin(
                    p.y * 42.0 +
                    terrain * 5.0 +
                    detail * 3.0
                );

                float stripes = smoothstep(-0.35, 0.65, bands);

                color = mix(color1, color2, stripes);

                color = mix(
                    color,
                    color3,
                    smoothstep(0.5, 0.9, detail) * 0.5
                );

                color = mix(
                    color,
                    color4,
                    smoothstep(0.7, 0.95, terrain) * 0.35
                );

            }

            // ОСВЕЩЕНИЕ

            vec3 normal = normalize(vNormal);

            vec3 lightDirection = normalize(vec3(-0.6, 0.35, 1.0));

            float diffuse = max(dot(normal, lightDirection), 0.0);

            float lighting = 0.13 + diffuse * 0.95;

            // ЛЁГКИЙ БЛИК

            vec3 viewDirection = vec3(0.0, 0.0, 1.0);

            float specular = pow(
                max(dot(reflect(-lightDirection, normal), viewDirection), 0.0),
                32.0
            );

            color *= lighting;
            color += vec3(0.35, 0.45, 0.6) * specular * 0.15;

            gl_FragColor = vec4(color, 1.0);

        }
    `
});

// ==========================================
// 7. ОСНОВНАЯ СФЕРА
// ==========================================

const planetGeometry = new THREE.SphereGeometry(2, 160, 160);

const planet = new THREE.Mesh(
    planetGeometry,
    surfaceMaterial
);

planetGroup.add(planet);

// ==========================================
// 8. АТМОСФЕРА
// ==========================================

const atmosphereMaterial = new THREE.ShaderMaterial({

    uniforms: {
        atmosphereColor: {
            value: new THREE.Color('#4b9dff')
        }
    },

    vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;

        void main() {

            vec4 mvPosition = modelViewMatrix *
                              vec4(position, 1.0);

            vNormal = normalize(normalMatrix * normal);
            vViewPosition = -mvPosition.xyz;

            gl_Position = projectionMatrix * mvPosition;
        }
    `,

    fragmentShader: `
        uniform vec3 atmosphereColor;

        varying vec3 vNormal;
        varying vec3 vViewPosition;

        void main() {

            vec3 normal = normalize(vNormal);
            vec3 viewDir = normalize(vViewPosition);

            float rim = 1.0 - max(dot(normal, viewDir), 0.0);

            float intensity = pow(rim, 4.0);

            gl_FragColor = vec4(
                atmosphereColor,
                intensity * 0.8
            );
        }
    `,

    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.075, 128, 128),
    atmosphereMaterial
);

planetGroup.add(atmosphere);

// ==========================================
// 9. ОБЛАКА — ПЛАВНЫЕ 3D-ОБЛАКА
// ==========================================

const cloudMaterial = new THREE.ShaderMaterial({

    uniforms: {
        time: { value: 0 }
    },

    vertexShader: `
        varying vec3 vPosition;

        void main() {
            vPosition = normalize(position);

            gl_Position = projectionMatrix *
                          modelViewMatrix *
                          vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float time;
        varying vec3 vPosition;

        float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {

            vec3 i = floor(p);
            vec3 f = fract(p);

            f = f * f * (3.0 - 2.0 * f);

            float n000 = hash(i);
            float n100 = hash(i + vec3(1.0,0.0,0.0));
            float n010 = hash(i + vec3(0.0,1.0,0.0));
            float n110 = hash(i + vec3(1.0,1.0,0.0));

            float n001 = hash(i + vec3(0.0,0.0,1.0));
            float n101 = hash(i + vec3(1.0,0.0,1.0));
            float n011 = hash(i + vec3(0.0,1.0,1.0));
            float n111 = hash(i + vec3(1.0,1.0,1.0));

            float x00 = mix(n000,n100,f.x);
            float x10 = mix(n010,n110,f.x);
            float x01 = mix(n001,n101,f.x);
            float x11 = mix(n011,n111,f.x);

            float y0 = mix(x00,x10,f.y);
            float y1 = mix(x01,x11,f.y);

            return mix(y0,y1,f.z);
        }

        float fbm(vec3 p) {

            float value = 0.0;
            float amplitude = 0.5;

            for(int i = 0; i < 5; i++) {
                value += noise(p) * amplitude;
                p *= 2.0;
                amplitude *= 0.5;
            }

            return value;
        }

        void main() {

            vec3 p = normalize(vPosition);

            p.x += time * 0.012;
            p.z += time * 0.006;

            float n = fbm(p * 12.0);

            float clouds = smoothstep(0.48, 0.68, n);

            clouds *= smoothstep(0.15, 0.35, abs(p.y) + 0.15);

            float alpha = clouds * 0.48;

            gl_FragColor = vec4(
                vec3(0.92, 0.96, 1.0),
                alpha
            );
        }
    `,

    transparent: true,
    depthWrite: false
});

const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(2.025, 128, 128),
    cloudMaterial
);

planetGroup.add(clouds);
// ==========================================
// 10. ТИПЫ ПЛАНЕТ
// ==========================================

const planetPresets = {

    earth: {
        name: 'PLANET EARTH',
        mode: 0,
        color1: '#174c32',
        color2: '#388c52',
        color3: '#145b9e',
        color4: '#d0d9ca',
        atmosphere: '#4b9dff',
        surface: '#388c52'
    },

    mars: {
        name: 'PLANET MARS',
        mode: 1,
        color1: '#682b19',
        color2: '#c15a32',
        color3: '#8b3420',
        color4: '#e7a77a',
        atmosphere: '#ff7044',
        surface: '#c15a32'
    },

    ice: {
        name: 'ICE WORLD',
        mode: 2,
        color1: '#346d91',
        color2: '#8ecce5',
        color3: '#c4e8f5',
        color4: '#ffffff',
        atmosphere: '#8bdfff',
        surface: '#8ecce5'
    },

    lava: {
        name: 'LAVA WORLD',
        mode: 3,
        color1: '#2d1010',
        color2: '#9b2414',
        color3: '#e94d13',
        color4: '#ffbd45',
        atmosphere: '#ff501e',
        surface: '#e94d13'
    },

    gas: {
        name: 'GAS GIANT',
        mode: 4,
        color1: '#593e2b',
        color2: '#c18c58',
        color3: '#e0ba85',
        color4: '#f1d9ae',
        atmosphere: '#e9b879',
        surface: '#c18c58'
    }

};

// ==========================================
// 11. ВЫБОР ПЛАНЕТЫ
// ==========================================

function setPlanet(type) {

    const preset = planetPresets[type];

    if (!preset) return;

    surfaceMaterial.uniforms.planetMode.value = preset.mode;

    surfaceMaterial.uniforms.color1.value.set(preset.color1);
    surfaceMaterial.uniforms.color2.value.set(preset.color2);
    surfaceMaterial.uniforms.color3.value.set(preset.color3);
    surfaceMaterial.uniforms.color4.value.set(preset.color4);

    atmosphereMaterial.uniforms.atmosphereColor.value.set(
        preset.atmosphere
    );

    document.querySelector('#surfaceColor').value = preset.surface;
    document.querySelector('#atmosphereColor').value = preset.atmosphere;
    document.querySelector('#planetName').textContent = preset.name;

    document.querySelectorAll('.type-btn').forEach(button => {

        button.classList.toggle(
            'active',
            button.dataset.type === type
        );

    });

}

// ==========================================
// 12. ОБРАБОТЧИКИ ТИПОВ ПЛАНЕТ
// ==========================================

document.querySelectorAll('.type-btn').forEach(button => {

    button.addEventListener('click', () => {
        setPlanet(button.dataset.type);
    });

});

// ==========================================
// 13. НАСТРОЙКА РАЗМЕРА
// ==========================================

const sizeSlider = document.querySelector('#sizeSlider');

sizeSlider.addEventListener('input', () => {

    const size = Number(sizeSlider.value);

    planetGroup.scale.setScalar(size);

    document.querySelector('#sizeValue').textContent =
        size.toFixed(1) + 'x';

});

// ==========================================
// 14. СКОРОСТЬ ВРАЩЕНИЯ
// ==========================================

let rotationSpeed = 1;

const rotationSlider = document.querySelector('#rotationSlider');

rotationSlider.addEventListener('input', () => {

    rotationSpeed = Number(rotationSlider.value);

    document.querySelector('#rotationValue').textContent =
        rotationSpeed.toFixed(1) + 'x';

});

// ==========================================
// 15. ИЗМЕНЕНИЕ ЦВЕТА
// ==========================================

document.querySelector('#surfaceColor').addEventListener(
    'input',
    (event) => {

        const color = new THREE.Color(event.target.value);

        surfaceMaterial.uniforms.color2.value.copy(color);

    }
);

// ==========================================
// 16. АТМОСФЕРА
// ==========================================

const atmosphereToggle = document.querySelector('#atmosphereToggle');

atmosphereToggle.addEventListener('change', () => {

    atmosphere.visible = atmosphereToggle.checked;

});

// ==========================================
// 17. ЦВЕТ АТМОСФЕРЫ
// ==========================================

document.querySelector('#atmosphereColor').addEventListener(
    'input',
    (event) => {

        atmosphereMaterial.uniforms.atmosphereColor.value.set(
            event.target.value
        );

    }
);

// ==========================================
// 18. ОБЛАКА
// ==========================================

const cloudsToggle = document.querySelector('#cloudsToggle');

cloudsToggle.addEventListener('change', () => {

    clouds.visible = cloudsToggle.checked;

});

// ==========================================
// 19. СОХРАНЕНИЕ ПЛАНЕТЫ
// ==========================================

document.querySelector('#savePlanet').addEventListener(
    'click',
    () => {

        const data = {

            type: document.querySelector('.type-btn.active')
                ?.dataset.type || 'earth',

            size: sizeSlider.value,

            rotationSpeed: rotationSlider.value,

            surfaceColor:
                document.querySelector('#surfaceColor').value,

            atmosphere:
                atmosphereToggle.checked,

            atmosphereColor:
                document.querySelector('#atmosphereColor').value,

            clouds:
                cloudsToggle.checked

        };

        const blob = new Blob(
            [JSON.stringify(data, null, 4)],
            { type: 'application/json' }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;
        link.download = 'my-planet.json';

        link.click();

        URL.revokeObjectURL(url);

        document.querySelector('#saveStatus').textContent =
            'PLANET CONFIGURATION SAVED';

    }
);

// ==========================================
// 20. УПРАВЛЕНИЕ КАМЕРОЙ
// ==========================================

let isDragging = false;

let previousX = 0;
let previousY = 0;

let rotationX = 0;
let rotationY = 0;

let cameraDistance = 9;

canvas.addEventListener('pointerdown', (event) => {

    isDragging = true;

    previousX = event.clientX;
    previousY = event.clientY;

    canvas.setPointerCapture(event.pointerId);

});

canvas.addEventListener('pointermove', (event) => {

    if (!isDragging) return;

    const dx = event.clientX - previousX;
    const dy = event.clientY - previousY;

    rotationY += dx * 0.005;
    rotationX += dy * 0.005;

    rotationX = THREE.MathUtils.clamp(
        rotationX,
        -1.3,
        1.3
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
        4,
        20
    );

}, { passive: false });

// ==========================================
// 21. АНИМАЦИЯ
// ==========================================

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // ВРАЩЕНИЕ ПЛАНЕТЫ
    // На максимальной скорости оборот будет занимать около 2.1 секунды.

    planetGroup.rotation.y += delta * rotationSpeed * 1.0;

    planetGroup.rotation.x = rotationX;

    // ОБЛАКА

    clouds.rotation.y += delta * rotationSpeed * 0.35;

    cloudMaterial.uniforms.time.value = elapsed;

    // ЗВЁЗДЫ

    stars.rotation.y += delta * 0.003;

    // КАМЕРА

    const x = Math.sin(rotationY) * cameraDistance;
    const z = Math.cos(rotationY) * cameraDistance;

    camera.position.set(x, 0, z);

    camera.lookAt(0, 0, 0);

    // РЕНДЕР

    renderer.render(scene, camera);

}

setPlanet('earth');

animate();

// ==========================================
// 22. ИЗМЕНЕНИЕ РАЗМЕРА ОКНА
// ==========================================

window.addEventListener('resize', () => {

    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

});