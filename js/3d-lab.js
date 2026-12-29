
/* =========================================
   01. IMPORT THREE.JS
========================================= */

import * as THREE from "three";


/* =========================================
   02. DOM REFERENCES
========================================= */

const container = document.querySelector("#scene-container");
const status = document.querySelector("#renderer-status");

if (!container) {
    throw new Error("3D scene container not found.");
}


/* =========================================
   03. CREATE THE SCENE
========================================= */

// A scene is the virtual 3D world.

const scene = new THREE.Scene();

scene.background = new THREE.Color("#30233F");


/* =========================================
   04. CREATE THE CAMERA
========================================= */

// PerspectiveCamera simulates human-like perspective.

const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.1,
    200
);

camera.position.set(0, 4.5, 12);

camera.lookAt(0, 1, -2);


/* =========================================
   05. CREATE THE RENDERER
========================================= */

let renderer;

try {

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
    });

} catch (error) {

    console.error("WebGL initialisation failed:", error);

    if (status) {
        status.textContent = "WebGL is unavailable on this device.";
    }

    throw error;
}


// Limit rendering resolution for performance.

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
);

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);


// Modern colour output and tone mapping.

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);


/* =========================================
   06. LIGHTING
========================================= */

// HemisphereLight simulates ambient sky and ground light.

const ambientLight = new THREE.HemisphereLight(
    0xffd7c0,
    0x251b35,
    1.5
);

scene.add(ambientLight);


// Directional sunlight.

const sunlight = new THREE.DirectionalLight(
    0xffb17a,
    2
);

sunlight.position.set(-5, 8, 5);

scene.add(sunlight);


/* =========================================
   07. PROCEDURAL TERRAIN
========================================= */

// A Gaussian peak is a mathematical mountain.

function gaussianPeak(
    x,
    z,
    centerX,
    centerZ,
    height,
    widthX,
    widthZ
) {

    const dx = (x - centerX) / widthX;
    const dz = (z - centerZ) / widthZ;

    return height * Math.exp(
        -0.5 * (dx * dx + dz * dz)
    );

}



/* =========================================
   08. PROCEDURAL NOISE
========================================= */

// Deterministic pseudo-random value at a grid point.

function hash2D(x, z) {

    const value = Math.sin(
        x * 127.1 + z * 311.7 + 74.7
    ) * 43758.5453123;

    return value - Math.floor(value);

}


// Linear interpolation.

function lerp(a, b, t) {

    return a + (b - a) * t;

}


// Smooth interpolation.

function smoothStep(t) {

    return t * t * (3 - 2 * t);

}


// Two-dimensional value noise.

function valueNoise2D(x, z) {

    const x0 = Math.floor(x);
    const z0 = Math.floor(z);

    const x1 = x0 + 1;
    const z1 = z0 + 1;

    const sx = smoothStep(x - x0);
    const sz = smoothStep(z - z0);


    const n00 = hash2D(x0, z0);
    const n10 = hash2D(x1, z0);

    const n01 = hash2D(x0, z1);
    const n11 = hash2D(x1, z1);


    const nx0 = lerp(n00, n10, sx);
    const nx1 = lerp(n01, n11, sx);

    return lerp(nx0, nx1, sz);

}


/* =========================================
   09. FRACTAL BROWNIAN MOTION
========================================= */

// Combine multiple noise frequencies.
//
// Low frequencies create broad variation.
// High frequencies create smaller details.

function fbm(x, z, octaves = 4) {

    let total = 0;

    let amplitude = 0.5;
    let frequency = 1;

    let maximumAmplitude = 0;


    for (let i = 0; i < octaves; i++) {

        total += valueNoise2D(
            x * frequency,
            z * frequency
        ) * amplitude;

        maximumAmplitude += amplitude;

        amplitude *= 0.5;
        frequency *= 2;

    }


    // Normalize the result to approximately 0-1.

    return total / maximumAmplitude;

}


/* =========================================
   10. TERRAIN HEIGHT FUNCTION
========================================= */

function getTerrainHeight(x, z) {

    // Baseline.

    const baseline = -0.65;


    // =====================================
    // GAUSSIAN MOUNTAIN SHAPES
    // =====================================

    let peaks = 0;


    peaks += gaussianPeak(
        x, z,
        -9, -8,
        4.8,
        2.6, 5.2
    );


    peaks += gaussianPeak(
        x, z,
        -1, -11,
        7,
        3.1, 5.8
    );


    peaks += gaussianPeak(
        x, z,
        8, -8,
        5.2,
        2.8, 5.5
    );


    // =====================================
    // PROCEDURAL NOISE
    // =====================================

    // Broad terrain variation.

    const broadNoise = (
        fbm(x * 0.22, z * 0.22) - 0.5
    ) * 1.6;


    // Smaller surface irregularities.

    const detailNoise = (
        fbm(
            x * 0.42 + 17,
            z * 0.42 - 29,
            3
        ) - 0.5
    ) * 0.8;


    // Ridged noise creates sharper mountain features.

    const rawRidge = fbm(
        x * 0.32 - 11,
        z * 0.32 + 23
    );

    const ridgeNoise = (
        1 - Math.abs(2 * rawRidge - 1)
    );


    // =====================================
    // COMBINE THE TERRAIN
    // =====================================

    const mountainInfluence = Math.min(
        1,
        Math.max(0, peaks / 2.5)
    );


    const combinedNoise =
        broadNoise +
        detailNoise +
        (ridgeNoise - 0.5) * 0.9;


    return (
        baseline +
        peaks +
        combinedNoise * mountainInfluence
    );

}


/* =========================================
   09. TERRAIN GEOMETRY GENERATION
========================================= */


// =========================================
// TERRAIN ELEVATION COLOUR SYSTEM
// =========================================

const terrainColorStops = [

    {
        height: -0.8,
        color: new THREE.Color("#15182b")
    },

    {
        height: 0.0,
        color: new THREE.Color("#29243b")
    },

    {
        height: 1.2,
        color: new THREE.Color("#4a314a")
    },

    {
        height: 2.8,
        color: new THREE.Color("#754052")
    },

    {
        height: 4.5,
        color: new THREE.Color("#a9575d")
    },

    {
        height: 6.5,
        color: new THREE.Color("#d17b69")
    }

];


function getTerrainColor(height) {

    const stops = terrainColorStops;

    // Below the minimum elevation.

    if (height <= stops[0].height) {
        return stops[0].color.clone();
    }

    // Above the maximum elevation.

    if (height >= stops[stops.length - 1].height) {
        return stops[stops.length - 1].color.clone();
    }


    // Find the two surrounding colour stops.

    for (let i = 1; i < stops.length; i++) {

        if (height <= stops[i].height) {

            const lower = stops[i - 1];
            const upper = stops[i];

            const amount =
                (height - lower.height) /
                (upper.height - lower.height);


            // Interpolate between the two colours.

            return lower.color.clone().lerp(
                upper.color,
                amount
            );

        }

    }

}




function createProceduralTerrain() {

    // Define the dimensions of our landscape.

    const width = 42;
    const depth = 35;

    // Number of subdivisions.

    const segmentsX = 120;
    const segmentsZ = 100;


    // Storage for vertices and triangle indices.

    const vertices = [];
    const colors = [];
    const indices = [];


    const stepX = width / segmentsX;
    const stepZ = depth / segmentsZ;


    // Generate vertices.

    for (let row = 0; row <= segmentsZ; row++) {

        for (let column = 0; column <= segmentsX; column++) {

            // Calculate horizontal coordinates.

            const x = -width / 2 + column * stepX;

            const z = -22 + row * stepZ;

            const y = getTerrainHeight(x, z);

            // Calculate the colour from elevation.
            const color = getTerrainColor(y);

            // Store position.
            vertices.push(x, y, z);

            // Store RGB colour.
            colors.push(color.r, color.g, color.b);

        }

    }


    // Generate triangle indices.

    const verticesPerRow = segmentsX + 1;

    for (let row = 0; row < segmentsZ; row++) {

        for (
            let column = 0;
            column < segmentsX;
            column++
        ) {

            const a =
                row * verticesPerRow + column;

            const b = a + 1;

            const c =
                a + verticesPerRow;

            const d = c + 1;


            // First triangle.

            indices.push(a, c, b);

            // Second triangle.

            indices.push(b, c, d);

        }

    }


    // Create BufferGeometry.

    const geometry = new THREE.BufferGeometry();


    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );


    geometry.setIndex(indices);


    // Calculate normals for lighting.

    geometry.computeVertexNormals();


    // Create terrain material.

    const material = new THREE.MeshStandardMaterial({

        color: 0xffffff,

        vertexColors: true,

        roughness: 1,

        metalness: 0,

        flatShading: true

    });


    // Combine geometry and material.

    const terrain = new THREE.Mesh(
        geometry,
        material
    );


    terrain.name = "ProceduralMountainTerrain";

    scene.add(terrain);


    console.log("Procedural terrain generated:", {
        vertices: vertices.length / 3,
        triangles: indices.length / 3
    });


    return terrain;

}


// Generate the landscape.

const terrain = createProceduralTerrain();



/* =========================================
   09. THE SUN
========================================= */

const sunGeometry = new THREE.SphereGeometry(
    1.15,
    48,
    32
);

const sunMaterial = new THREE.MeshBasicMaterial({
    color: "#FFAD75"
});

const sun = new THREE.Mesh(
    sunGeometry,
    sunMaterial
);

sun.position.set(3.7, 3.2, -5.5);

scene.add(sun);


/* =========================================
   10. RESPONSIVE RENDERING
========================================= */

function handleResize() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) {
        return;
    }

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );

    render();

}


/* =========================================
   11. RENDER LOOP
========================================= */

function render() {

    renderer.render(
        scene,
        camera
    );

}


// Listen for viewport changes.

window.addEventListener(
    "resize",
    handleResize
);


// Initial render.

render();


/* =========================================
   12. ENGINE INITIALISED
========================================= */

if (status) {

    status.textContent =
        `WebGL renderer ready · Three.js r${THREE.REVISION}`;

}

console.log(
    `3D Sunset Lab initialised successfully. Three.js r${THREE.REVISION}`
);
