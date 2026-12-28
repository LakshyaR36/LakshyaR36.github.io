
/* =========================================
   01. SUNSET ENGINE
========================================= */

const root = document.documentElement;
const siteHeader = document.querySelector(".site-header");


// Each palette represents a stage of the day.

const palettes = [
    {
        stop: 0,

        top: [23, 27, 55],
        middle: [72, 48, 82],
        horizon: [243, 154, 100],

        back: [70, 51, 77],
        front: [24, 27, 48]
    },

    {
        stop: 0.55,

        top: [29, 20, 48],
        middle: [63, 42, 70],
        horizon: [125, 72, 100],

        back: [48, 38, 62],
        front: [19, 22, 40]
    },

    {
        stop: 1,

        top: [5, 7, 19],
        middle: [8, 14, 31],
        horizon: [17, 24, 43],

        back: [18, 23, 40],
        front: [8, 12, 24]
    }
];


/* =========================================
   02. COLOUR INTERPOLATION
========================================= */

// Mix two RGB colours based on a percentage.

function interpolateColor(start, end, amount) {

    const result = start.map((channel, index) => {

        return Math.round(
            channel + (end[index] - channel) * amount
        );

    });

    return `rgb(${result.join(", ")})`;
}


// Find the appropriate colour for the current scroll.

function getPaletteColor(property, progress) {

    let start = palettes[0];
    let end = palettes[palettes.length - 1];

    for (let i = 1; i < palettes.length; i++) {

        if (progress <= palettes[i].stop) {

            start = palettes[i - 1];
            end = palettes[i];

            break;
        }
    }

    const amount =
        (progress - start.stop) /
        (end.stop - start.stop);

    return interpolateColor(
        start[property],
        end[property],
        amount
    );
}


/* =========================================
   03. SCROLL PROGRESS & SUNSET
========================================= */

function updateSunset() {

    const maximumScroll =
        document.documentElement.scrollHeight -
        window.innerHeight;

    const progress = maximumScroll > 0
        ? Math.min(1, Math.max(0, window.scrollY / maximumScroll))
        : 0;


    // Update page reading progress.

    root.style.setProperty(
        "--page-progress",
        progress
    );


    // Activate glass navigation when scrolling.

    siteHeader?.classList.toggle(
        "is-scrolled",
        window.scrollY > 24
    );


    // Update the atmosphere.

    root.style.setProperty(
        "--sky-top",
        getPaletteColor("top", progress)
    );

    root.style.setProperty(
        "--sky-middle",
        getPaletteColor("middle", progress)
    );

    root.style.setProperty(
        "--sky-horizon",
        getPaletteColor("horizon", progress)
    );


    // Update mountain colours.

    root.style.setProperty(
        "--mountain-back-color",
        getPaletteColor("back", progress)
    );

    root.style.setProperty(
        "--mountain-front-color",
        getPaletteColor("front", progress)
    );


    // Move the sun downwards.

    root.style.setProperty(
        "--sun-shift",
        `${progress * window.innerHeight * 0.72}px`
    );


    // Gradually shrink and fade the sun.

    root.style.setProperty(
        "--sun-scale",
        1 - progress * 0.25
    );

    root.style.setProperty(
        "--sun-opacity",
        Math.max(0, 1 - progress * 1.25)
    );


    // Stars appear as darkness approaches.

    const starsOpacity = Math.min(
        1,
        Math.max(0, (progress - 0.28) / 0.48)
    );

    root.style.setProperty(
        "--stars-opacity",
        starsOpacity
    );
}


/* =========================================
   04. PERFORMANCE OPTIMISATION
========================================= */

// Avoid performing multiple updates in one frame.

let animationPending = false;

function requestSunsetUpdate() {

    if (animationPending) {
        return;
    }

    animationPending = true;

    requestAnimationFrame(() => {

        animationPending = false;

        updateSunset();

    });
}


// Listen for scrolling and window resizing.

window.addEventListener(
    "scroll",
    requestSunsetUpdate,
    { passive: true }
);

window.addEventListener(
    "resize",
    requestSunsetUpdate
);


// Set the initial appearance.

updateSunset();


/* =========================================
   05. SCROLL REVEAL ENGINE
========================================= */

// Select the elements we want to animate.

const revealElements = document.querySelectorAll(
    ".section-label, " +
    ".content-section h2, " +
    ".section-intro, " +
    ".domain-card, " +
    ".tech-card, " +
    ".knowledge-row"
);


// Check browser capabilities and user preferences.

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const supportsIntersectionObserver =
    "IntersectionObserver" in window;


// Animate only when supported and appropriate.

if (!prefersReducedMotion && supportsIntersectionObserver) {

    // Enable the initial hidden CSS state.

    document.documentElement.classList.add("js-enabled");


    // Add reveal attributes and staggered delays.

    revealElements.forEach((element) => {

        element.setAttribute("data-reveal", "");

        const isCard = element.matches(
            ".domain-card, .tech-card, .knowledge-row"
        );

        if (isCard) {

            const siblings = Array.from(
                element.parentElement.children
            ).filter((item) =>
                item.matches(
                    ".domain-card, .tech-card, .knowledge-row"
                )
            );

            const index = siblings.indexOf(element);

            element.style.setProperty(
                "--reveal-delay",
                `${index * 100}ms`
            );

        }

    });


    // Create the observer.

    const revealObserver = new IntersectionObserver(

        (entries, observer) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {

                    // Reveal the element.

                    entry.target.classList.add("is-visible");

                    // Stop observing once revealed.

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.12,
            rootMargin: "0px 0px -40px 0px"
        }

    );


    // Observe each selected element.

    revealElements.forEach((element) => {

        revealObserver.observe(element);

    });

}


/* =========================================
   06. ACTIVE NAVIGATION TRACKING
========================================= */

const navigationLinks = document.querySelectorAll(
    ".nav-links a"
);

const navigationSections = Array.from(navigationLinks)
    .map(link => {

        return document.querySelector(
            link.getAttribute("href")
        );

    })
    .filter(Boolean);


if ("IntersectionObserver" in window) {

    const navigationObserver = new IntersectionObserver(

        (entries) => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) {
                    return;
                }

                navigationLinks.forEach(link => {

                    const isActive =
                        link.getAttribute("href") ===
                        `#${entry.target.id}`;

                    link.classList.toggle(
                        "is-active",
                        isActive
                    );

                    if (isActive) {

                        link.setAttribute(
                            "aria-current",
                            "location"
                        );

                    } else {

                        link.removeAttribute(
                            "aria-current"
                        );

                    }

                });

            });

        },

        {
            rootMargin: "-35% 0px -55% 0px",
            threshold: 0
        }

    );


    navigationSections.forEach(section => {

        navigationObserver.observe(section);

    });

}
