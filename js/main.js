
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

function interpolateColor(start, end, amount) {

    const result = start.map((channel, index) => {

        return Math.round(
            channel + (end[index] - channel) * amount
        );

    });

    return `rgb(${result.join(", ")})`;
}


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


    // Activate glass navigation.

    siteHeader?.classList.toggle(
        "is-scrolled",
        window.scrollY > 24
    );


    // Update sky colours.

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


    /* =====================================
       04. PARALLAX & ATMOSPHERIC CONTROLS
    ====================================== */

    // Distant mountains move slowly.

    root.style.setProperty(
        "--mountain-back-shift",
        `${-progress * 35}px`
    );


    // Foreground mountains move faster.

    root.style.setProperty(
        "--mountain-front-shift",
        `${-progress * 75}px`
    );


    // Atmospheric glow gradually fades.

    const glowOpacity = Math.max(
        0.15,
        0.85 - progress * 0.7
    );

    root.style.setProperty(
        "--glow-opacity",
        glowOpacity
    );


    // Atmospheric light shifts subtly.

    root.style.setProperty(
        "--glow-shift",
        `${-progress * 22}px`
    );


    // Glow becomes more diffused towards night.

    root.style.setProperty(
        "--glow-scale",
        1 + progress * 0.12
    );


    /* =====================================
       05. SUN MOVEMENT
    ====================================== */

    // Move the sun downwards.

    root.style.setProperty(
        "--sun-shift",
        `${progress * window.innerHeight * 0.72}px`
    );


    // Gradually shrink the sun.

    root.style.setProperty(
        "--sun-scale",
        1 - progress * 0.25
    );


    // Fade the sun.

    root.style.setProperty(
        "--sun-opacity",
        Math.max(0, 1 - progress * 1.25)
    );


    /* =====================================
       06. NIGHT SKY & STARS
    ====================================== */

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
   07. PERFORMANCE OPTIMISATION
========================================= */

let animationPending = false;


function requestSunsetUpdate() {

    if (animationPending) {
        return;
    }

    animationPending = true;

    requestAnimationFrame(() => {

        updateSunset();

        animationPending = false;

    });

}


// Listen for scrolling.

window.addEventListener(
    "scroll",
    requestSunsetUpdate,
    { passive: true }
);


// Listen for viewport resizing.

window.addEventListener(
    "resize",
    requestSunsetUpdate
);


// Initialise the visual environment.

updateSunset();


/* =========================================
   08. SCROLL REVEAL ENGINE
========================================= */

const revealElements = document.querySelectorAll(
    ".section-label, " +
    ".content-section h2, " +
    ".section-intro, " +
    ".domain-card, " +
    ".tech-card, " +
    ".knowledge-row"
);


const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

const supportsIntersectionObserver =
    "IntersectionObserver" in window;


if (!prefersReducedMotion && supportsIntersectionObserver) {

    // Enable hidden initial states.

    document.documentElement.classList.add("js-enabled");


    // Prepare reveal elements.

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


    // Observe elements entering the viewport.

    const revealObserver = new IntersectionObserver(

        (entries, observer) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("is-visible");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.12,
            rootMargin: "0px 0px -40px 0px"
        }

    );


    revealElements.forEach((element) => {

        revealObserver.observe(element);

    });

}


/* =========================================
   09. ACTIVE NAVIGATION TRACKING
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

/* =========================================
   10. MOBILE NAVIGATION ENGINE
========================================= */

(() => {

    const header = document.querySelector(".site-header");
    const toggle = document.querySelector(".menu-toggle");
    const navLinks = document.querySelectorAll(".nav-links a");

    // Verify that required elements exist.

    if (!header || !toggle) {
        console.error(
            "Mobile navigation: header or toggle button not found."
        );
        return;
    }


    // Control the menu's open/closed state.

    function setMenuState(isOpen) {

        header.classList.toggle("menu-open", isOpen);

        toggle.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        toggle.setAttribute(
            "aria-label",
            isOpen
                ? "Close navigation menu"
                : "Open navigation menu"
        );

    }


    // Handle hamburger button clicks.

    toggle.addEventListener("click", () => {

        const isCurrentlyOpen =
            header.classList.contains("menu-open");

        setMenuState(!isCurrentlyOpen);

    });


    // Close menu after selecting a navigation link.

    navLinks.forEach(link => {

        link.addEventListener("click", () => {

            setMenuState(false);

        });

    });


    // Close menu using Escape.

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            header.classList.contains("menu-open")
        ) {

            setMenuState(false);
            toggle.focus();

        }

    });


    // Close menu when clicking outside.

    document.addEventListener("click", event => {

        if (
            header.classList.contains("menu-open") &&
            !header.contains(event.target)
        ) {

            setMenuState(false);

        }

    });


    // Reset when switching to desktop.

    window.addEventListener("resize", () => {

        if (window.innerWidth > 640) {

            setMenuState(false);

        }

    });


    console.log("Mobile navigation initialized successfully.");

})();
