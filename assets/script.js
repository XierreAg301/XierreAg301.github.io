// script.js - Auto scroll and active nav functionality

document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    // Function to remove active class from all nav links
    function removeActiveClass() {
        navLinks.forEach(link => link.classList.remove('active'));
    }

    // Function to add active class to the nav link corresponding to the current section
    function addActiveClass(target) {
        const activeLink = document.querySelector(`.nav-link[data-target="${target}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    const navbar = document.querySelector('.sticky');
    const navbarHeight = navbar ? navbar.offsetHeight : 0;

    // Add scroll margin to each section for sticky navbar offset
    sections.forEach(section => {
        section.style.scrollMarginTop = navbarHeight + 'px';
    });

    // Function to get the current section in view
    function getCurrentSection() {
        let current = '';
        const threshold = navbarHeight + 20;
        sections.forEach(section => {
            const rect = section.getBoundingClientRect();
            if (rect.top <= threshold && rect.bottom > threshold) {
                current = section.getAttribute('id');
            }
        });
        return current;
    }

    // Add click event listeners to nav links for smooth scrolling
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('data-target');
            const targetSection = document.getElementById(target);
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                // Set active immediately
                removeActiveClass();
                addActiveClass(target);
            }
        });
    });

    // IntersectionObserver to update active nav when sections enter view
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                removeActiveClass();
                addActiveClass(entry.target.id);
            }
        });
    }, {
        root: null,
        rootMargin: `-${navbarHeight}px 0px -55% 0px`,
        threshold: 0.25
    });

    sections.forEach(section => observer.observe(section));

    // Fallback scroll listener to ensure active state updates reliably
    window.addEventListener('scroll', function() {
        const currentSection = getCurrentSection();
        if (currentSection) {
            removeActiveClass();
            addActiveClass(currentSection);
        }
    });

    // Set initial active state on load
    const initialSection = getCurrentSection() || 'about';
    addActiveClass(initialSection);

    const leaderboardRows = document.getElementById('leaderboard-rows');
    const leaderboardStatus = document.getElementById('leaderboard-status');
    const leaderboardSearch = document.getElementById('leaderboard-search');
    const leaderboardEndpoints = [
        'https://bug-hunt-game-default-rtdb.asia-southeast1.firebasedatabase.app/users.json',
        'https://bug-hunt-game-default-rtdb.asia-southeast1.firebasedatabase.app/Users.json'
    ];
    const firebaseWebApiKey = window.FIREBASE_WEB_API_KEY || '';
    const presetFirebaseIdToken = window.FIREBASE_ID_TOKEN || '';
    const firestoreUsersEndpoint = 'https://firestore.googleapis.com/v1/projects/bug-hunt-game/databases/(default)/documents/users?pageSize=500';

    let pythonLevel1Players = [];

    function formatBestTime(value) {
        return Number(value).toFixed(2);
    }

    function renderLeaderboardRows(players) {
        if (!leaderboardRows) {
            return;
        }

        if (!players.length) {
            leaderboardRows.innerHTML = '<div class="px-4 py-4 text-center text-green-400">No Python Level 1 completions found.</div>';
            return;
        }

        leaderboardRows.innerHTML = players.map((player, index) => {
            const safeName = (player.username || 'Unknown').replace(/[&<>"']/g, function(char) {
                const htmlEscapes = {
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;'
                };
                return htmlEscapes[char];
            });

            return `
                <div class="grid grid-cols-3 px-4 py-3 hover:bg-[#1a2e10] transition">
                  <span>${index + 1}. ${safeName}</span>
                  <span class="text-center">Python</span>
                  <span class="text-right">${formatBestTime(player.bestTime)}</span>
                </div>
            `;
        }).join('');
    }

    function applySearchFilter() {
        const query = leaderboardSearch ? leaderboardSearch.value.trim().toLowerCase() : '';
        const filteredPlayers = pythonLevel1Players.filter((player) => {
            return (player.username || '').toLowerCase().includes(query);
        });

        renderLeaderboardRows(filteredPlayers);

        if (leaderboardStatus) {
            leaderboardStatus.textContent = `${filteredPlayers.length} player(s) shown from ${pythonLevel1Players.length} Python Level 1 completer(s).`;
        }
    }

    async function getFirebaseIdToken() {
        if (presetFirebaseIdToken) {
            return presetFirebaseIdToken;
        }

        if (!firebaseWebApiKey) {
            return '';
        }

        try {
            const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(firebaseWebApiKey)}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    returnSecureToken: true
                })
            });

            if (!response.ok) {
                return '';
            }

            const payload = await response.json();
            return payload.idToken || '';
        } catch (error) {
            console.warn('Anonymous auth failed:', error);
            return '';
        }
    }

    async function fetchUsersData(idToken) {
        let lastError = null;

        for (const endpoint of leaderboardEndpoints) {
            const requestUrl = idToken
                ? `${endpoint}?auth=${encodeURIComponent(idToken)}`
                : endpoint;

            try {
                const response = await fetch(requestUrl);
                const payload = await response.json();

                if (!response.ok) {
                    const message = payload && payload.error ? String(payload.error) : `HTTP ${response.status}`;
                    lastError = new Error(message);
                    continue;
                }

                if (payload && payload.error) {
                    lastError = new Error(String(payload.error));
                    continue;
                }

                if (payload && typeof payload === 'object') {
                    return payload;
                }
            } catch (error) {
                lastError = error;
            }
        }

        throw lastError || new Error('No valid users endpoint found.');
    }

    function readFirestoreValue(fieldValue) {
        if (!fieldValue || typeof fieldValue !== 'object') {
            return undefined;
        }

        if (Object.prototype.hasOwnProperty.call(fieldValue, 'stringValue')) {
            return fieldValue.stringValue;
        }
        if (Object.prototype.hasOwnProperty.call(fieldValue, 'booleanValue')) {
            return fieldValue.booleanValue;
        }
        if (Object.prototype.hasOwnProperty.call(fieldValue, 'doubleValue')) {
            return Number(fieldValue.doubleValue);
        }
        if (Object.prototype.hasOwnProperty.call(fieldValue, 'integerValue')) {
            return Number(fieldValue.integerValue);
        }

        return undefined;
    }

    function parseFirestoreUsers(documents) {
        return (documents || []).map((doc) => {
            const fields = doc && doc.fields ? doc.fields : {};
            return {
                username: readFirestoreValue(fields.username) || readFirestoreValue(fields.name) || 'Unknown',
                python_level1_completed: readFirestoreValue(fields.python_level1_completed) === true,
                python_level1_best_time: readFirestoreValue(fields.python_level1_best_time)
            };
        });
    }

    async function fetchFirestoreUsersData() {
        if (!firebaseWebApiKey) {
            throw new Error('Missing Firebase Web API key.');
        }

        const response = await fetch(`${firestoreUsersEndpoint}&key=${encodeURIComponent(firebaseWebApiKey)}`);
        const payload = await response.json();

        if (!response.ok) {
            const message = payload && payload.error && payload.error.message
                ? payload.error.message
                : `HTTP ${response.status}`;
            throw new Error(message);
        }

        if (!payload || !Array.isArray(payload.documents)) {
            return [];
        }

        return parseFirestoreUsers(payload.documents);
    }

    async function loadPythonLevel1Leaderboard() {
        if (!leaderboardRows || !leaderboardStatus) {
            return;
        }

        leaderboardStatus.textContent = 'Loading Python Level 1 leaderboard...';

        try {
            let users = [];

            try {
                users = await fetchFirestoreUsersData();
            } catch (firestoreError) {
                console.warn('Firestore load failed, trying RTDB fallback:', firestoreError);
                const idToken = await getFirebaseIdToken();
                const usersData = await fetchUsersData(idToken);
                users = usersData && typeof usersData === 'object' ? Object.values(usersData) : [];
            }

            pythonLevel1Players = users
                .filter((user) => user && user.python_level1_completed === true && typeof user.python_level1_best_time === 'number')
                .map((user) => ({
                    username: user.username || user.name || 'Unknown',
                    bestTime: user.python_level1_best_time
                }))
                .sort((a, b) => a.bestTime - b.bestTime);

            applySearchFilter();

            if (!pythonLevel1Players.length) {
                leaderboardStatus.textContent = 'No Python Level 1 completion data available yet.';
                return;
            }

            leaderboardStatus.textContent = `Loaded ${pythonLevel1Players.length} Python Level 1 completer(s).`;
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
            leaderboardRows.innerHTML = '<div class="px-4 py-4 text-center text-red-400">Unable to load leaderboard data right now.</div>';
            if (String(error.message || '').toLowerCase().includes('permission denied')) {
                leaderboardStatus.textContent = 'Permission denied by Firebase rules. Add a valid ID token or allow read access to /users.';
            } else {
                leaderboardStatus.textContent = 'Failed to load leaderboard data.';
            }
        }
    }

    if (leaderboardSearch) {
        leaderboardSearch.addEventListener('input', applySearchFilter);
    }

    loadPythonLevel1Leaderboard();
});