
/* =========================================
   01. IMPORT THREE.JS
========================================= */

import * as THREE from "three";

import { ShaderPass } from
    "three/addons/postprocessing/ShaderPass.js";

import { Reflector } from
    "three/addons/objects/Reflector.js";

import { EffectComposer } from
    "three/addons/postprocessing/EffectComposer.js";

import { RenderPass } from
    "three/addons/postprocessing/RenderPass.js";

import { UnrealBloomPass } from
    "three/addons/postprocessing/UnrealBloomPass.js";

import { OutputPass } from
    "three/addons/postprocessing/OutputPass.js";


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

const scene = new THREE.Scene();

/* =========================================
   ATMOSPHERIC FOG
========================================= */

/* =========================================
   ATMOSPHERIC ENVIRONMENT
========================================= */

// Background fallback.

scene.background = new THREE.Color("#171629");

// Atmospheric horizon colour.

const sunsetFogColor = new THREE.Color("#684057");

// Exponential atmospheric fog.

scene.fog = new THREE.FogExp2(
    sunsetFogColor,
    0.018
);


/* =========================================
   PROCEDURAL SKY DOME
========================================= */

// Each stop represents a vertical position in the sky.


const skyGradientStops = [

    {
        height: -1.0,
        color: new THREE.Color("#171322")
    },

    {
        height: -0.12,
        color: new THREE.Color("#3C263F")
    },

    {
        height: 0.02,
        color: new THREE.Color("#B75C62")
    },

    {
        height: 0.07,
        color: new THREE.Color("#E58A68")
    },

    {
        height: 0.13,
        color: new THREE.Color("#925273")
    },

    {
        height: 0.22,
        color: new THREE.Color("#403253")
    },

    {
        height: 0.40,
        color: new THREE.Color("#151A30")
    },

    {
        height: 1.0,
        color: new THREE.Color("#101528")
    }

];


/* =========================================
   NIGHT SKY PALETTE
========================================= */

const nightSkyGradientStops = [

    {
        height: -1.0,
        color: new THREE.Color("#03040B")
    },

    {
        height: -0.12,
        color: new THREE.Color("#070B1B")
    },

    {
        height: 0.02,
        color: new THREE.Color("#0D1530")
    },

    {
        height: 0.07,
        color: new THREE.Color("#14203D")
    },

    {
        height: 0.13,
        color: new THREE.Color("#1B2544")
    },

    {
        height: 0.22,
        color: new THREE.Color("#1A2140")
    },

    {
        height: 0.40,
        color: new THREE.Color("#10182F")
    },

    {
        height: 1.0,
        color: new THREE.Color("#080D1C")
    }

];


// Interpolate colours according to vertical position.


/* =========================================
   SKY GRADIENT INTERPOLATION
========================================= */

function sampleSkyGradient(height, stops, target) {

    const first = stops[0];

    const last = stops[stops.length - 1];


    if (height <= first.height) {
        return target.copy(first.color);
    }

    if (height >= last.height) {
        return target.copy(last.color);
    }


    for (let i = 1; i < stops.length; i++) {

        if (height <= stops[i].height) {

            const lower = stops[i - 1];

            const upper = stops[i];


            const amount =
                (height - lower.height) /
                (upper.height - lower.height);


            return target.copy(lower.color).lerp(
                upper.color,
                amount
            );

        }

    }


    return target.copy(last.color);

}


// Used when initially generating the sky dome.

function getSkyGradientColor(height) {

    return sampleSkyGradient(
        height,
        skyGradientStops,
        new THREE.Color()
    );

}



// Build the actual sky sphere.

function createSkyDome() {

    const radius = 100;


    // Generate spherical geometry.

    const geometry = new THREE.SphereGeometry(
        radius,
        64,
        32
    );


    const positions = geometry.attributes.position;

    const colors = new Float32Array(
        positions.count * 3
    );


    // Assign a gradient colour to every vertex.

    for (let i = 0; i < positions.count; i++) {

        const normalizedHeight = THREE.MathUtils.clamp(
            positions.getY(i) / radius,
            -1,
            1
        );


        const color = getSkyGradientColor(
            normalizedHeight
        );


        colors[i * 3] = color.r;

        colors[i * 3 + 1] = color.g;

        colors[i * 3 + 2] = color.b;

    }


    geometry.setAttribute(
        "color",
        new THREE.BufferAttribute(colors, 3)
    );


    // Basic material prevents scene lights
    // from changing the sky gradient.

    const material = new THREE.MeshBasicMaterial({

        vertexColors: true,

        side: THREE.BackSide,

        depthWrite: false,

        fog: false,

        toneMapped: false

    });


    const sky = new THREE.Mesh(
        geometry,
        material
    );


    sky.name = "ProceduralSunsetSky";

    sky.renderOrder = -1000;


    scene.add(sky);


    console.log("Procedural sky dome generated:", {

        vertices: positions.count,

        gradientStops: skyGradientStops.length,

        radius

    });


    return sky;

}


// Create the sky once.

const skyDome = createSkyDome();



/* =========================================
   18. PROCEDURAL STAR FIELD
========================================= */

// Generate a spherical distribution of stars.

function createStarLayer(
    count,
    size,
    color,
    radius = 88
) {

    const positions = new Float32Array(
        count * 3
    );


    for (let i = 0; i < count; i++) {

        // Generate an upper-hemisphere direction.

        const vertical = THREE.MathUtils.randFloat(
            0.05,
            0.98
        );

        const angle = Math.random() * Math.PI * 2;


        const horizontal = Math.sqrt(
            1 - vertical * vertical
        );


        const x = Math.cos(angle) * horizontal;

        const y = vertical;

        const z = Math.sin(angle) * horizontal;


        // Place the star on the sky sphere.

        positions[i * 3] = x * radius;

        positions[i * 3 + 1] = y * radius;

        positions[i * 3 + 2] = z * radius;

    }


    // Create geometry.

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
    );


    // Create point material.

    const material = new THREE.PointsMaterial({

        color: color,

        size: size,

        sizeAttenuation: true,

        transparent: true,

        opacity: 0,

        depthWrite: false,

        depthTest: true,

        blending: THREE.AdditiveBlending,

        fog: false,

        toneMapped: false

    });


    // Create the star points.

    const stars = new THREE.Points(
        geometry,
        material
    );


    stars.frustumCulled = false;

    scene.add(stars);


    return stars;

}


// Create two layers of stars.

function createStarField() {

    const smallStars = createStarLayer(
        420,
        0.13,
        "#C9D8FF"
    );


    const brightStars = createStarLayer(
        65,
        0.23,
        "#FFF1D5"
    );


    console.log("Procedural star field generated:", {

        smallStars: 420,

        brightStars: 65,

        total: 485

    });


    return {
        smallStars,
        brightStars
    };

}


// Generate the star field once.

const starField = createStarField();
/* =========================================
   21. ATMOSPHERIC PARTICLE SYSTEM
========================================= */

// Atmospheric particle colour palette.

const atmosphericDayColor = new THREE.Color("#B87A72");

const atmosphericNightColor = new THREE.Color("#7183A8");


function createAtmosphericParticles() {

    const particleCount = 1500;

    const positions = new Float32Array(
        particleCount * 3
    );


    // Distribute particles throughout the landscape.

    for (let i = 0; i < particleCount; i++) {

        const x = THREE.MathUtils.randFloat(-13, 13);

        const y = THREE.MathUtils.randFloat(0.0, 1.3);

        const z = THREE.MathUtils.randFloat(-2, 10);

        positions[i * 3] = x;

        positions[i * 3 + 1] = y;

        positions[i * 3 + 2] = z;

    }


    // Preserve original positions.

    const basePositions = positions.slice();


    // =========================================
    // INDIVIDUAL PARTICLE MOTION DATA
    // =========================================

    const particleMotion = [];

    for (let i = 0; i < particleCount; i++) {

        particleMotion.push({

            phase: Math.random() * Math.PI * 2,

            speed: THREE.MathUtils.randFloat(0.18, 0.42),

            driftX: THREE.MathUtils.randFloat(0.045, 0.12),

            driftY: THREE.MathUtils.randFloat(0.012, 0.035),

            driftZ: THREE.MathUtils.randFloat(0.035, 0.09)

        });

    }


    // =========================================
    // CREATE PARTICLE GEOMETRY
    // =========================================

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
    );


    // =========================================
    // CREATE PARTICLE MATERIAL
    // =========================================

    const material = new THREE.PointsMaterial({

        color: atmosphericDayColor,

        size: 0.045,

        sizeAttenuation: true,

        transparent: true,

        opacity: 0.20,

        depthWrite: false,

        depthTest: true,

        blending: THREE.NormalBlending,

        fog: true,

        toneMapped: false

    });


    // =========================================
    // CREATE PARTICLE SYSTEM
    // =========================================

    const particles = new THREE.Points(
        geometry,
        material
    );


    // Store motion data.

    particles.userData.basePositions = basePositions;

    particles.userData.motion = particleMotion;

    particles.userData.particleCount = particleCount;


    particles.name = "AtmosphericParticles";

    particles.frustumCulled = false;


    scene.add(particles);


    console.log("Atmospheric particle system generated:", {
        particleCount,
        particleSize: 0.045,
        opacity: 0.20
    });


    return particles;

}


// Create atmospheric particles exactly once.

const atmosphericParticles = createAtmosphericParticles();


// =========================================
// UPDATE ATMOSPHERIC PARTICLES
// =========================================

function updateAtmosphericParticles(elapsedTime) {

    const positionAttribute =
        atmosphericParticles.geometry.attributes.position;

    const basePositions =
        atmosphericParticles.userData.basePositions;

    const motion =
        atmosphericParticles.userData.motion;


    const activeParticleCount = Math.min(
        motion.length,
        atmosphericParticles.geometry.drawRange.count
    );

    for (let i = 0; i < activeParticleCount; i++) {

        const index = i * 3;

        const particle = motion[i];

        const time =
            elapsedTime * particle.speed + particle.phase;


        // Horizontal drifting.

        const x =
            basePositions[index] +
            Math.sin(time) * particle.driftX;


        // Vertical floating.

        const y =
            basePositions[index + 1] +
            Math.cos(time * 0.8) * particle.driftY;


        // Depth movement.

        const z =
            basePositions[index + 2] +
            Math.sin(time * 0.65 + particle.phase) *
            particle.driftZ;


        positionAttribute.setXYZ(
            i,
            x,
            y,
            z
        );

    }


    // Update GPU buffer.

    positionAttribute.needsUpdate = true;

}

/* =========================================
   04. CREATE THE CAMERA
========================================= */

const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.1,
    200
);
// =========================================
// CINEMATIC FIELD OF VIEW
// =========================================

const cameraStartFov = camera.fov;

const cameraEndFov = 38;

// =========================================
// CINEMATIC CAMERA ROLL
// =========================================

const cameraStartRoll = 0;

const cameraEndRoll = THREE.MathUtils.degToRad(-0.6);

// =========================================
// CAMERA START AND END POSITIONS
// =========================================

const cameraStartPosition = new THREE.Vector3(
    0,
    4.5,
    12
);

const cameraEndPosition = new THREE.Vector3(
    1.0,
    3.7,
    8.5
);


// =========================================
// CURVED CAMERA TRAJECTORY
// =========================================

const cameraPath = new THREE.CatmullRomCurve3([

    cameraStartPosition,

    new THREE.Vector3(1.4, 4.25, 11),

    new THREE.Vector3(2.5, 3.95, 9.5),

    cameraEndPosition

], false, "centripetal");


// =========================================
// CAMERA LOOK-AT TARGETS
// =========================================

const cameraStartTarget = new THREE.Vector3(
    0,
    1,
    -2
);

const cameraEndTarget = new THREE.Vector3(
    0.4,
    0.65,
    -1.5
);

const currentCameraTarget = new THREE.Vector3();


// =========================================
// DYNAMIC CAMERA FRAMING
// =========================================

const cameraTargetPath = new THREE.CatmullRomCurve3([

    cameraStartTarget,

    new THREE.Vector3(0.5, 0.95, -2),

    new THREE.Vector3(1.0, 0.8, -1.8),

    cameraEndTarget

], false, "centripetal");


// =========================================
// INITIALISE CAMERA
// =========================================

camera.position.copy(cameraStartPosition);

camera.lookAt(cameraStartTarget);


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


// Rendering resolution.

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1.5)
);

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);


// Colour management.

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);


// =========================================
// POST-PROCESSING PIPELINE
// =========================================

// Create the post-processing composer.

const composer = new EffectComposer(renderer);


// First pass: render the complete scene.

const renderPass = new RenderPass(
    scene,
    camera
);

composer.addPass(renderPass);


// Second pass: cinematic bloom.

const bloomPass = new UnrealBloomPass(

    new THREE.Vector2(
        container.clientWidth,
        container.clientHeight
    ),

    0.85,  // Bloom strength
    0.35,  // Bloom radius
    0.78   // Brightness threshold

);

composer.addPass(bloomPass);


/* =========================================
   CINEMATIC COLOUR GRADING
========================================= */

const colorGradePass = new ShaderPass({

    uniforms: {

        // Previous rendering pipeline output.
        tDiffuse: { value: null },


        // Overall brightness.
        uExposure: { value: 1.0 },


        // Contrast control.
        uContrast: { value: 1.06 },


        // Colour intensity.
        uSaturation: { value: 1.08 },


        // Shadow colour treatment.
        uShadowTint: {
            value: new THREE.Vector3(
                0.90,
                0.94,
                1.08
            )
        },


        // Highlight colour treatment.
        uHighlightTint: {
            value: new THREE.Vector3(
                1.08,
                0.96,
                0.84
            )
        },


        // Strength of split toning.
        uShadowStrength: { value: 0.15 },

        uHighlightStrength: { value: 0.10 }

    },


    // Pass UV coordinates to the fragment shader.

    vertexShader: `

        varying vec2 vUv;

        void main() {

            vUv = uv;

            gl_Position =
                projectionMatrix *
                modelViewMatrix *
                vec4(position, 1.0);

        }

    `,


    // Apply cinematic colour adjustments.

    fragmentShader: `

        uniform sampler2D tDiffuse;

        uniform float uExposure;
        uniform float uContrast;
        uniform float uSaturation;

        uniform vec3 uShadowTint;
        uniform vec3 uHighlightTint;

        uniform float uShadowStrength;
        uniform float uHighlightStrength;

        varying vec2 vUv;


        void main() {

            // =================================
            // 01. SAMPLE INPUT IMAGE
            // =================================

            vec3 color = texture2D(
                tDiffuse,
                vUv
            ).rgb;


            // =================================
            // 02. EXPOSURE
            // =================================

            color *= uExposure;


            // =================================
            // 03. CONTRAST
            // =================================

            color = (
                color - vec3(0.5)
            ) * uContrast + vec3(0.5);

            color = max(
                color,
                vec3(0.0)
            );


            // =================================
            // 04. LUMINANCE
            // =================================

            float luminance = dot(
                color,
                vec3(0.2126, 0.7152, 0.0722)
            );


            // =================================
            // 05. SHADOW TONING
            // =================================

            float shadowMask = 1.0 - smoothstep(
                0.04,
                0.48,
                luminance
            );

            vec3 shadowGrade = color * uShadowTint;

            color = mix(
                color,
                shadowGrade,
                shadowMask * uShadowStrength
            );


            // =================================
            // 06. HIGHLIGHT TONING
            // =================================

            float highlightMask = smoothstep(
                0.45,
                0.90,
                luminance
            );

            vec3 highlightGrade = color * uHighlightTint;

            color = mix(
                color,
                highlightGrade,
                highlightMask * uHighlightStrength
            );


            // =================================
            // 07. SATURATION
            // =================================

            float finalLuminance = dot(
                color,
                vec3(0.2126, 0.7152, 0.0722)
            );

            vec3 grayscale = vec3(
                finalLuminance
            );

            color = mix(
                grayscale,
                color,
                uSaturation
            );


            // =================================
            // 08. FINAL OUTPUT
            // =================================

            gl_FragColor = vec4(
                color,
                1.0
            );

        }

    `

});


// Insert colour grading into the pipeline.

composer.addPass(colorGradePass);

console.log("Cinematic colour grading initialised.");



// Final pass: colour-space conversion and tone mapping.

const outputPass = new OutputPass();

composer.addPass(outputPass);


// Match composer resolution to the renderer.

composer.setPixelRatio(renderer.getPixelRatio());

composer.setSize(
    container.clientWidth,
    container.clientHeight
);


console.log("Post-processing pipeline initialised.");


/* =========================================
   06. LIGHTING
========================================= */

// Ambient sky and ground illumination.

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
   07. GAUSSIAN MOUNTAIN FUNCTION
========================================= */

// A Gaussian peak creates a smooth mountain shape.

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

// Deterministic pseudo-random value.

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


    return total / maximumAmplitude;

}


/* =========================================
   10. TERRAIN HEIGHT FUNCTION
========================================= */

function getTerrainHeight(x, z) {

    const baseline = -0.65;


    // Gaussian mountain shapes.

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


    // Ridged noise.

    const rawRidge = fbm(
        x * 0.32 - 11,
        z * 0.32 + 23
    );

    const ridgeNoise = (
        1 - Math.abs(2 * rawRidge - 1)
    );


    // Combine noise layers.

    const mountainInfluence = Math.min(
        1,
        Math.max(0, peaks / 2.5)
    );


    const combinedNoise =
        broadNoise +
        detailNoise +
        (ridgeNoise - 0.5) * 0.9;



    // =====================================
    // FOREGROUND LAKE BASIN
    // =====================================

    // Calculate the natural terrain height first.

    const naturalHeight =
        baseline +
        peaks +
        combinedNoise * mountainInfluence;


    // Lake centre.

    const lakeCenterZ = 5.5;


    // Normalised distance from the lake centre.

    const basinX = x / 19;

    const basinZ = (z - lakeCenterZ) / 8;


    // Smooth Gaussian basin mask.

    const basinMask = Math.exp(
        -0.5 * (
            basinX * basinX +
            basinZ * basinZ
        )
    );


    // Carve the terrain downwards.

    const lakeDepression = 1.8 * basinMask;


    // Final terrain height.

    return naturalHeight - lakeDepression;


}


/* =========================================
   11. ELEVATION COLOUR SYSTEM
========================================= */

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


    if (height <= stops[0].height) {
        return stops[0].color.clone();
    }


    if (height >= stops[stops.length - 1].height) {
        return stops[stops.length - 1].color.clone();
    }


    for (let i = 1; i < stops.length; i++) {

        if (height <= stops[i].height) {

            const lower = stops[i - 1];

            const upper = stops[i];

            const amount =
                (height - lower.height) /
                (upper.height - lower.height);


            return lower.color.clone().lerp(
                upper.color,
                amount
            );

        }

    }

    return stops[stops.length - 1].color.clone();

}


/* =========================================
   12. PROCEDURAL SURFACE TEXTURES
========================================= */

function createProceduralSurfaceTextures(size = 256) {

    // Create texture canvases.

    const colorCanvas = document.createElement("canvas");

    const bumpCanvas = document.createElement("canvas");


    colorCanvas.width = size;
    colorCanvas.height = size;

    bumpCanvas.width = size;
    bumpCanvas.height = size;


    const colorContext = colorCanvas.getContext("2d");

    const bumpContext = bumpCanvas.getContext("2d");


    if (!colorContext || !bumpContext) {
        throw new Error(
            "Unable to create procedural texture canvases."
        );
    }


    const colorImage = colorContext.createImageData(size, size);

    const bumpImage = bumpContext.createImageData(size, size);


    // Generate every texture pixel.

    for (let y = 0; y < size; y++) {

        for (let x = 0; x < size; x++) {

            const u = x / (size - 1);

            const v = y / (size - 1);


            // Broad variation.

            const broad = fbm(
                u * 12 + 5,
                v * 12 + 13,
                3
            );


            // Fine surface details.

            const fine = fbm(
                u * 55 - 17,
                v * 55 + 29,
                2
            );


            // Fine grain.

            const grain = hash2D(
                x + 1200,
                y - 800
            );


            // Combine the noise layers.

            const pattern = Math.max(
                0,
                Math.min(
                    1,
                    broad * 0.55 +
                    fine * 0.30 +
                    grain * 0.15
                )
            );


            const pixelIndex = (y * size + x) * 4;


            // Colour texture.

            const brightness = 0.82 + pattern * 0.18;

            colorImage.data[pixelIndex] =
                Math.round(244 * brightness);

            colorImage.data[pixelIndex + 1] =
                Math.round(235 * brightness);

            colorImage.data[pixelIndex + 2] =
                Math.round(246 * brightness);

            colorImage.data[pixelIndex + 3] = 255;


            // Bump texture.

            const heightValue = Math.round(
                55 + pattern * 190
            );

            bumpImage.data[pixelIndex] = heightValue;

            bumpImage.data[pixelIndex + 1] = heightValue;

            bumpImage.data[pixelIndex + 2] = heightValue;

            bumpImage.data[pixelIndex + 3] = 255;

        }

    }


    // Write the generated pixel data.

    colorContext.putImageData(colorImage, 0, 0);

    bumpContext.putImageData(bumpImage, 0, 0);


    // Convert canvases into Three.js textures.

    const colorTexture = new THREE.CanvasTexture(colorCanvas);

    const bumpTexture = new THREE.CanvasTexture(bumpCanvas);

    // Repeat the texture across the terrain.

    colorTexture.wrapS = THREE.RepeatWrapping;
    colorTexture.wrapT = THREE.RepeatWrapping;

    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;

    // Increase texture frequency.

    colorTexture.repeat.set(3, 3);
    bumpTexture.repeat.set(3, 3);


    // Configure colour spaces.

    colorTexture.colorSpace = THREE.SRGBColorSpace;

    bumpTexture.colorSpace = THREE.NoColorSpace;


    // Anisotropic filtering.

    const anisotropy = Math.min(
        renderer.capabilities.getMaxAnisotropy(),
        8
    );

    colorTexture.anisotropy = anisotropy;

    bumpTexture.anisotropy = anisotropy;


    return {
        colorTexture,
        bumpTexture
    };

}


/* =========================================
   13. BAKED LIGHTING GENERATOR
========================================= */

function createBakedLightMap(
    size = 256,
    width = 42,
    depth = 35
) {

    // Create a canvas to store baked illumination.

    const canvas = document.createElement("canvas");

    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Unable to create baked lightmap.");
    }

    const image = context.createImageData(size, size);


    // Fixed light direction.
    // This represents our static baseline sunlight.

    const lightDirection = new THREE.Vector3(
        -5,
        8,
        5
    ).normalize();


    // Reusable surface normal.

    const normal = new THREE.Vector3();


    // Small sampling distance for numerical derivatives.

    const epsilon = 0.15;


    // Generate illumination for every texel.

    for (let py = 0; py < size; py++) {

        for (let px = 0; px < size; px++) {

            // Map texture pixel to terrain coordinates.

            const u = px / (size - 1);

            const row = py / (size - 1);

            const x = -width / 2 + u * width;

            const z = -22 + row * depth;


            // Estimate terrain gradient.

            const heightLeft = getTerrainHeight(
                x - epsilon,
                z
            );

            const heightRight = getTerrainHeight(
                x + epsilon,
                z
            );

            const heightBack = getTerrainHeight(
                x,
                z - epsilon
            );

            const heightFront = getTerrainHeight(
                x,
                z + epsilon
            );


            const derivativeX =
                (heightRight - heightLeft) /
                (2 * epsilon);

            const derivativeZ =
                (heightFront - heightBack) /
                (2 * epsilon);


            // Calculate surface normal.

            normal.set(
                -derivativeX,
                1,
                -derivativeZ
            ).normalize();


            // Lambertian diffuse illumination.

            const diffuse = Math.max(
                0,
                normal.dot(lightDirection)
            );


            // Combine ambient and directional illumination.

            const ambient = 0.38;

            const illumination = THREE.MathUtils.clamp(
                ambient + diffuse * 0.62,
                0,
                1
            );


            // Add a subtle warm sunset tint.

            const red = illumination;

            const green = illumination * 0.82;

            const blue = illumination * 0.68;


            // Store linear RGB values.

            const index = (py * size + px) * 4;

            image.data[index] = Math.round(red * 255);

            image.data[index + 1] =
                Math.round(green * 255);

            image.data[index + 2] =
                Math.round(blue * 255);

            image.data[index + 3] = 255;

        }

    }


    // Write baked illumination into the canvas.

    context.putImageData(image, 0, 0);


    // Convert canvas into a Three.js texture.

    const lightMap = new THREE.CanvasTexture(canvas);


    // Lightmaps contain illumination data,
    // rather than ordinary display colours.

    lightMap.colorSpace = THREE.LinearSRGBColorSpace;


    // Keep the same UV orientation as the terrain.

    lightMap.channel = 0;


    lightMap.anisotropy = Math.min(
        renderer.capabilities.getMaxAnisotropy(),
        8
    );


    console.log("Baked lightmap generated:", {
        resolution: `${size} × ${size}`,
        lightDirection: lightDirection.toArray(),
        method: "Precomputed directional illumination"
    });


    return lightMap;

}


/* =========================================
   13. PROCEDURAL TERRAIN GENERATION
========================================= */

function createProceduralTerrain() {

    // Terrain dimensions.

    const width = 42;

    const depth = 35;

    const segmentsX = 120;

    const segmentsZ = 100;


    // Geometry data.

    const vertices = [];

    const uvs = [];

    const indices = [];


    const stepX = width / segmentsX;

    const stepZ = depth / segmentsZ;


    /* -------------------------------------
       A. GENERATE VERTICES AND UV COORDINATES
    -------------------------------------- */

    for (let row = 0; row <= segmentsZ; row++) {

        for (let column = 0; column <= segmentsX; column++) {

            const x = -width / 2 + column * stepX;

            const z = -22 + row * stepZ;


            // Calculate terrain elevation.

            const y = getTerrainHeight(x, z);


            // Store vertex position.

            vertices.push(x, y, z);


            // Generate UV coordinates.

            const u = column / segmentsX;

            const v = 1 - row / segmentsZ;

            uvs.push(u, v);

        }

    }


    /* -------------------------------------
       B. GENERATE TRIANGLE INDICES
    -------------------------------------- */

    const verticesPerRow = segmentsX + 1;


    for (let row = 0; row < segmentsZ; row++) {

        for (let column = 0; column < segmentsX; column++) {

            const a = row * verticesPerRow + column;

            const b = a + 1;

            const c = a + verticesPerRow;

            const d = c + 1;


            // Two triangles per grid cell.

            indices.push(a, c, b);

            indices.push(b, c, d);

        }

    }


    /* -------------------------------------
       C. CREATE BUFFER GEOMETRY
    -------------------------------------- */

    const geometry = new THREE.BufferGeometry();


    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
    );


    geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(uvs, 2)
    );


    geometry.setIndex(indices);


    // Calculate surface normals.

    geometry.computeVertexNormals();


    /* -------------------------------------
       D. SLOPE-BASED VERTEX COLOURS
    -------------------------------------- */

    const positions = geometry.attributes.position;

    const normals = geometry.attributes.normal;

    const colors = [];


    const rockColor = new THREE.Color("#817486");


    for (let i = 0; i < positions.count; i++) {

        const elevation = positions.getY(i);


        const normalY = THREE.MathUtils.clamp(
            normals.getY(i),
            0,
            1
        );


        // Calculate steepness.

        const slope = 1 - normalY;


        // Determine rock blending.

        const transition = THREE.MathUtils.clamp(
            (slope - 0.18) / 0.54,
            0,
            1
        );


        const rockBlend = smoothStep(transition) * 0.48;


        // Elevation-based colour.

        const finalColor = getTerrainColor(elevation);


        // Blend steep slopes with rock colour.

        finalColor.lerp(
            rockColor,
            rockBlend
        );


        // Store RGB values.

        colors.push(
            finalColor.r,
            finalColor.g,
            finalColor.b
        );

    }


    geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );


    /* -------------------------------------
       E. CREATE PROCEDURAL TEXTURES
    -------------------------------------- */

    const textures = createProceduralSurfaceTextures(256);

    // Generate precomputed terrain illumination.

    const lightMap = createBakedLightMap(
        128,
        width,
        depth
    );


    /* -------------------------------------
       F. CREATE TERRAIN MATERIAL
    -------------------------------------- */


    const material = new THREE.MeshStandardMaterial({

        color: 0xffffff,

        // Existing elevation and slope colours.
        vertexColors: true,

        // Procedural surface appearance.
        map: textures.colorTexture,

        bumpMap: textures.bumpTexture,

        bumpScale: 0.14,

        // Newly generated baked illumination.
        lightMap: lightMap,

        lightMapIntensity: 0.8,

        // Material properties.
        roughness: 0.96,

        metalness: 0,

        flatShading: true

});



    /* -------------------------------------
       G. CREATE TERRAIN MESH
    -------------------------------------- */

    const terrain = new THREE.Mesh(
        geometry,
        material
    );


    terrain.name = "ProceduralMountainTerrain";

    scene.add(terrain);


    /* -------------------------------------
       H. GENERATION STATISTICS
    -------------------------------------- */

    console.log("Procedural terrain generated:", {

        vertices: positions.count,

        triangles: indices.length / 3,

        uvCoordinates: uvs.length / 2,

        textureResolution: "256 × 256",

        surfaceTextures: 2

    });


    return terrain;

}


// Generate the terrain exactly once.

const terrain = createProceduralTerrain();


/* =========================================
   14. THE SUN
========================================= */

const sunGeometry = new THREE.SphereGeometry(
    1.45,
    48,
    32
);

/* =========================================
   EMISSIVE SUN MATERIAL
========================================= */
/* =========================================
   HDR EMISSIVE-STYLE SUN
========================================= */

const sunMaterial = new THREE.MeshBasicMaterial({

    color: 0xffffff,

    transparent: true,

    opacity: 1,

    depthWrite: false,

    toneMapped: false

});


// Give the sun HDR brightness.
//
// These are linear RGB values and can exceed 1.

sunMaterial.color.setRGB(
    1.75,
    1.15,
    0.6,
    THREE.LinearSRGBColorSpace
);

const sun = new THREE.Mesh(
    sunGeometry,
    sunMaterial
);

// Position the sun behind the mountain range.

// Lower the sun into the visible sky.

sun.position.set(4.8, 5.2, -14);

scene.add(sun);

/* =========================================
   SUNLIGHT EMISSION
========================================= */

const sunLight = new THREE.PointLight(
    0xff995e,
    24,
    45,
    2
);

sunLight.position.copy(sun.position);

scene.add(sunLight);

// Subtle cool fill light for the night environment.
const nightFillLight = new THREE.DirectionalLight("#849BC5", 0);
nightFillLight.position.set(-7, 6, -5);

scene.add(nightFillLight);

/* =========================================
   15. PLANAR WATER REFLECTION
========================================= */

// Create a horizontal water surface.
//
// The plane will reflect the mountain landscape
// and sunset using a virtual reflection camera.


/* =========================================
   CUSTOM WATER REFLECTION SHADER
========================================= */

const sunsetWaterReflectorShader = {

    name: "SunsetWaterReflectorShader",

    uniforms: {

        color: { value: null },

        tDiffuse: { value: null },

        textureMatrix: { value: null },

        uTime: { value: 0 },

        uRippleStrength: { value: 0.012 }

    },


    vertexShader: `

        uniform mat4 textureMatrix;

        varying vec4 vUv;

        varying vec2 vSurfaceUv;

        #include <common>
        #include <logdepthbuf_pars_vertex>


        void main() {

            vUv = textureMatrix * vec4(position, 1.0);

            vSurfaceUv = uv;

            gl_Position =
                projectionMatrix *
                modelViewMatrix *
                vec4(position, 1.0);

            #include <logdepthbuf_vertex>

        }

    `,


    fragmentShader: `

        uniform vec3 color;

        uniform sampler2D tDiffuse;

        uniform float uTime;

        uniform float uRippleStrength;

        varying vec4 vUv;

        varying vec2 vSurfaceUv;


        #include <logdepthbuf_pars_fragment>


        // Preserve the Reflector's overlay tint.

        float blendOverlay(float base, float blend) {

            return base < 0.5

                ? 2.0 * base * blend

                : 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);

        }


        vec3 blendOverlay(vec3 base, vec3 blend) {

            return vec3(

                blendOverlay(base.r, blend.r),

                blendOverlay(base.g, blend.g),

                blendOverlay(base.b, blend.b)

            );

        }


        void main() {

            #include <logdepthbuf_fragment>


            // =================================
            // 01. PROCEDURAL WATER WAVES
            // =================================

            float waveX =

                sin(
                    vSurfaceUv.x * 24.0 +
                    vSurfaceUv.y * 11.0 +
                    uTime
                ) * 0.55

                +

                sin(
                    vSurfaceUv.y * 39.0 -
                    uTime * 0.7
                ) * 0.45;


            float waveY = cos(

                vSurfaceUv.y * 28.0 -

                vSurfaceUv.x * 8.0 +

                uTime * 0.85

            );


            // =================================
            // 02. DISTORT REFLECTION UV
            // =================================

            vec2 distortion = vec2(
                waveX,
                waveY
            ) * uRippleStrength;


            vec4 distortedUv = vUv;

            distortedUv.xy += distortion * distortedUv.w;


            // =================================
            // 03. SAMPLE REFLECTION
            // =================================

            vec4 reflectedColor = texture2DProj(
                tDiffuse,
                distortedUv
            );


            // =================================
            // 04. APPLY WATER TINT
            // =================================

            vec3 finalColor = blendOverlay(
                reflectedColor.rgb,
                color
            );


            gl_FragColor = vec4(
                finalColor,
                1.0
            );


            #include <tonemapping_fragment>

            #include <colorspace_fragment>

        }

    `

};


// Water tint changes with time of day.

const waterDayTint = new THREE.Color("#907A88");

const waterNightTint = new THREE.Color("#43516F");



function createReflectiveWater() {

    // =====================================
    // A. WATER GEOMETRY
    // =====================================

    const waterGeometry = new THREE.PlaneGeometry(
        42,
        20
    );


    // =====================================
    // B. REFLECTOR
    // =====================================

    const water = new Reflector(
        waterGeometry,
        {

            textureWidth: 512,

            textureHeight: 512,

            clipBias: 0.003,

            color: 0x897187,

            multisample: 0,

            // Our custom reflective water shader.

            shader: sunsetWaterReflectorShader

        }
    );


    // =====================================
    // C. ORIENTATION
    // =====================================

    // A PlaneGeometry initially faces the Z direction.
    // Rotate it to face upwards along the Y axis.

    water.rotation.x = -Math.PI / 2;


    // =====================================
    // D. POSITION
    // =====================================

    // Place water beneath the mountain terrain.

    // Bring reflective water into the foreground.

    water.position.set(
        0,
        -0.58,
        5.5
    );


    water.name = "SunsetReflectiveWater";


    // =====================================
    // E. ADD TO SCENE
    // =====================================

    scene.add(water);


    console.log("Planar water reflection initialised:", {

        resolution: "512 × 512",

        position: water.position.toArray(),

        method: "Real-time planar reflection"

    });


    return water;

}


// Create water exactly once.

const reflectiveWater = createReflectiveWater();



/* =========================================
   15. RESPONSIVE RENDERING
========================================= */


function handleResize() {

    const width = container.clientWidth;

    const height = container.clientHeight;

    if (width <= 0 || height <= 0) {
        return;
    }


    // Update camera projection.

    camera.aspect = width / height;

    camera.updateProjectionMatrix();


    // Update renderer resolution.

    const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        1.5
    );

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);

    // Update post-processing resolution.

    composer.setPixelRatio(pixelRatio);

    composer.setSize(width, height);


    // Render updated scene.

    render();

}



// Listen for viewport changes.

window.addEventListener(
    "resize",
    handleResize
);


/* =========================================
   17. DYNAMIC SUNSET SCROLL ENGINE
========================================= */

// Save the original sun position.

const sunsetStartPosition = sun.position.clone();


// Define where the sun should end its journey.

const sunsetEndPosition = new THREE.Vector3(
    4.8,
    1.8,
    -14
);


// Preserve the original bloom intensity.

const originalBloomStrength = bloomPass.strength;


// Preserve the original sunlight colour.

const originalSunlightColor = sunlight.color.clone();


// Define a cooler night-time light colour.

const nightSunlightColor = new THREE.Color("#39436F");


/* =========================================
   DYNAMIC ATMOSPHERE COLOURS
========================================= */

// Fog colour at sunset.

const dayFogColor = new THREE.Color("#684057");

// Fog colour at night.

const nightFogColor = new THREE.Color("#07101F");


// Scene background colours.

const dayBackgroundColor = new THREE.Color("#171629");

const nightBackgroundColor = new THREE.Color("#030611");


// Ambient sky lighting.

const dayAmbientColor = new THREE.Color("#FFD7C0");

const nightAmbientColor = new THREE.Color("#414B78");


// Ambient ground lighting.

const dayGroundColor = new THREE.Color("#251B35");

const nightGroundColor = new THREE.Color("#101426");


// Reusable colour objects.
// Prevents creating temporary colours for every vertex.

const skyDaySample = new THREE.Color();

const skyNightSample = new THREE.Color();

const skyMixedSample = new THREE.Color();


// =========================================
// UPDATE THE SKY DOME
// =========================================

function updateSkyDome(progress) {

    const geometry = skyDome.geometry;

    const positions = geometry.attributes.position;

    const colors = geometry.attributes.color;


    const radius = 100;


    for (let i = 0; i < positions.count; i++) {

        // Determine vertical position.

        const height = THREE.MathUtils.clamp(
            positions.getY(i) / radius,
            -1,
            1
        );


        // Calculate sunset colour.

        sampleSkyGradient(
            height,
            skyGradientStops,
            skyDaySample
        );


        // Calculate nighttime colour.

        sampleSkyGradient(
            height,
            nightSkyGradientStops,
            skyNightSample
        );


        // Blend the two atmospheric states.

        skyMixedSample.copy(
            skyDaySample
        ).lerp(
            skyNightSample,
            progress
        );


        // Update vertex colour.

        colors.setXYZ(
            i,
            skyMixedSample.r,
            skyMixedSample.g,
            skyMixedSample.b
        );

    }


    // Inform Three.js that vertex colours have changed.

    colors.needsUpdate = true;

}


// =========================================
// UPDATE ATMOSPHERIC FOG
// =========================================

function updateAtmosphericFog(progress) {

    // Transition fog colour.

    scene.fog.color.copy(
        dayFogColor
    ).lerp(
        nightFogColor,
        progress
    );


    // Fog becomes slightly denser at night.

    scene.fog.density = lerp(
        0.018,
        0.026,
        progress
    );


    // Update scene background fallback.

    scene.background.copy(
        dayBackgroundColor
    ).lerp(
        nightBackgroundColor,
        progress
    );

}


// =========================================
// UPDATE AMBIENT LIGHTING
// =========================================

function updateAmbientLighting(progress) {

    // Transition sky illumination.

    ambientLight.color.copy(
        dayAmbientColor
    ).lerp(
        nightAmbientColor,
        progress
    );


    // Transition ground illumination.

    ambientLight.groundColor.copy(
        dayGroundColor
    ).lerp(
        nightGroundColor,
        progress
    );


    // Gradually reduce ambient illumination.

    ambientLight.intensity = lerp(
        1.5,
        0.75,
        progress
    );

}


// =========================================
// UPDATE COMPLETE ATMOSPHERE
// =========================================

function updateAtmosphere(progress) {

    updateSkyDome(progress);

    updateAtmosphericFog(progress);

    updateAmbientLighting(progress);

}


/* =========================================
   19. DYNAMIC STAR VISIBILITY
========================================= */

function updateStarField(progress) {

    // Stars begin emerging during twilight.

    const fadeProgress = THREE.MathUtils.clamp(
        (progress - 0.35) / 0.50,
        0,
        1
    );


    // Smooth appearance.

    const starOpacity = smoothStep(
        fadeProgress
    );


    // Small background stars.

    starField.smallStars.material.opacity =
        starOpacity * 0.72;


    // Brighter foreground stars.

    starField.brightStars.material.opacity =
        starOpacity * 0.95;

}



// Avoid scheduling multiple updates in one frame.

let scrollUpdatePending = false;


// Calculate and apply the environment state.

function updateSunsetFromScroll() {

    // =====================================
    // 01. CALCULATE SCROLL PROGRESS
    // =====================================

    const maximumScroll =
        document.documentElement.scrollHeight -
        window.innerHeight;


    const progress = maximumScroll > 0

        ? THREE.MathUtils.clamp(
            window.scrollY / maximumScroll,
            0,
            1
        )

        : 0;


    // Smooth the transition.

    const easedProgress = smoothStep(progress);

    // =========================================
    // SCROLL-DRIVEN CAMERA MOVEMENT
    // =========================================

    // Move camera smoothly between its two positions.

    // Follow the curved camera trajectory.

    cameraPath.getPointAt(
        easedProgress,
        camera.position
    );


    // Move the point the camera looks at.

    // Follow the curved camera target trajectory.

    cameraTargetPath.getPointAt(
        easedProgress,
        currentCameraTarget
    );


    // Orient camera towards the moving target.

    camera.lookAt(currentCameraTarget);

    // =========================================
    // SCROLL-DRIVEN CAMERA ROLL
    // =========================================

    const cameraRoll = THREE.MathUtils.lerp(
        cameraStartRoll,
        cameraEndRoll,
        easedProgress
    );

    // Apply roll around the camera's local Z axis.

    camera.rotateZ(cameraRoll);
    // Update the complete atmospheric environment.
    // =========================================
    // SCROLL-DRIVEN FIELD OF VIEW
    // =========================================

    // Gradually narrow the camera's field of view.

    camera.fov = THREE.MathUtils.lerp(
        cameraStartFov,
        cameraEndFov,
        easedProgress
    );

    // Recalculate the camera projection.

    camera.updateProjectionMatrix();
    updateAtmosphere(easedProgress);
    // Update procedural stars.

    updateStarField(easedProgress);

    // =========================================
    // DYNAMIC ATMOSPHERIC PARTICLES
    // =========================================

    // Transition particle colour with the atmosphere.

    atmosphericParticles.material.color.copy(
        atmosphericDayColor
    ).lerp(
        atmosphericNightColor,
        easedProgress
    );


    // Gradually reduce particle visibility at night.

    atmosphericParticles.material.opacity = lerp(
        0.20,
        0.075,
        easedProgress
    );

    // Gradually reduce visible particle density toward midnight.
    const totalParticles = atmosphericParticles.userData.particleCount;

    const visibleParticleCount = Math.floor(
        lerp(totalParticles, totalParticles * 0.6, easedProgress)
    );

    atmosphericParticles.geometry.setDrawRange(0, visibleParticleCount);



    /* =========================================
       DYNAMIC WATER ENVIRONMENT
    ========================================= */

    /* =========================================
       DYNAMIC WATER ENVIRONMENT
    ========================================= */

    const waterUniforms = reflectiveWater.material.uniforms;


    // Water colour follows the time of day.

    waterUniforms.color.value.copy(
        waterDayTint
    ).lerp(
        waterNightTint,
        easedProgress
    );

    // Reduce ripple intensity as the scene transitions to midnight.

    // Reduce ripple intensity as the scene transitions to midnight.

    waterUniforms.uRippleStrength.value = lerp(
        0.012,
        0.0015,
        easedProgress
    );
    // Water becomes slightly calmer at night.



    // =====================================
    // 02. MOVE THE SUN
    // =====================================

    sun.position.lerpVectors(
        sunsetStartPosition,
        sunsetEndPosition,
        easedProgress
    );


    // Move the point light with the sun.

    sunLight.position.copy(sun.position);


    // =====================================
    // 03. REDUCE SUNLIGHT INTENSITY
    // =====================================

    sunLight.intensity = lerp(
        24,
        0.5,
        easedProgress
    );
    // Gradually introduce cool moonlight toward midnight.
    nightFillLight.intensity = lerp(
        0,
        0.35,
        easedProgress
    );


    // =====================================
    // 04. FADE THE SUN
    // =====================================

    const fadeProgress = THREE.MathUtils.clamp(
        (progress - 0.72) / 0.28,
        0,
        1
    );


    const sunVisibility = 1 - smoothStep(
        fadeProgress
    );


    sunMaterial.opacity = sunVisibility;





    // =====================================
    // 05. CHANGE DIRECTIONAL LIGHT
    // =====================================

    sunlight.color.copy(
        originalSunlightColor
    ).lerp(
        nightSunlightColor,
        easedProgress
    );


    sunlight.intensity = lerp(
        2,
        0.12,
        easedProgress
    );


    // =====================================
    // 06. REDUCE SUN BLOOM
    // =====================================

    bloomPass.strength = lerp(
        originalBloomStrength,
        0.12,
        easedProgress
    );


    // =====================================
    // 07. RENDER UPDATED SCENE
    // =====================================

    // The animation loop handles rendering normally.
    // Reduced-motion users render only when the scene changes.

    if (waterMotionPreference.matches) {
        render();
    }

}


// Schedule scroll updates using requestAnimationFrame.

function requestSunsetUpdate() {

    if (scrollUpdatePending) {
        return;
    }


    scrollUpdatePending = true;


    requestAnimationFrame(() => {

        scrollUpdatePending = false;

        updateSunsetFromScroll();

    });

}


// Listen for scrolling.

window.addEventListener(
    "scroll",
    requestSunsetUpdate,
    { passive: true }
);


// Recalculate after viewport resizing.

window.addEventListener(
    "resize",
    requestSunsetUpdate
);


console.log("Dynamic sunset scroll controller initialised.");



/* =========================================
   16. RENDER FUNCTION
========================================= */

// Track whether the initial scene reveal has been scheduled.
let sceneRevealScheduled = false;


function render() {

    // Render the complete Three.js environment.
    composer.render();

    // Reveal the canvas only after its first render.
    if (!sceneRevealScheduled) {

        sceneRevealScheduled = true;

        requestAnimationFrame(() => {

            container.classList.add("is-ready");

        });

    }

}


/* =========================================
   20. CONTINUOUS WATER ANIMATION
========================================= */

// Respect the visitor's motion preferences.

const waterMotionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);


// Animation state.

let waterAnimationFrameId = null;

let previousWaterFrameTime = 0;

let waterElapsedTime = 0;


// =========================================
// ANIMATION LOOP
// =========================================

function animateWater(timestamp) {

    if (
        document.hidden ||
        waterMotionPreference.matches
    ) {

        waterAnimationFrameId = null;

        previousWaterFrameTime = 0;

        return;

    }


    // Calculate frame delta.

    if (previousWaterFrameTime !== 0) {

        const delta = Math.min(
            (timestamp - previousWaterFrameTime) / 1000,
            0.05
        );

        waterElapsedTime += delta;

    }


    previousWaterFrameTime = timestamp;


    // Animate procedural reflection distortion.

    reflectiveWater.material.uniforms.uTime.value =
        waterElapsedTime * 1.2;

        // Animate atmospheric dust particles.

        updateAtmosphericParticles(waterElapsedTime);

    // Render the complete post-processing pipeline.

    render();


    // Schedule next frame.

    waterAnimationFrameId =
        requestAnimationFrame(animateWater);

}


// =========================================
// START ANIMATION
// =========================================

function startWaterAnimation() {

    if (
        waterAnimationFrameId !== null ||
        document.hidden ||
        waterMotionPreference.matches
    ) {

        render();

        return;

    }


    previousWaterFrameTime = 0;

    waterAnimationFrameId =
        requestAnimationFrame(animateWater);

}


// =========================================
// STOP ANIMATION
// =========================================

function stopWaterAnimation() {

    if (waterAnimationFrameId !== null) {

        cancelAnimationFrame(
            waterAnimationFrameId
        );

    }


    waterAnimationFrameId = null;

    previousWaterFrameTime = 0;

}


// =========================================
// TAB VISIBILITY OPTIMISATION
// =========================================

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.hidden) {

            stopWaterAnimation();

        } else {

            startWaterAnimation();

        }

    }
);


// =========================================
// REDUCED MOTION SUPPORT
// =========================================

waterMotionPreference.addEventListener(
    "change",
    (event) => {

        if (event.matches) {

            stopWaterAnimation();

            render();

        } else {

            startWaterAnimation();

        }

    }
);


console.log(
    "Continuous water animation engine initialised."
);


// Initialise the current environment.

updateSunsetFromScroll();


// Start continuous water animation.

startWaterAnimation();


/* =========================================
   17. ENGINE INITIALISED
========================================= */

if (status) {

    status.textContent =
        `WebGL renderer ready · Three.js r${THREE.REVISION}`;

}


console.log(
    `3D Sunset Lab initialised successfully. Three.js r${THREE.REVISION}`
);
