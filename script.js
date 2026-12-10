
const API_KEY = "f96c1216";
const API_URL = "https://www.omdbapi.com/";

// ==================================
// HTML ELEMENTS
// ==================================

const els = {
    searchForm: document.getElementById("searchForm"),
    movieInput: document.getElementById("movieInput"),
    popularGrid: document.getElementById("popularGrid"),
    movieResult: document.getElementById("movieResult"),
    pagination: document.getElementById("pagination"),
    resultsTitle: document.getElementById("resultsTitle"),
    resultsEyebrow: document.getElementById("resultsEyebrow"),
    hero: document.getElementById("hero"),
    heroTitle: document.getElementById("heroTitle"),
    heroKicker: document.getElementById("heroKicker"),
    heroMeta: document.getElementById("heroMeta"),
    heroPlot: document.getElementById("heroPlot"),
    heroPoster: document.getElementById("heroPoster"),
    heroDetails: document.getElementById("heroDetails"),
    heroSave: document.getElementById("heroSave"),
    watchlistNav: document.getElementById("watchlistNav"),
    watchlistCount: document.getElementById("watchlistCount"),
    detailsDialog: document.getElementById("detailsDialog"),
    detailsContent: document.getElementById("detailsContent"),
    toast: document.getElementById("toast")
};

// ==================================
// GLOBAL VARIABLES
// ==================================

let currentSearch = "";
let currentPage = 1;
let totalPages = 1;
let activeView = "home";
let featuredMovie = null;
let toastTimer;

const POPULAR_TITLES = [
    "The Dark Knight",
    "Inception",
    "Interstellar",
    "The Shawshank Redemption",
    "Spider-Man No Way Home",
    "The Matrix",
    "Gladiator",
    "Parasite",
    "The Odyssey",
    "The Godfather",
    "Fight Club",
    "The Hunger Games",
    "War Machine",
    "Avengers: Endgame"
];

// ==================================
// LOCAL ACCOUNT STORAGE
// ==================================

const USERS_KEY = "kinolab_users";
const SESSION_KEY = "kinolab_session";

function getUsers() {
    try {
        const users = JSON.parse(
            localStorage.getItem(USERS_KEY) || "[]"
        );

        return Array.isArray(users) ? users : [];
    } catch {
        return [];
    }
}

function getSession() {
    try {
        return JSON.parse(
            localStorage.getItem(SESSION_KEY) || "null"
        );
    } catch {
        return null;
    }
}

function getCurrentUser() {
    const session = getSession();

    if (!session?.userId) return null;

    const user = getUsers().find(
        item => item.id === session.userId
    );

    if (!user) {
        localStorage.removeItem(SESSION_KEY);
    }

    return user || null;
}

// Each account gets its own watchlist.

function watchlistStorageKey() {
    const user = getCurrentUser();

    return user
        ? `kinolab_watchlist_${user.id}`
        : null;
}

function readWatchlist() {
    const key = watchlistStorageKey();

    if (!key) return [];

    try {
        const movies = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(movies) ? movies : [];
    } catch {
        return [];
    }
}

let watchlist = readWatchlist();

function saveWatchlist() {
    const key = watchlistStorageKey();

    if (!key) {
        watchlist = [];
        updateWatchlistCount();
        return false;
    }

    localStorage.setItem(
        key,
        JSON.stringify(watchlist)
    );

    updateWatchlistCount();

    return true;
}

// ==================================
// GENERAL FUNCTIONS
// ==================================

function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        els.toast.classList.remove("show");
    }, 2300);
}

function safePoster(poster) {
    return poster && poster !== "N/A"
        ? poster
        : "https://placehold.co/400x600/22222a/eeeeee?text=No+Poster";
}

function status(message) {
    const p = document.createElement("p");

    p.className = "status-message";
    p.textContent = message;

    return p;
}

async function api(params) {
    const url = new URL(API_URL);

    url.search = new URLSearchParams({
        apikey: API_KEY,
        ...params
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not reach movie service.");
    }

    return response.json();
}

function setActiveNav(view) {
    activeView = view;

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.view === view
        );
    });
}

// ==================================
// WATCHLIST
// ==================================

function updateWatchlistCount() {
    watchlist = getCurrentUser()
        ? readWatchlist()
        : [];

    els.watchlistCount.textContent = watchlist.length;

    refreshWatchlistButtons();

    const profileCount = document.getElementById(
        "profileWatchlistCount"
    );

    if (profileCount) {
        profileCount.textContent =
            `${watchlist.length} ${watchlist.length === 1 ? "movie" : "movies"}`;
    }
}

function refreshWatchlistButtons() {
    document.querySelectorAll("[data-imdb-id]").forEach(button => {
        refreshSaveButton(button, button.dataset.imdbId);
    });
}

function refreshSaveButton(button, imdbID) {
    const saved = watchlist.some(
        item => item.imdbID === imdbID
    );

    button.textContent = saved
        ? "♥ Saved"
        : "♡ Watchlist";

    button.classList.toggle("saved", saved);
}

function toggleWatchlist(movie, button) {
    if (!getCurrentUser()) {
        openAuthModal(
            "Please log in or create an account to save movies."
        );

        return;
    }

    const index = watchlist.findIndex(
        item => item.imdbID === movie.imdbID
    );

    if (index >= 0) {
        watchlist.splice(index, 1);
        showToast("Removed from your watchlist");
    } else {
        watchlist.push({
            imdbID: movie.imdbID,
            Title: movie.Title,
            Year: movie.Year,
            Type: movie.Type,
            Poster: movie.Poster
        });

        showToast("Added to your watchlist");
    }

    saveWatchlist();

    if (button) {
        refreshSaveButton(button, movie.imdbID);
    }

    updateHeroSaveButton();

    if (activeView === "watchlist") {
        renderWatchlist();
    }
}

function updateHeroSaveButton() {
    if (!featuredMovie) return;

    const saved = watchlist.some(
        item => item.imdbID === featuredMovie.imdbID
    );

    els.heroSave.textContent = saved
        ? "♥ Saved to watchlist"
        : "♡ Add to watchlist";
}

// ==================================
// MOVIE CARDS
// ==================================

function createMovieCard(movie) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const posterButton = document.createElement("button");
    posterButton.className = "poster-button";
    posterButton.type = "button";

    const poster = document.createElement("img");
    poster.className = "movie-poster";
    poster.src = safePoster(movie.Poster);
    poster.alt = movie.Title + " poster";
    poster.loading = "lazy";

    const overlay = document.createElement("span");
    overlay.className = "poster-overlay";
    overlay.textContent = "View movie details →";

    posterButton.append(poster, overlay);

    posterButton.addEventListener("click", () => {
        openDetails(movie.imdbID);
    });

    const info = document.createElement("div");
    info.className = "movie-info";

    const title = document.createElement("h3");
    title.className = "movie-title";
    title.textContent = movie.Title;

    const subtitle = document.createElement("p");
    subtitle.className = "movie-subtitle";

    subtitle.textContent =
        `${movie.Year || "Unknown"} · ${movie.Type || "Movie"}`;

    const actions = document.createElement("div");
    actions.className = "movie-actions";

    const detailsButton = document.createElement("button");
    detailsButton.className = "small-button";
    detailsButton.textContent = "Details";

    detailsButton.addEventListener("click", () => {
        openDetails(movie.imdbID);
    });

    const saveButton = document.createElement("button");
    saveButton.className = "small-button";
    saveButton.dataset.imdbId = movie.imdbID;

    refreshSaveButton(saveButton, movie.imdbID);

    saveButton.addEventListener("click", () => {
        toggleWatchlist(movie, saveButton);
    });

    actions.append(detailsButton, saveButton);
    info.append(title, subtitle, actions);
    card.append(posterButton, info);

    return card;
}

// ==================================
// FEATURED MOVIE
// ==================================

async function showFeatured(imdbID) {
    try {
        const movie = await api({
            i: imdbID,
            plot: "short"
        });

        if (movie.Response !== "True") {
            throw new Error("Movie not found");
        }

        featuredMovie = movie;

        els.heroTitle.textContent = movie.Title;
        els.heroKicker.textContent = "FEATURED MOVIE";

        els.heroMeta.textContent = [
            movie.Year,
            movie.Runtime,
            movie.Genre,
            movie.imdbRating !== "N/A"
                ? `IMDb ${movie.imdbRating}`
                : ""
        ].filter(Boolean).join(" • ");

        els.heroPlot.textContent =
            movie.Plot !== "N/A"
                ? movie.Plot
                : "Discover more about this movie.";

        els.heroPoster.src = safePoster(movie.Poster);
        els.heroPoster.alt = movie.Title + " poster";
        els.heroPoster.hidden = movie.Poster === "N/A";

        els.heroDetails.disabled = false;
        els.heroSave.disabled = false;

        updateHeroSaveButton();

    } catch (error) {
        console.error(error);
        showToast("Couldn't load featured movie.");
    }
}

// ==================================
// POPULAR MOVIES
// ==================================

async function loadPopular() {
    els.popularGrid.replaceChildren(
        status("Finding popular picks...")
    );

    const movies = await Promise.all(
        POPULAR_TITLES.map(async title => {
            try {
                const data = await api({
                    t: title,
                    type: "movie"
                });

                return data.Response === "True"
                    ? data
                    : null;

            } catch {
                return null;
            }
        })
    );

    const valid = movies.filter(Boolean);

    els.popularGrid.replaceChildren();

    if (!valid.length) {
        els.popularGrid.append(
            status(
                "Popular movies couldn't load. Check your API key."
            )
        );

        return;
    }

    valid.forEach(movie => {
        els.popularGrid.append(
            createMovieCard(movie)
        );
    });

    if (!featuredMovie) {
        showFeatured(valid[0].imdbID);
    }
}

// ==================================
// SEARCH MOVIES
// ==================================

async function searchMovies(query, page = 1) {
    const trimmed = query.trim();

    if (!trimmed) {
        showToast("Enter a movie title first.");
        return;
    }

    currentSearch = trimmed;
    currentPage = page;

    setActiveNav("home");

    els.resultsTitle.textContent =
        `Results for "${trimmed}"`;

    els.resultsEyebrow.textContent = "MOVIE SEARCH";

    els.movieResult.replaceChildren(
        status("Searching movies...")
    );

    els.pagination.replaceChildren();

    try {
        const data = await api({
            s: trimmed,
            page: String(page),
            type: "movie"
        });

        if (data.Response !== "True") {
            els.movieResult.replaceChildren(
                status(data.Error || "No movies found.")
            );

            return;
        }

        totalPages = Math.ceil(
            Number(data.totalResults) / 10
        );

        els.movieResult.replaceChildren(
            ...data.Search.map(createMovieCard)
        );

        renderPagination();

        document.getElementById("resultsSection")
            .scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

    } catch (error) {
        console.error(error);

        els.movieResult.replaceChildren(
            status(
                "Something went wrong. Check your connection and API key."
            )
        );
    }
}

// ==================================
// SEARCH PAGINATION
// ==================================

function renderPagination() {
    els.pagination.replaceChildren();

    if (totalPages <= 1) return;

    if (currentPage > 1) {
        const previous = document.createElement("button");

        previous.textContent = "← Previous";

        previous.addEventListener("click", () => {
            searchMovies(currentSearch, currentPage - 1);
        });

        els.pagination.append(previous);
    }

    const pageLabel = document.createElement("span");

    pageLabel.textContent =
        `Page ${currentPage} of ${totalPages}`;

    els.pagination.append(pageLabel);

    if (currentPage < totalPages) {
        const next = document.createElement("button");

        next.textContent = "Next →";

        next.addEventListener("click", () => {
            searchMovies(currentSearch, currentPage + 1);
        });

        els.pagination.append(next);
    }
}

// ==================================
// MOVIE DETAILS POPUP
// ==================================

async function openDetails(imdbID) {
    els.detailsContent.textContent =
        "Loading movie details...";

    els.detailsDialog.showModal();

    try {
        const movie = await api({
            i: imdbID,
            plot: "full"
        });

        if (movie.Response !== "True") {
            throw new Error("Details unavailable");
        }

        const layout = document.createElement("div");
        layout.className = "details-layout";

        const poster = document.createElement("img");
        poster.className = "details-poster";
        poster.src = safePoster(movie.Poster);
        poster.alt = movie.Title + " poster";

        const copy = document.createElement("div");
        copy.className = "details-copy";

        const title = document.createElement("h2");
        title.textContent = movie.Title;

        const facts = document.createElement("p");
        facts.className = "details-facts";

        facts.textContent = [
            movie.Year,
            movie.Rated,
            movie.Runtime,
            movie.Genre
        ].filter(value => value && value !== "N/A")
            .join(" • ");

        const plot = document.createElement("p");

        plot.textContent =
            movie.Plot !== "N/A"
                ? movie.Plot
                : "No plot summary available.";

        copy.append(title, facts, plot);

        const details = [
            ["IMDb rating", movie.imdbRating],
            ["Director", movie.Director],
            ["Cast", movie.Actors],
            ["Writer", movie.Writer],
            ["Awards", movie.Awards]
        ];

        details.forEach(([label, value]) => {
            if (!value || value === "N/A") return;

            const p = document.createElement("p");
            const strong = document.createElement("strong");

            strong.textContent = label + ": ";

            p.append(
                strong,
                document.createTextNode(value)
            );

            copy.append(p);
        });

        const imdb = document.createElement("a");

        imdb.className = "button button-primary";
        imdb.href =
            `https://www.imdb.com/title/${movie.imdbID}/`;
        imdb.target = "_blank";
        imdb.rel = "noopener noreferrer";
        imdb.textContent = "Open on IMDb ↗";

        copy.append(imdb);
        layout.append(poster, copy);

        els.detailsContent.replaceChildren(layout);

    } catch (error) {
        console.error(error);

        els.detailsContent.textContent =
            "Couldn't load movie details. Please try again.";
    }
}

// ==================================
// PERSONAL WATCHLIST
// ==================================

function renderWatchlist() {
    if (!getCurrentUser()) {
        openAuthModal(
            "Log in or sign up to view your personal watchlist."
        );

        return;
    }

    watchlist = readWatchlist();

    setActiveNav("watchlist");

    els.resultsEyebrow.textContent = "YOUR SAVED MOVIES";
    els.resultsTitle.textContent = "My Watchlist";

    els.pagination.replaceChildren();

    if (!watchlist.length) {
        els.movieResult.replaceChildren(
            status(
                "Your watchlist is empty. Search for movies and save your favorites!"
            )
        );

        return;
    }

    els.movieResult.replaceChildren(
        ...watchlist.map(createMovieCard)
    );

    document.getElementById("resultsSection")
        .scrollIntoView({
            behavior: "smooth"
        });
}

function showPopularView() {
    setActiveNav("popular");

    document.getElementById("popularSection")
        .scrollIntoView({
            behavior: "smooth"
        });
}

// ==================================
// SEARCH EVENT
// ==================================

els.searchForm.addEventListener("submit", event => {
    event.preventDefault();

    searchMovies(els.movieInput.value, 1);
});

// ==================================
// CATEGORY BUTTONS
// ==================================

document.getElementById("categoryList")
    .addEventListener("click", event => {

        const button = event.target.closest("[data-query]");

        if (!button) return;

        document.querySelectorAll(".category-chip")
            .forEach(chip => {
                chip.classList.toggle(
                    "selected",
                    chip === button
                );
            });

        els.movieInput.value = button.dataset.query;

        searchMovies(button.dataset.query, 1);
    });

// ==================================
// NAVIGATION EVENTS
// ==================================

document.querySelectorAll(".nav-link")
    .forEach(button => {

        button.addEventListener("click", () => {

            if (button.dataset.view === "watchlist") {
                renderWatchlist();

            } else if (button.dataset.view === "popular") {
                showPopularView();

            } else {
                setActiveNav("home");

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }
        });
    });

els.watchlistNav.addEventListener(
    "click",
    renderWatchlist
);

document.getElementById("refreshPopular")
    .addEventListener("click", loadPopular);

document.getElementById("dialogClose")
    .addEventListener("click", () => {
        els.detailsDialog.close();
    });

els.detailsDialog.addEventListener("click", event => {
    if (event.target === els.detailsDialog) {
        els.detailsDialog.close();
    }
});

els.heroDetails.addEventListener("click", () => {
    if (featuredMovie) {
        openDetails(featuredMovie.imdbID);
    }
});

els.heroSave.addEventListener("click", () => {
    if (featuredMovie) {
        toggleWatchlist(featuredMovie);
    }
});

// ==================================
// KINOLAB LOGIN / SIGNUP SYSTEM
// ==================================

const authElements = {
    overlay: document.getElementById("authOverlay"),
    close: document.getElementById("authClose"),
    accountButton: document.getElementById("accountButton"),
    tabs: document.getElementById("authTabs"),
    loginTab: document.getElementById("loginTab"),
    signupTab: document.getElementById("signupTab"),
    loginForm: document.getElementById("loginForm"),
    signupForm: document.getElementById("signupForm"),
    profile: document.getElementById("accountProfile"),
    message: document.getElementById("authMessage"),

    loginEmail: document.getElementById("loginEmail"),
    loginPassword: document.getElementById("loginPassword"),

    signupName: document.getElementById("signupName"),
    signupEmail: document.getElementById("signupEmail"),
    signupPassword: document.getElementById("signupPassword"),
    confirmPassword: document.getElementById("confirmPassword"),

    profileName: document.getElementById("profileName"),
    profileEmail: document.getElementById("profileEmail"),
    profileAvatar: document.getElementById("profileAvatar"),
    profileWatchlistCount: document.getElementById("profileWatchlistCount")
};

// ==================================
// AUTH MESSAGE
// ==================================

function authMessage(message, type = "success") {
    authElements.message.textContent = message;
    authElements.message.className = "auth-message show";

    if (type === "error") {
        authElements.message.classList.add("error");
    }
}

function clearAuthMessage() {
    authElements.message.textContent = "";
    authElements.message.className = "auth-message";
}

// ==================================
// OPEN / CLOSE AUTH POPUP
// ==================================

function openAuthModal(message = "") {
    authElements.overlay.classList.add("active");

    authElements.overlay.setAttribute(
        "aria-hidden",
        "false"
    );

    document.body.style.overflow = "hidden";

    if (getCurrentUser()) {
        showAccountProfile();
    } else {
        showLoginForm();
    }

    if (message) {
        authMessage(message);
    }
}

function closeAuthModal() {
    authElements.overlay.classList.remove("active");

    authElements.overlay.setAttribute(
        "aria-hidden",
        "true"
    );

    document.body.style.overflow = "";

    clearAuthMessage();
}

// ==================================
// SWITCH AUTH TABS
// ==================================

function showLoginForm() {
    authElements.loginForm.hidden = false;
    authElements.signupForm.hidden = true;
    authElements.profile.hidden = true;
    authElements.tabs.hidden = false;

    authElements.loginTab.classList.add("active");
    authElements.signupTab.classList.remove("active");

    clearAuthMessage();
}

function showSignupForm() {
    authElements.loginForm.hidden = true;
    authElements.signupForm.hidden = false;
    authElements.profile.hidden = true;
    authElements.tabs.hidden = false;

    authElements.loginTab.classList.remove("active");
    authElements.signupTab.classList.add("active");

    clearAuthMessage();
}

// ==================================
// USER PROFILE
// ==================================

function showAccountProfile() {
    const user = getCurrentUser();

    if (!user) {
        showLoginForm();
        return;
    }

    authElements.loginForm.hidden = true;
    authElements.signupForm.hidden = true;
    authElements.profile.hidden = false;
    authElements.tabs.hidden = true;

    authElements.profileName.textContent =
        `Welcome, ${user.name}!`;

    authElements.profileEmail.textContent = user.email;

    authElements.profileAvatar.textContent =
        user.name.trim().charAt(0).toUpperCase() || "K";

    const count = readWatchlist().length;

    authElements.profileWatchlistCount.textContent =
        `${count} ${count === 1 ? "movie" : "movies"}`;

    clearAuthMessage();
}

function updateAccountButton() {
    const user = getCurrentUser();

    authElements.accountButton.textContent = user
        ? `👤 ${user.name}`
        : "Login / Sign Up";
}

// ==================================
// PASSWORD HASHING
// ==================================

function bytesToBase64(bytes) {
    let binary = "";

    bytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary);
}

function base64ToBytes(value) {
    return Uint8Array.from(
        atob(value),
        char => char.charCodeAt(0)
    );
}

async function derivePasswordHash(password, saltBase64) {
    const encoder = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: base64ToBytes(saltBase64),
            iterations: 310000,
            hash: "SHA-256"
        },
        keyMaterial,
        256
    );

    return bytesToBase64(
        new Uint8Array(bits)
    );
}

function makeSalt() {
    return bytesToBase64(
        crypto.getRandomValues(new Uint8Array(16))
    );
}

// ==================================
// LOGIN SESSION
// ==================================

function setLoginSession(user) {
    localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            userId: user.id
        })
    );

    watchlist = readWatchlist();

    updateAccountButton();
    updateWatchlistCount();
}

// ==================================
// INITIALIZE AUTHENTICATION
// ==================================

function initializeAuthentication() {
    const requiredIds = [
        "authOverlay",
        "accountButton",
        "loginForm",
        "signupForm",
        "authMessage",
        "accountProfile"
    ];

    if (requiredIds.some(id => !document.getElementById(id))) {
        console.error(
            "KinoLab authentication markup is missing."
        );

        return;
    }

    // Clear invalid sessions.

    getCurrentUser();

    // Open account popup.

    authElements.accountButton.addEventListener(
        "click",
        () => {
            openAuthModal();
        }
    );

    // Close popup.

    authElements.close.addEventListener(
        "click",
        closeAuthModal
    );

    authElements.overlay.addEventListener(
        "click",
        event => {
            if (event.target === authElements.overlay) {
                closeAuthModal();
            }
        }
    );

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            authElements.overlay.classList.contains("active")
        ) {
            closeAuthModal();
        }
    });

    // Switch between login and signup.

    authElements.loginTab.addEventListener(
        "click",
        showLoginForm
    );

    authElements.signupTab.addEventListener(
        "click",
        showSignupForm
    );

    document.getElementById("goSignup")
        .addEventListener("click", showSignupForm);

    document.getElementById("goLogin")
        .addEventListener("click", showLoginForm);

    // Show / hide password.

    document.querySelectorAll(".password-toggle")
        .forEach(button => {

            button.addEventListener("click", () => {
                const input = document.getElementById(
                    button.dataset.target
                );

                const showing = input.type === "password";

                input.type = showing ? "text" : "password";

                button.textContent = showing
                    ? "Hide"
                    : "Show";
            });
        });

    // ==================================
    // SIGNUP
    // ==================================

    authElements.signupForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            if (!window.crypto?.subtle) {
                authMessage(
                    "Password protection requires HTTPS or localhost. Open this site through a local development server.",
                    "error"
                );

                return;
            }

            const name =
                authElements.signupName.value.trim();

            const email =
                authElements.signupEmail.value.trim().toLowerCase();

            const password =
                authElements.signupPassword.value;

            const confirmation =
                authElements.confirmPassword.value;

            if (name.length < 2 || name.length > 40) {
                authMessage(
                    "Name must be between 2 and 40 characters.",
                    "error"
                );

                return;
            }

            if (password.length < 8) {
                authMessage(
                    "Password must contain at least 8 characters.",
                    "error"
                );

                return;
            }

            if (password !== confirmation) {
                authMessage(
                    "Your passwords do not match.",
                    "error"
                );

                return;
            }

            const users = getUsers();

            if (users.some(user => user.email === email)) {
                authMessage(
                    "An account with this email already exists in this browser.",
                    "error"
                );

                return;
            }

            const submit = authElements.signupForm
                .querySelector('[type="submit"]');

            submit.disabled = true;

            try {
                const salt = makeSalt();

                const passwordHash =
                    await derivePasswordHash(password, salt);

                const user = {
                    id: crypto.randomUUID(),
                    name,
                    email,
                    salt,
                    passwordHash,
                    createdAt: new Date().toISOString()
                };

                users.push(user);

                localStorage.setItem(
                    USERS_KEY,
                    JSON.stringify(users)
                );

                setLoginSession(user);

                authElements.signupForm.reset();

                showAccountProfile();

                showToast(
                    `Welcome to KinoLab, ${user.name}!`
                );

            } catch (error) {
                console.error("Signup error:", error);

                authMessage(
                    "Could not create your account. Please try again.",
                    "error"
                );

            } finally {
                submit.disabled = false;
            }
        }
    );

    // ==================================
    // LOGIN
    // ==================================

    authElements.loginForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            if (!window.crypto?.subtle) {
                authMessage(
                    "Login requires HTTPS or localhost.",
                    "error"
                );

                return;
            }

            const email =
                authElements.loginEmail.value.trim().toLowerCase();

            const password =
                authElements.loginPassword.value;

            const user = getUsers().find(
                item => item.email === email
            );

            if (!user) {
                authMessage(
                    "Incorrect email or password.",
                    "error"
                );

                return;
            }

            const submit = authElements.loginForm
                .querySelector('[type="submit"]');

            submit.disabled = true;

            try {
                const enteredHash =
                    await derivePasswordHash(
                        password,
                        user.salt
                    );

                if (enteredHash !== user.passwordHash) {
                    authMessage(
                        "Incorrect email or password.",
                        "error"
                    );

                    return;
                }

                setLoginSession(user);

                authElements.loginForm.reset();

                showAccountProfile();

                showToast(
                    `Welcome back, ${user.name}!`
                );

            } catch (error) {
                console.error("Login error:", error);

                authMessage(
                    "Login failed. Please try again.",
                    "error"
                );

            } finally {
                submit.disabled = false;
            }
        }
    );

    // ==================================
    // LOGOUT
    // ==================================

    document.getElementById("logoutButton")
        .addEventListener("click", () => {

            localStorage.removeItem(SESSION_KEY);

            watchlist = [];

            updateAccountButton();
            updateWatchlistCount();

            showLoginForm();

            authMessage("You have logged out.");

            showToast("You have logged out.");
        });

    // ==================================
    // PROFILE WATCHLIST BUTTON
    // ==================================

    document.getElementById("profileWatchlist")
        .addEventListener("click", () => {

            closeAuthModal();

            renderWatchlist();
        });
}

// ==================================
// START KINOLAB
// ==================================

initializeAuthentication();

updateAccountButton();

updateWatchlistCount();

loadPopular();
