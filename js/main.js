/* ============================================================
   SENTINEL v2 — Elite Core Defense
   ============================================================ */

(function () {
    'use strict';

    /* ============ CONFIG ============ */

    var CONFIG = {
        playerHp: 5,
        playerRadius: 22,
        invulnTime: 1.0,
        waveIntermission: 2.4,
        powerupDropChance: 0.13,
        powerupDriftSpeed: 120,
        powerupLifetime: 12,
        comboDecayTime: 3.2,
        comboMax: 20,
        dashCooldown: 3.0,
        dashDuration: 0.18,
        dashDistance: 180,
        bombCooldown: 18.0,
        bossWaveInterval: 5
    };

    var WEAPONS = [
        { id: 'blaster', key: '1', name: 'Blaster', rate: 0.14, damage: 1, bullets: 1, spread: 0, speed: 820, radius: 3.5, color: '#ffe0c0', size: 2 },
        { id: 'shotgun', key: '2', name: 'Shotgun', rate: 0.42, damage: 1, bullets: 5, spread: 0.32, speed: 720, radius: 3, color: '#ffb84d', size: 1.5 },
        { id: 'railgun', key: '3', name: 'Railgun', rate: 0.65, damage: 4, bullets: 1, spread: 0, speed: 1600, radius: 4, color: '#4dd4ff', size: 3 }
    ];

    var ENEMY_TYPES = {
        drifter:   { hp: 1, speed: 55, radius: 11, color: '#ff8f4d', score: 10, shape: 'triangle', particleColor: '#ff8f4d' },
        chaser:    { hp: 2, speed: 92, radius: 9, color: '#ff4d4d', score: 20, shape: 'diamond', particleColor: '#ff4d4d' },
        tank:      { hp: 6, speed: 28, radius: 20, color: '#c23a3a', score: 55, shape: 'hexagon', particleColor: '#c23a3a' },
        splitter:  { hp: 3, speed: 62, radius: 15, color: '#ffb84d', score: 30, shape: 'square', particleColor: '#ffb84d' },
        sniper:    { hp: 2, speed: 32, radius: 12, color: '#b84dff', score: 40, shape: 'star', particleColor: '#b84dff', shoots: true, shootCooldown: 2.2, bulletSpeed: 340, stopDistance: 260 },
        bomber:    { hp: 2, speed: 45, radius: 14, color: '#ffd340', score: 35, shape: 'octa', particleColor: '#ffd340', explodesOnDeath: true, explodeRadius: 90 },
        shielded:  { hp: 2, speed: 42, radius: 14, color: '#4dd4ff', score: 45, shape: 'shield', particleColor: '#4dd4ff', shieldHp: 3, shieldRegen: 4.0 }
    };

    var BOSS_TYPES = [
        { id: 'devourer', name: "DEVOURER", hp: 60, radius: 42, speed: 26, color: '#b84dff', score: 500, spawnWave: 5 },
        { id: 'wraith',   name: "WRAITH",   hp: 90, radius: 38, speed: 42, color: '#ff4d4d', score: 800, spawnWave: 10 },
        { id: 'titan',    name: "TITAN",    hp: 160, radius: 52, speed: 20, color: '#ffd340', score: 1500, spawnWave: 15 }
    ];

    var POWERUP_TYPES = [
        { id: 'rapid',   icon: 'R', color: '#4dd4ff', name: 'RAPID',   duration: 10 },
        { id: 'triple',  icon: 'T', color: '#ffd340', name: 'TRIPLE',  duration: 10 },
        { id: 'shield',  icon: 'S', color: '#ffffff', name: 'SHIELD',  duration: 0 },
        { id: 'heal',    icon: 'H', color: '#ff5c33', name: 'HEAL',    duration: 0 }
    ];

    /* ============ STATE ============ */

    var state = {
        running: false, over: false, time: 0,
        W: 0, H: 0, cx: 0, cy: 0,
        mouse: { x: 0, y: 0 },
        firing: false,
        score: 0, wave: 0, hp: CONFIG.playerHp,
        invulnTime: 0, shakeTime: 0, shakeIntensity: 0, flashTime: 0,
        chromatic: 0,
        turret: { angle: -Math.PI / 2, cooldown: 0 },
        weaponIndex: 0,
        dash: { active: false, cooldown: 0, timeLeft: 0, startX: 0, startY: 0, endX: 0, endY: 0 },
        bomb: { cooldown: 0, charging: false, chargeTime: 0 },
        combo: { count: 0, multiplier: 1, timer: 0 },
        enemies: [], bullets: [], enemyBullets: [],
        particles: [], popups: [], shockwaves: [], powerups: [],
        activePowerups: { rapid: 0, triple: 0, shield: false },
        waveState: 'idle', waveTimer: 0,
        spawnQueue: [],
        currentBoss: null,
        stats: { kills: 0, shots: 0, hits: 0, bestWave: 0, bestScore: 0 }
    };

    /* ============ CANVAS ============ */

    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    /* ============ DOM ============ */

    var dom = {
        startScreen: document.getElementById('startScreen'),
        endScreen: document.getElementById('endScreen'),
        startBtn: document.getElementById('startBtn'),
        restartBtn: document.getElementById('restartBtn'),
        hpRow: document.getElementById('hpRow'),
        waveVal: document.getElementById('waveVal'),
        scoreVal: document.getElementById('scoreVal'),
        waveProgress: document.getElementById('waveProgress'),
        comboBlock: document.getElementById('comboBlock'),
        comboX: document.getElementById('comboX'),
        waveBanner: document.getElementById('waveBanner'),
        waveBannerNum: document.getElementById('waveBannerNum'),
        waveBannerSub: document.getElementById('waveBannerSub'),
        bossBar: document.getElementById('bossBar'),
        bossName: document.getElementById('bossName'),
        bossHpFill: document.getElementById('bossHpFill'),
        dashAbility: document.getElementById('dashAbility'),
        bombAbility: document.getElementById('bombAbility'),
        weaponSlots: [
            document.getElementById('weaponBlaster'),
            document.getElementById('weaponShotgun'),
            document.getElementById('weaponRailgun')
        ],
        finalScore: document.getElementById('finalScore'),
        finalWave: document.getElementById('finalWave'),
        rankName: document.getElementById('rankName'),
        statWave: document.getElementById('statWave'),
        statKills: document.getElementById('statKills'),
        statAcc: document.getElementById('statAcc'),
        statBest: document.getElementById('statBest')
    };

    /* ============================================================
       AUDIO — Prosедурal sound engine
       ============================================================ */

    var audioCtx = null;
    var masterGain = null;
    var noiseBuffer = null;
    var audioReady = false;
    var muted = false;

    function initAudio() {
        if (audioCtx) {
            if (audioCtx.state === 'suspended') {
                audioCtx.resume().catch(function () {});
            }
            return;
        }
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = audioCtx.createGain();
            masterGain.gain.value = 0.32;
            masterGain.connect(audioCtx.destination);

            var bufferSize = audioCtx.sampleRate;
            noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            var data = noiseBuffer.getChannelData(0);
            for (var i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            audioReady = true;
        } catch (e) {
            console.warn('[Audio] Tidak bisa inisialisasi:', e);
            audioReady = false;
        }
    }

    function resumeAudio() {
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
        }
    }

    function tone(freq, duration, type, vol, freqEnd, delay) {
        if (!audioReady || muted) return;
        try {
            var now = audioCtx.currentTime + (delay || 0);
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();

            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(Math.max(20, freq), now);

            if (freqEnd !== undefined && freqEnd !== null) {
                var safeEnd = Math.max(20, freqEnd);
                osc.frequency.exponentialRampToValueAtTime(safeEnd, now + duration * 0.9);
            }

            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(vol || 0.1, now + 0.004);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(now);
            osc.stop(now + duration + 0.05);
        } catch (e) {}
    }

    function noise(duration, vol, filterFreq, filterType, delay) {
        if (!audioReady || muted || !noiseBuffer) return;
        try {
            var now = audioCtx.currentTime + (delay || 0);
            var source = audioCtx.createBufferSource();
            source.buffer = noiseBuffer;

            var gain = audioCtx.createGain();
            gain.gain.setValueAtTime(vol || 0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            var filter = audioCtx.createBiquadFilter();
            filter.type = filterType || 'bandpass';
            filter.frequency.value = filterFreq || 1000;
            filter.Q.value = filterType === 'bandpass' ? 1.2 : 0.7;

            source.connect(filter);
            filter.connect(gain);
            gain.connect(masterGain);
            source.start(now);
            source.stop(now + duration + 0.02);
        } catch (e) {}
    }

    /* ---------- WEAPON FIRE ---------- */

    function playShootBlaster() {
        tone(2400, 0.06, 'square', 0.07, 700);
        tone(1300, 0.04, 'sawtooth', 0.04, 300, 0.01);
        noise(0.025, 0.035, 4500, 'highpass');
    }

    function playShootShotgun() {
        noise(0.16, 0.16, 700, 'lowpass');
        tone(180, 0.2, 'sawtooth', 0.11, 55);
        tone(85, 0.26, 'triangle', 0.12, 35);
        noise(0.05, 0.06, 3200, 'highpass', 0.02);
    }

    function playShootRailgun() {
        tone(500, 0.2, 'sine', 0.09, 3400);
        tone(1000, 0.16, 'triangle', 0.07, 4200, 0.01);
        noise(0.08, 0.05, 3000, 'highpass');
        setTimeout(function () {
            tone(3400, 0.15, 'sine', 0.05, 1600);
            noise(0.1, 0.03, 6000, 'highpass');
        }, 90);
    }

    /* ---------- HIT ---------- */

    function playHitSmall() {
        noise(0.02, 0.07, 5000, 'highpass');
        tone(3200, 0.03, 'square', 0.04, 1800);
    }

    function playHitShield() {
        tone(2800, 0.08, 'sine', 0.07, 4200);
        tone(4200, 0.06, 'triangle', 0.05, 6000);
        noise(0.05, 0.04, 6000, 'highpass');
    }

    /* ---------- KILL PER TYPE ---------- */

    function playKillDrifter() {
        tone(1400, 0.1, 'sine', 0.08, 450);
        tone(900, 0.07, 'triangle', 0.06, 250, 0.01);
        noise(0.05, 0.05, 1800, 'bandpass');
    }

    function playKillChaser() {
        tone(1800, 0.09, 'square', 0.07, 500);
        tone(1100, 0.08, 'sawtooth', 0.06, 300, 0.01);
        noise(0.06, 0.06, 2400, 'bandpass');
    }

    function playKillTank() {
        tone(160, 0.42, 'sawtooth', 0.16, 38);
        tone(320, 0.28, 'square', 0.09, 70);
        noise(0.42, 0.13, 450, 'lowpass');
        noise(0.12, 0.08, 2200, 'highpass', 0.02);
        setTimeout(function () {
            tone(2400, 0.08, 'sine', 0.04, 900);
        }, 60);
    }

    function playKillSplitter() {
        tone(900, 0.12, 'sawtooth', 0.09, 300);
        tone(600, 0.1, 'square', 0.07, 180, 0.04);
        noise(0.1, 0.07, 900, 'lowpass');
        noise(0.05, 0.05, 2800, 'highpass', 0.03);
    }

    function playKillSniper() {
        tone(2600, 0.15, 'sine', 0.08, 800);
        tone(1800, 0.1, 'triangle', 0.06, 500, 0.02);
        noise(0.12, 0.06, 4000, 'highpass');
    }

    function playKillBomber() {
        noise(0.45, 0.22, 320, 'lowpass');
        tone(110, 0.45, 'sawtooth', 0.19, 35);
        tone(220, 0.3, 'triangle', 0.13, 50);
        setTimeout(function () {
            noise(0.25, 0.1, 900, 'lowpass');
            tone(180, 0.2, 'square', 0.08, 60);
        }, 80);
    }

    function playKillShielded() {
        tone(2400, 0.16, 'sine', 0.09, 700);
        tone(3400, 0.1, 'sine', 0.07, 1200, 0.02);
        noise(0.18, 0.12, 4200, 'highpass');
        setTimeout(function () {
            tone(600, 0.18, 'triangle', 0.09, 180);
            noise(0.1, 0.06, 800, 'lowpass');
        }, 40);
    }

    function playBossKill() {
        tone(60, 1.3, 'sawtooth', 0.24, 30);
        tone(130, 0.9, 'square', 0.13, 45);
        noise(1.3, 0.28, 500, 'lowpass');
        setTimeout(function () {
            noise(0.8, 0.2, 1600, 'bandpass');
            tone(200, 0.55, 'triangle', 0.14, 60);
        }, 200);
        setTimeout(function () {
            noise(0.6, 0.14, 3200, 'highpass');
            tone(400, 0.45, 'sine', 0.1, 100);
        }, 500);
        setTimeout(function () {
            tone(880, 0.4, 'sine', 0.14, 880);
            tone(1100, 0.4, 'sine', 0.11, 1100, 0.02);
            tone(1320, 0.5, 'sine', 0.12, 1320, 0.04);
            tone(1760, 0.6, 'sine', 0.09, 1760, 0.06);
        }, 1050);
    }

    /* ---------- COMBO ---------- */

    var lastComboPlayed = 0;

    function playCombo(level) {
        if (level <= lastComboPlayed) return;
        lastComboPlayed = level;

        var baseFreq = 700 + Math.min(level, 18) * 70;
        tone(baseFreq, 0.07, 'sine', 0.06, baseFreq * 1.35);

        if (level > 0 && level % 5 === 0) {
            setTimeout(function () {
                tone(1047, 0.14, 'sine', 0.09);
                tone(1319, 0.14, 'sine', 0.08, null, 0.06);
                tone(1568, 0.2, 'sine', 0.08, null, 0.12);
            }, 30);
        }
    }

    function resetComboSound() {
        lastComboPlayed = 0;
    }

    /* ---------- ABILITIES ---------- */

    function playDashSound() {
        tone(2200, 0.16, 'sine', 0.07, 400);
        tone(800, 0.2, 'triangle', 0.06, 150);
        noise(0.15, 0.08, 3000, 'highpass');
    }

    function playBombSound() {
        tone(70, 0.6, 'sawtooth', 0.22, 25);
        tone(140, 0.45, 'square', 0.14, 40);
        noise(0.7, 0.24, 400, 'lowpass');
        setTimeout(function () {
            noise(0.4, 0.14, 1400, 'bandpass');
            tone(250, 0.35, 'triangle', 0.12, 60);
        }, 100);
    }

    function playPowerupSound() {
        tone(1047, 0.1, 'sine', 0.08);
        tone(1319, 0.12, 'sine', 0.08, null, 0.06);
        tone(1568, 0.15, 'sine', 0.09, null, 0.12);
        tone(2093, 0.2, 'sine', 0.08, null, 0.18);
    }

    function playWeaponSwitchSound() {
        tone(1400, 0.05, 'square', 0.06, 1800);
        noise(0.03, 0.03, 4000, 'highpass', 0.02);
    }

    function playPlayerDamage() {
        tone(100, 0.45, 'sawtooth', 0.15, 35);
        tone(200, 0.35, 'square', 0.1, 60);
        noise(0.35, 0.16, 500, 'lowpass');
        setTimeout(function () {
            tone(880, 0.14, 'square', 0.08);
            setTimeout(function () {
                tone(660, 0.14, 'square', 0.08);
            }, 160);
        }, 180);
    }

    function playBossSpawnSound() {
        tone(55, 1.4, 'sawtooth', 0.18, 40);
        tone(110, 1.0, 'triangle', 0.12, 60, 0.1);
        noise(1.0, 0.1, 300, 'lowpass');
        setTimeout(function () {
            tone(440, 0.2, 'square', 0.1);
            setTimeout(function () { tone(330, 0.25, 'square', 0.1); }, 220);
        }, 600);
    }

    /* ---------- MUTE ---------- */

    function toggleMute() {
        muted = !muted;
        var btn = document.getElementById('muteBtn');
        if (btn) btn.classList.toggle('muted', muted);
        try { localStorage.setItem('sentinel-muted', muted ? '1' : '0'); } catch (e) {}
        if (!muted) resumeAudio();
    }

    function initMuteState() {
        try {
            var saved = localStorage.getItem('sentinel-muted');
            if (saved === '1') {
                muted = true;
                var btn = document.getElementById('muteBtn');
                if (btn) btn.classList.add('muted');
            }
        } catch (e) {}
    }

    /* ============ RESIZE ============ */

    function resize() {
        var rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        state.W = rect.width;
        state.H = rect.height;
        state.cx = rect.width / 2;
        state.cy = rect.height / 2;
    }

    window.addEventListener('resize', resize);

    /* ============ INPUT ============ */

    function setupInput() {
        canvas.addEventListener('mousemove', function (e) {
            var rect = canvas.getBoundingClientRect();
            state.mouse.x = e.clientX - rect.left;
            state.mouse.y = e.clientY - rect.top;
        });

        canvas.addEventListener('mousedown', function (e) {
            if (e.button === 0) {
                state.firing = true;
                resumeAudio();
            }
        });

        canvas.addEventListener('mouseup', function (e) {
            if (e.button === 0) state.firing = false;
        });

        canvas.addEventListener('mouseleave', function () { state.firing = false; });
        canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

        canvas.addEventListener('touchstart', function (e) {
            e.preventDefault();
            var rect = canvas.getBoundingClientRect();
            var t = e.touches[0];
            state.mouse.x = t.clientX - rect.left;
            state.mouse.y = t.clientY - rect.top;
            state.firing = true;
            resumeAudio();
        }, { passive: false });

        canvas.addEventListener('touchmove', function (e) {
            e.preventDefault();
            var rect = canvas.getBoundingClientRect();
            var t = e.touches[0];
            state.mouse.x = t.clientX - rect.left;
            state.mouse.y = t.clientY - rect.top;
        }, { passive: false });

        canvas.addEventListener('touchend', function (e) {
            e.preventDefault();
            state.firing = false;
        }, { passive: false });

        document.addEventListener('keydown', function (e) {
            if (!state.running || state.over) return;
            var k = e.key.toLowerCase();

            if (k === ' ' || k === 'spacebar') {
                e.preventDefault();
                tryDash();
            } else if (k === 'shift') {
                e.preventDefault();
                tryBomb();
            } else if (k === '1' || k === '2' || k === '3') {
                var idx = parseInt(k, 10) - 1;
                if (idx >= 0 && idx < WEAPONS.length) switchWeapon(idx);
            } else if (k === 'e') {
                tryBomb();
            }
        });
    }

    /* ============ UTILS ============ */

    function rand(min, max) { return min + Math.random() * (max - min); }
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function pad2(n) { return String(n).padStart(2, '0'); }
    function distSq(x1, y1, x2, y2) { var dx = x1 - x2, dy = y1 - y2; return dx * dx + dy * dy; }
    function circlesCollide(x1, y1, r1, x2, y2, r2) { var r = r1 + r2; return distSq(x1, y1, x2, y2) < r * r; }
    function angleTo(x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); }

    /* ============ WEAPON SWITCH ============ */

    function switchWeapon(idx) {
        if (idx === state.weaponIndex) return;
        state.weaponIndex = idx;
        updateWeaponUI();
        playWeaponSwitchSound();
    }

    function updateWeaponUI() {
        dom.weaponSlots.forEach(function (slot, i) {
            if (!slot) return;
            slot.classList.toggle('active', i === state.weaponIndex);
        });
    }

    /* ============ DASH & BOMB ============ */

    function tryDash() {
        if (state.dash.cooldown > 0 || state.dash.active) return;
        state.dash.active = true;
        state.dash.timeLeft = CONFIG.dashDuration;
        state.dash.cooldown = CONFIG.dashCooldown;
        state.dash.startX = state.cx;
        state.dash.startY = state.cy;

        var dx = state.mouse.x - state.cx;
        var dy = state.mouse.y - state.cy;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        state.dash.endX = state.cx + (dx / dist) * CONFIG.dashDistance;
        state.dash.endY = state.cy + (dy / dist) * CONFIG.dashDistance;

        var margin = CONFIG.playerRadius + 20;
        state.dash.endX = Math.max(margin, Math.min(state.W - margin, state.dash.endX));
        state.dash.endY = Math.max(margin, Math.min(state.H - margin, state.dash.endY));

        state.invulnTime = Math.max(state.invulnTime, CONFIG.dashDuration + 0.1);
        state.chromatic = 0.5;
        playDashSound();

        for (var i = 0; i < 8; i++) {
            var t = i / 8;
            spawnParticles(
                state.cx + (state.dash.endX - state.cx) * t,
                state.cy + (state.dash.endY - state.cy) * t,
                '#4dd4ff', 2, 'trail'
            );
        }
    }

    function tryBomb() {
        if (state.bomb.cooldown > 0) return;
        state.bomb.cooldown = CONFIG.bombCooldown;

        for (var i = state.enemies.length - 1; i >= 0; i--) {
            var e = state.enemies[i];
            spawnParticles(e.x, e.y, e.color, 12);
            if (e.type === 'shielded' && e.shieldHp > 0) continue;
            killEnemy(e, i, true);
        }

        state.enemyBullets.length = 0;

        state.shockwaves.push({
            x: state.cx, y: state.cy,
            radius: 20, maxRadius: Math.max(state.W, state.H),
            life: 0.8, maxLife: 0.8,
            color: '#b84dff', width: 6
        });

        state.chromatic = 1.2;
        state.shakeTime = 0.6;
        state.shakeIntensity = 25;
        playBombSound();

        spawnPopup(state.cx, state.cy - 60, 'BOMB', '#b84dff');
    }

    /* ============ SPAWN ============ */

    function spawnEnemy(type) {
        var t = ENEMY_TYPES[type];
        var edge = Math.floor(Math.random() * 4);
        var m = 70;
        var x, y;
        if (edge === 0) { x = rand(0, state.W); y = -m; }
        else if (edge === 1) { x = state.W + m; y = rand(0, state.H); }
        else if (edge === 2) { x = rand(0, state.W); y = state.H + m; }
        else { x = -m; y = rand(0, state.H); }

        var speedMul = 1 + (state.wave - 1) * 0.045;

        state.enemies.push({
            type: type, x: x, y: y,
            hp: t.hp, maxHp: t.hp,
            radius: t.radius,
            speed: t.speed * speedMul,
            color: t.color,
            particleColor: t.particleColor || t.color,
            score: t.score,
            shape: t.shape,
            angle: 0,
            wobble: rand(0, Math.PI * 2),
            wobbleSpeed: rand(2, 4),
            spawnTime: state.time,
            shootCooldown: t.shoots ? rand(0.5, 1.5) : 0,
            stopDistance: t.stopDistance || 0,
            explodesOnDeath: t.explodesOnDeath || false,
            explodeRadius: t.explodeRadius || 0,
            shieldHp: t.shieldHp || 0,
            shieldMaxHp: t.shieldHp || 0,
            shieldRegen: t.shieldRegen || 0,
            shieldCooldown: 0
        });
    }

    function spawnBoss(bossDef) {
        var edge = Math.floor(Math.random() * 4);
        var x, y;
        if (edge === 0) { x = rand(0, state.W); y = -120; }
        else if (edge === 1) { x = state.W + 120; y = rand(0, state.H); }
        else if (edge === 2) { x = rand(0, state.W); y = state.H + 120; }
        else { x = -120; y = rand(0, state.H); }

        var boss = {
            isBoss: true,
            type: bossDef.id,
            name: bossDef.name,
            x: x, y: y,
            hp: bossDef.hp,
            maxHp: bossDef.hp,
            radius: bossDef.radius,
            speed: bossDef.speed,
            color: bossDef.color,
            score: bossDef.score,
            angle: 0,
            phase: 0,
            phaseTimer: 0,
            attackTimer: 0,
            spawnTime: state.time,
            rotation: 0
        };

        state.enemies.push(boss);
        state.currentBoss = boss;

        dom.bossBar.classList.remove('hidden');
        dom.bossName.textContent = boss.name;
        dom.bossHpFill.style.width = '100%';

        playBossSpawnSound();
        showWaveBannerText(state.wave, 'BOSS INCOMING');
    }

    function spawnBullet(angle, weapon) {
        var w = weapon || WEAPONS[state.weaponIndex];
        var bx = state.cx + Math.cos(angle) * (CONFIG.playerRadius + 8);
        var by = state.cy + Math.sin(angle) * (CONFIG.playerRadius + 8);

        state.bullets.push({
            x: bx, y: by,
            vx: Math.cos(angle) * w.speed,
            vy: Math.sin(angle) * w.speed,
            angle: angle,
            life: 1.4,
            damage: w.damage,
            radius: w.radius,
            color: w.color,
            weaponId: w.id,
            trail: []
        });
        state.stats.shots += w.bullets;
    }

    function spawnEnemyBullet(x, y, angle, speed, color) {
        state.enemyBullets.push({
            x: x, y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            radius: 4,
            color: color || '#ff4d4d',
            life: 4
        });
    }

    function spawnParticles(x, y, color, count, style) {
        for (var i = 0; i < count; i++) {
            var angle = rand(0, Math.PI * 2);
            var speed = style === 'trail' ? rand(20, 80) : rand(80, 300);
            state.particles.push({
                x: x, y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: style === 'trail' ? rand(0.2, 0.4) : rand(0.3, 0.8),
                maxLife: 0.8,
                color: color,
                size: style === 'trail' ? rand(1, 2) : rand(1, 3.5),
                gravity: style === 'trail' ? 0 : rand(-20, 20),
                type: style || 'spark'
            });
        }
    }

    function spawnShockwave(x, y, color, maxRadius, duration) {
        state.shockwaves.push({
            x: x, y: y,
            radius: 10,
            maxRadius: maxRadius || 120,
            life: duration || 0.5,
            maxLife: duration || 0.5,
            color: color || '#ff5c33',
            width: 3
        });
    }

    function spawnPopup(x, y, text, color) {
        state.popups.push({
            x: x, y: y, text: text,
            color: color || '#ede3cf',
            life: 0.9, maxLife: 0.9
        });
    }

    function maybeDropPowerup(x, y) {
        if (Math.random() > CONFIG.powerupDropChance) return;
        var p = pick(POWERUP_TYPES);
        state.powerups.push({
            x: x, y: y,
            type: p.id, icon: p.icon,
            color: p.color, name: p.name,
            duration: p.duration,
            age: 0,
            lifetime: CONFIG.powerupLifetime
        });
    }

    /* ============ FIRE ============ */

    function fire() {
        if (state.turret.cooldown > 0) return;

        var w = WEAPONS[state.weaponIndex];
        var rate = state.activePowerups.rapid > 0 ? w.rate * 0.5 : w.rate;
        state.turret.cooldown = rate;

        var baseAngle = state.turret.angle;

        if (w.id === 'shotgun') {
            for (var i = 0; i < w.bullets; i++) {
                var offset = (i - (w.bullets - 1) / 2) * (w.spread / w.bullets);
                spawnBullet(baseAngle + offset, w);
            }
            playShootShotgun();
        } else if (w.id === 'railgun') {
            spawnBullet(baseAngle, w);
            playShootRailgun();
            spawnShockwave(state.cx, state.cy, w.color, 40, 0.2);
        } else {
            spawnBullet(baseAngle, w);
            if (state.activePowerups.triple > 0) {
                spawnBullet(baseAngle - 0.18, w);
                spawnBullet(baseAngle + 0.18, w);
            }
            playShootBlaster();
        }

        var mz = CONFIG.playerRadius + 14;
        spawnParticles(state.cx + Math.cos(baseAngle) * mz, state.cy + Math.sin(baseAngle) * mz, w.color, 3, 'spark');
    }

    /* ============ WAVES ============ */

    function startWave(n) {
        state.wave = n;
        if (n > state.stats.bestWave) state.stats.bestWave = n;

        var isBossWave = (n % CONFIG.bossWaveInterval === 0);
        state.spawnQueue = [];

        if (isBossWave) {
            var bossIndex = Math.min(BOSS_TYPES.length - 1, Math.floor(n / CONFIG.bossWaveInterval) - 1);
            var bossDef = BOSS_TYPES[bossIndex];
            spawnBoss(bossDef);
            state.waveState = 'boss';
            updateHUD();
            return;
        }

        var count = 4 + n * 2;
        for (var i = 0; i < count; i++) {
            var type = 'drifter';
            var r = Math.random();
            if (n >= 2 && r < 0.28) type = 'chaser';
            if (n >= 3 && r < 0.10) type = 'tank';
            if (n >= 4 && r < 0.22) type = 'splitter';
            if (n >= 5 && r < 0.15) type = 'sniper';
            if (n >= 6 && r < 0.18) type = 'bomber';
            if (n >= 7 && r < 0.12) type = 'shielded';
            state.spawnQueue.push(type);
        }

        state.waveState = 'spawning';
        state.waveTimer = 0;

        showWaveBannerText(n, 'incoming');
        updateHUD();
    }

    function showWaveBannerText(num, sub) {
        dom.waveBannerNum.textContent = pad2(num);
        dom.waveBannerSub.textContent = sub;
        dom.waveBanner.classList.remove('hidden');
        void dom.waveBanner.offsetWidth;
        setTimeout(function () { dom.waveBanner.classList.add('hidden'); }, 2000);
    }

    /* ============ UPDATE ============ */

    function update(dt) {
        state.time += dt;

        var dx = state.mouse.x - state.cx;
        var dy = state.mouse.y - state.cy;
        if (dx !== 0 || dy !== 0) state.turret.angle = Math.atan2(dy, dx);

        if (state.turret.cooldown > 0) state.turret.cooldown -= dt;
        if (state.invulnTime > 0) state.invulnTime -= dt;
        if (state.dash.cooldown > 0) state.dash.cooldown -= dt;
        if (state.bomb.cooldown > 0) state.bomb.cooldown -= dt;

        if (state.dash.active) {
            state.dash.timeLeft -= dt;
            var t = 1 - (state.dash.timeLeft / CONFIG.dashDuration);
            t = Math.min(1, Math.max(0, t));
            state.cx = state.dash.startX + (state.dash.endX - state.dash.startX) * t;
            state.cy = state.dash.startY + (state.dash.endY - state.dash.startY) * t;
            if (state.dash.timeLeft <= 0) state.dash.active = false;
        }

        if (state.firing && !state.dash.active) fire();

        if (state.activePowerups.rapid > 0) state.activePowerups.rapid -= dt;
        if (state.activePowerups.triple > 0) state.activePowerups.triple -= dt;

        if (state.combo.count > 0) {
            state.combo.timer -= dt;
            if (state.combo.timer <= 0) {
                state.combo.count = 0;
                state.combo.multiplier = 1;
                updateComboUI();
            }
        }

        if (state.shakeTime > 0) {
            state.shakeTime -= dt;
            if (state.shakeTime <= 0) state.shakeIntensity = 0;
        }
        if (state.flashTime > 0) state.flashTime -= dt;
        if (state.chromatic > 0) state.chromatic = Math.max(0, state.chromatic - dt * 3);

        updateWaves(dt);
        updateEnemies(dt);
        updateBullets(dt);
        updateEnemyBullets(dt);
        updateParticles(dt);
        updatePopups(dt);
        updateShockwaves(dt);
        updatePowerups(dt);
        updateAbilityUI();
    }

    function updateWaves(dt) {
        if (state.waveState === 'spawning') {
            state.waveTimer -= dt;
            if (state.waveTimer <= 0 && state.spawnQueue.length > 0) {
                spawnEnemy(state.spawnQueue.shift());
                state.waveTimer = rand(0.4, 0.75);
            }
            if (state.spawnQueue.length === 0) state.waveState = 'active';
        } else if (state.waveState === 'active') {
            if (state.enemies.length === 0) {
                state.waveState = 'intermission';
                state.waveTimer = CONFIG.waveIntermission;
            }
        } else if (state.waveState === 'intermission') {
            state.waveTimer -= dt;
            if (state.waveTimer <= 0) startWave(state.wave + 1);
        } else if (state.waveState === 'boss') {
            if (state.enemies.length === 0) {
                state.currentBoss = null;
                dom.bossBar.classList.add('hidden');
                state.waveState = 'intermission';
                state.waveTimer = CONFIG.waveIntermission;
            }
        }
    }

    function updateEnemies(dt) {
        for (var i = state.enemies.length - 1; i >= 0; i--) {
            var e = state.enemies[i];

            if (e.isBoss) { updateBoss(e, dt); continue; }

            var dx = state.cx - e.x;
            var dy = state.cy - e.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1) continue;

            e.wobble += dt * e.wobbleSpeed;

            var nx = dx / dist;
            var ny = dy / dist;

            if (e.type === 'sniper' && dist < e.stopDistance) {
                e.x += (-ny * 30 + nx * 10) * dt;
                e.y += (nx * 30 + ny * 10) * dt;

                e.shootCooldown -= dt;
                if (e.shootCooldown <= 0) {
                    var shootAngle = angleTo(e.x, e.y, state.cx, state.cy);
                    spawnEnemyBullet(e.x, e.y, shootAngle, 340, '#b84dff');
                    e.shootCooldown = 2.2;
                    spawnParticles(e.x, e.y, '#b84dff', 4);
                }
            } else {
                var wobbleMul = 0.3;
                e.x += (nx * e.speed + Math.cos(e.wobble) * 20 * wobbleMul) * dt;
                e.y += (ny * e.speed + Math.sin(e.wobble) * 20 * wobbleMul) * dt;
            }

            e.angle = Math.atan2(dy, dx);

            if (e.type === 'shielded' && e.shieldHp < e.shieldMaxHp) {
                e.shieldCooldown -= dt;
                if (e.shieldCooldown <= 0) {
                    e.shieldHp++;
                    e.shieldCooldown = e.shieldRegen;
                }
            }

            if (!state.dash.active && circlesCollide(e.x, e.y, e.radius, state.cx, state.cy, CONFIG.playerRadius)) {
                if (state.activePowerups.shield) {
                    state.activePowerups.shield = false;
                    spawnParticles(e.x, e.y, '#ffffff', 14);
                    spawnPopup(e.x, e.y, 'SHIELD', '#ffffff');
                    spawnShockwave(e.x, e.y, '#ffffff', 80, 0.3);
                    killEnemy(e, i, true);
                    continue;
                }
                if (state.invulnTime <= 0) damagePlayer();
                spawnParticles(e.x, e.y, e.color, 8);
                if (e.explodesOnDeath) explodeEnemy(e);
                state.enemies.splice(i, 1);
            }
        }
    }

    function updateBoss(boss, dt) {
        boss.phaseTimer += dt;
        boss.rotation += dt * 0.6;

        var dx = state.cx - boss.x;
        var dy = state.cy - boss.y;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 200) {
            boss.x += (dx / dist) * boss.speed * dt;
            boss.y += (dy / dist) * boss.speed * dt;
        } else {
            var tangent = Math.atan2(dy, dx) + Math.PI / 2;
            boss.x += Math.cos(tangent) * boss.speed * 0.7 * dt;
            boss.y += Math.sin(tangent) * boss.speed * 0.7 * dt;
        }

        boss.angle = Math.atan2(dy, dx);

        boss.attackTimer -= dt;
        if (boss.attackTimer <= 0) {
            var hpRatio = boss.hp / boss.maxHp;
            var attackType = Math.floor(rand(0, 3));

            if (attackType === 0) {
                var count = hpRatio < 0.5 ? 16 : 12;
                for (var k = 0; k < count; k++) {
                    var a = (k / count) * Math.PI * 2 + boss.rotation;
                    spawnEnemyBullet(boss.x, boss.y, a, 200, boss.color);
                }
            } else if (attackType === 1) {
                var a2 = angleTo(boss.x, boss.y, state.cx, state.cy);
                spawnEnemyBullet(boss.x, boss.y, a2, 380, boss.color);
                spawnEnemyBullet(boss.x, boss.y, a2 - 0.15, 380, boss.color);
                spawnEnemyBullet(boss.x, boss.y, a2 + 0.15, 380, boss.color);
            } else {
                for (var k = 0; k < 6; k++) {
                    var a3 = boss.rotation + (k / 6) * Math.PI * 2;
                    spawnEnemyBullet(boss.x, boss.y, a3, 240, boss.color);
                }
            }

            boss.attackTimer = hpRatio < 0.4 ? 0.9 : 1.4;
            spawnShockwave(boss.x, boss.y, boss.color, boss.radius * 2, 0.4);
        }
    }

    function updateBullets(dt) {
        for (var i = state.bullets.length - 1; i >= 0; i--) {
            var b = state.bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;

            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 6) b.trail.shift();

            if (b.life <= 0 || b.x < -50 || b.x > state.W + 50 || b.y < -50 || b.y > state.H + 50) {
                state.bullets.splice(i, 1);
                continue;
            }

            for (var j = state.enemies.length - 1; j >= 0; j--) {
                var e = state.enemies[j];
                if (circlesCollide(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
                    if (e.type === 'shielded' && e.shieldHp > 0) {
                        e.shieldHp--;
                        spawnParticles(b.x, b.y, '#4dd4ff', 4);
                        spawnShockwave(b.x, b.y, '#4dd4ff', 30, 0.2);
                        state.bullets.splice(i, 1);
                        playHitShield();
                        break;
                    }

                    e.hp -= b.damage;
                    state.stats.hits++;
                    spawnParticles(b.x, b.y, e.color, 4);

                    if (b.weaponId === 'railgun' && e.hp > 0) {
                        continue;
                    }

                    state.bullets.splice(i, 1);
                    playHitSmall();

                    if (e.hp <= 0) {
                        killEnemy(e, j);
                    }
                    break;
                }
            }
        }
    }

    function updateEnemyBullets(dt) {
        for (var i = state.enemyBullets.length - 1; i >= 0; i--) {
            var b = state.enemyBullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;

            if (b.life <= 0 || b.x < -30 || b.x > state.W + 30 || b.y < -30 || b.y > state.H + 30) {
                state.enemyBullets.splice(i, 1);
                continue;
            }

            if (!state.dash.active && circlesCollide(b.x, b.y, b.radius, state.cx, state.cy, CONFIG.playerRadius)) {
                if (state.invulnTime <= 0) damagePlayer();
                state.enemyBullets.splice(i, 1);
            }
        }
    }

    function updateParticles(dt) {
        for (var i = state.particles.length - 1; i >= 0; i--) {
            var p = state.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.vx *= 0.94;
            p.vy *= 0.94;
            p.life -= dt;
            if (p.life <= 0) state.particles.splice(i, 1);
        }
    }

    function updatePopups(dt) {
        for (var i = state.popups.length - 1; i >= 0; i--) {
            var p = state.popups[i];
            p.y -= 40 * dt;
            p.life -= dt;
            if (p.life <= 0) state.popups.splice(i, 1);
        }
    }

    function updateShockwaves(dt) {
        for (var i = state.shockwaves.length - 1; i >= 0; i--) {
            var s = state.shockwaves[i];
            s.life -= dt;
            var t = 1 - (s.life / s.maxLife);
            s.radius = 10 + (s.maxRadius - 10) * t;
            if (s.life <= 0) state.shockwaves.splice(i, 1);
        }
    }

    function updatePowerups(dt) {
        for (var i = state.powerups.length - 1; i >= 0; i--) {
            var p = state.powerups[i];
            p.age += dt;

            var dx = state.cx - p.x;
            var dy = state.cy - p.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 1) {
                p.x += (dx / dist) * CONFIG.powerupDriftSpeed * dt;
                p.y += (dy / dist) * CONFIG.powerupDriftSpeed * dt;
            }

            if (circlesCollide(p.x, p.y, 16, state.cx, state.cy, CONFIG.playerRadius)) {
                activatePowerup(p);
                state.powerups.splice(i, 1);
                continue;
            }

            if (p.age > p.lifetime) state.powerups.splice(i, 1);
        }
    }

    function activatePowerup(p) {
        if (p.type === 'rapid') state.activePowerups.rapid = p.duration;
        else if (p.type === 'triple') state.activePowerups.triple = p.duration;
        else if (p.type === 'shield') state.activePowerups.shield = true;
        else if (p.type === 'heal') {
            state.hp = Math.min(CONFIG.playerHp, state.hp + 1);
            updateHPUI();
        }
        spawnParticles(p.x, p.y, p.color, 16);
        spawnShockwave(p.x, p.y, p.color, 80, 0.3);
        spawnPopup(state.cx, state.cy - 50, p.name, p.color);
        playPowerupSound();
    }

    function killEnemy(e, index, silent) {
        state.combo.count++;
        state.combo.timer = CONFIG.comboDecayTime;
        state.combo.multiplier = Math.min(CONFIG.comboMax, 1 + Math.floor(state.combo.count / 3));
        updateComboUI();

        var score = e.score * state.combo.multiplier;
        state.score += score;
        state.stats.kills++;

        spawnParticles(e.x, e.y, e.particleColor, 12);
        spawnShockwave(e.x, e.y, e.particleColor, 60, 0.35);
        spawnPopup(e.x, e.y, '+' + score, e.particleColor);

        if (!silent) {
            switch (e.type) {
                case 'drifter':  playKillDrifter(); break;
                case 'chaser':   playKillChaser(); break;
                case 'tank':     playKillTank(); break;
                case 'splitter': playKillSplitter(); break;
                case 'sniper':   playKillSniper(); break;
                case 'bomber':   playKillBomber(); break;
                case 'shielded': playKillShielded(); break;
                default:         playKillDrifter(); break;
            }
        }

        playCombo(state.combo.multiplier);

        if (e.explodesOnDeath) explodeEnemy(e);

        if (e.type === 'splitter') {
            for (var k = 0; k < 2; k++) {
                var ang = rand(0, Math.PI * 2);
                spawnEnemyAt('drifter', e.x + Math.cos(ang) * 20, e.y + Math.sin(ang) * 20);
            }
        }

        if (e.isBoss) {
            playBossKill();
            state.currentBoss = null;
            dom.bossBar.classList.add('hidden');
            state.score += 500;
            state.chromatic = 1.5;
            state.shakeTime = 0.8;
            state.shakeIntensity = 30;

            for (var k = 0; k < 60; k++) {
                var a2 = rand(0, Math.PI * 2);
                var sp = rand(100, 500);
                state.particles.push({
                    x: e.x, y: e.y,
                    vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp,
                    life: rand(0.5, 1.5), maxLife: 1.5,
                    color: e.color, size: rand(2, 5), gravity: 50, type: 'debris'
                });
            }
            for (var s = 0; s < 3; s++) {
                (function (i) {
                    setTimeout(function () {
                        spawnShockwave(e.x, e.y, e.color, 200 + i * 80, 0.6);
                    }, i * 100);
                })(s);
            }
            spawnPopup(state.cx, state.cy - 80, '+' + (e.score + 500), e.color);
        }

        maybeDropPowerup(e.x, e.y);
        state.enemies.splice(index, 1);
        updateHUD();
    }

    function spawnEnemyAt(type, x, y) {
        var t = ENEMY_TYPES[type];
        state.enemies.push({
            type: type, x: x, y: y,
            hp: 1, maxHp: 1,
            radius: 8,
            speed: 70,
            color: t.color,
            particleColor: t.particleColor,
            score: 5,
            shape: t.shape,
            angle: 0,
            wobble: rand(0, Math.PI * 2),
            wobbleSpeed: rand(2, 4),
            spawnTime: state.time,
            shootCooldown: 0,
            stopDistance: 0,
            explodesOnDeath: false,
            explodeRadius: 0,
            shieldHp: 0,
            shieldMaxHp: 0,
            shieldRegen: 0,
            shieldCooldown: 0
        });
    }

    function explodeEnemy(e) {
        spawnShockwave(e.x, e.y, '#ffd340', e.explodeRadius, 0.5);
        spawnParticles(e.x, e.y, '#ffd340', 20);

        for (var i = state.enemies.length - 1; i >= 0; i--) {
            var other = state.enemies[i];
            if (other === e) continue;
            if (distSq(e.x, e.y, other.x, other.y) < e.explodeRadius * e.explodeRadius) {
                other.hp -= 2;
                if (other.hp <= 0) killEnemy(other, i, true);
            }
        }

        if (distSq(e.x, e.y, state.cx, state.cy) < e.explodeRadius * e.explodeRadius && !state.dash.active) {
            if (state.invulnTime <= 0) damagePlayer();
        }
    }

    function damagePlayer() {
        state.hp--;
        state.invulnTime = CONFIG.invulnTime;
        state.shakeTime = 0.4;
        state.shakeIntensity = 15;
        state.flashTime = 0.3;
        state.chromatic = 1.0;
        state.combo.count = 0;
        state.combo.multiplier = 1;
        updateComboUI();
        updateHPUI();
        playPlayerDamage();
        resetComboSound();
        if (state.hp <= 0) endGame();
    }

    /* ============ RENDER ============ */

    function render() {
        ctx.save();

        if (state.shakeIntensity > 0) {
            var amt = state.shakeIntensity * (state.shakeTime / 0.4);
            ctx.translate(rand(-amt, amt), rand(-amt, amt));
        }

        ctx.fillStyle = '#08070a';
        ctx.fillRect(-30, -30, state.W + 60, state.H + 60);

        drawGrid();
        drawCenterGlow();
        drawShockwaves();
        drawParticles();
        drawPowerups();
        drawEnemyBullets();
        drawBullets();
        drawEnemies();
        drawTurret();
        drawAimReticle();
        drawPopups();

        if (state.flashTime > 0) {
            var alpha = (state.flashTime / 0.3) * 0.2;
            ctx.fillStyle = 'rgba(255, 77, 77, ' + alpha + ')';
            ctx.fillRect(-30, -30, state.W + 60, state.H + 60);
        }

        if (state.chromatic > 0) {
            ctx.fillStyle = 'rgba(255, 92, 51, ' + (state.chromatic * 0.04) + ')';
            ctx.fillRect(-30, -30, state.W + 60, state.H + 60);
        }

        ctx.restore();

        drawVignette();
    }

    function drawGrid() {
        var gs = 48;
        ctx.strokeStyle = 'rgba(237, 227, 207, 0.022)';
        ctx.lineWidth = 1;
        var ox = state.cx % gs;
        var oy = state.cy % gs;
        ctx.beginPath();
        for (var x = -gs + ox; x < state.W + gs; x += gs) {
            ctx.moveTo(x, 0); ctx.lineTo(x, state.H);
        }
        for (var y = -gs + oy; y < state.H + gs; y += gs) {
            ctx.moveTo(0, y); ctx.lineTo(state.W, y);
        }
        ctx.stroke();
    }

    function drawCenterGlow() {
        var pulse = 0.5 + Math.sin(state.time * 2) * 0.15;
        var r = 130 + Math.sin(state.time * 1.5) * 12;
        var grad = ctx.createRadialGradient(state.cx, state.cy, 0, state.cx, state.cy, r);
        grad.addColorStop(0, 'rgba(255, 92, 51, ' + (0.08 * pulse) + ')');
        grad.addColorStop(0.5, 'rgba(255, 92, 51, 0.025)');
        grad.addColorStop(1, 'rgba(255, 92, 51, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(state.cx, state.cy, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawShockwaves() {
        for (var i = 0; i < state.shockwaves.length; i++) {
            var s = state.shockwaves[i];
            var alpha = s.life / s.maxLife;
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = alpha * 0.7;
            ctx.lineWidth = s.width * alpha;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    function drawParticles() {
        ctx.save();
        for (var i = 0; i < state.particles.length; i++) {
            var p = state.particles[i];
            var alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            if (p.type === 'debris') {
                ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawPowerups() {
        for (var i = 0; i < state.powerups.length; i++) {
            var p = state.powerups[i];
            var pulse = 1 + Math.sin(state.time * 6) * 0.12;
            var alpha = p.age > p.lifetime - 2 ? 0.5 + Math.sin(state.time * 12) * 0.5 : 1;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(state.time * 0.8);

            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.5;
            var size = 16 * pulse;
            ctx.beginPath();
            for (var s = 0; s < 4; s++) {
                var a = (s / 4) * Math.PI * 2;
                var x = Math.cos(a) * size;
                var y = Math.sin(a) * size;
                if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();

            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;
            ctx.stroke();
            ctx.shadowBlur = 0;

            ctx.rotate(-state.time * 0.8);
            ctx.fillStyle = p.color;
            ctx.font = 'bold 13px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.icon, 0, 1);
            ctx.restore();
        }
    }

    function drawBullets() {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var i = 0; i < state.bullets.length; i++) {
            var b = state.bullets[i];

            if (b.trail.length > 1) {
                for (var t = 1; t < b.trail.length; t++) {
                    var tr = b.trail[t];
                    var prev = b.trail[t - 1];
                    var alpha = t / b.trail.length;
                    ctx.strokeStyle = b.color;
                    ctx.globalAlpha = alpha * 0.4;
                    ctx.lineWidth = b.radius * 1.5;
                    ctx.beginPath();
                    ctx.moveTo(prev.x, prev.y);
                    ctx.lineTo(tr.x, tr.y);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            }

            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            if (b.weaponId === 'railgun') {
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 1.5;
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(b.x - Math.cos(b.angle) * 80, b.y - Math.sin(b.angle) * 80);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
        ctx.restore();
    }

    function drawEnemyBullets() {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var i = 0; i < state.enemyBullets.length; i++) {
            var b = state.enemyBullets[i];
            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        ctx.restore();
    }

    function drawEnemies() {
        for (var i = 0; i < state.enemies.length; i++) {
            var e = state.enemies[i];
            if (e.isBoss) { drawBoss(e); continue; }

            var age = state.time - e.spawnTime;
            var alpha = Math.min(1, age / 0.3);

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(e.x, e.y);
            ctx.rotate(e.angle);

            ctx.fillStyle = e.color;
            ctx.strokeStyle = e.color;
            ctx.lineWidth = 1.5;
            ctx.shadowColor = e.color;
            ctx.shadowBlur = 8;

            drawShape(e.shape, e.radius);
            ctx.shadowBlur = 0;

            ctx.restore();

            if (e.shieldHp > 0) {
                ctx.save();
                ctx.strokeStyle = '#4dd4ff';
                ctx.globalAlpha = 0.6 + Math.sin(state.time * 8) * 0.2;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            if (e.maxHp > 1 && e.hp < e.maxHp) {
                var w = e.radius * 1.8;
                var h = 2.5;
                var bx = e.x - w / 2;
                var by = e.y - e.radius - 10;
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(bx, by, w, h);
                ctx.fillStyle = e.color;
                ctx.fillRect(bx, by, w * (e.hp / e.maxHp), h);
            }
        }
    }

    function drawShape(shape, r) {
        ctx.beginPath();
        if (shape === 'triangle') {
            ctx.moveTo(r, 0);
            ctx.lineTo(-r * 0.65, -r * 0.75);
            ctx.lineTo(-r * 0.65, r * 0.75);
            ctx.closePath();
            ctx.fill();
        } else if (shape === 'diamond') {
            ctx.moveTo(r, 0);
            ctx.lineTo(0, r * 0.65);
            ctx.lineTo(-r, 0);
            ctx.lineTo(0, -r * 0.65);
            ctx.closePath();
            ctx.fill();
        } else if (shape === 'hexagon') {
            for (var s = 0; s < 6; s++) {
                var a = (s / 6) * Math.PI * 2;
                var x = Math.cos(a) * r;
                var y = Math.sin(a) * r;
                if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#08070a';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
            ctx.fill();
        } else if (shape === 'square') {
            ctx.fillRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
            ctx.fillStyle = '#08070a';
            ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
        } else if (shape === 'star') {
            for (var k = 0; k < 10; k++) {
                var a2 = (k / 10) * Math.PI * 2 - Math.PI / 2;
                var rad = k % 2 === 0 ? r : r * 0.45;
                var x2 = Math.cos(a2) * rad;
                var y2 = Math.sin(a2) * rad;
                if (k === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
            }
            ctx.closePath();
            ctx.fill();
        } else if (shape === 'octa') {
            ctx.moveTo(r, 0);
            ctx.lineTo(0, r * 0.7);
            ctx.lineTo(-r, 0);
            ctx.lineTo(0, -r * 0.7);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#08070a';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
            ctx.fill();
        } else if (shape === 'shield') {
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.7, -r * 0.3);
            ctx.lineTo(r * 0.5, r * 0.7);
            ctx.lineTo(0, r);
            ctx.lineTo(-r * 0.5, r * 0.7);
            ctx.lineTo(-r * 0.7, -r * 0.3);
            ctx.closePath();
            ctx.fill();
        }
    }

    function drawBoss(boss) {
        var age = state.time - boss.spawnTime;
        var alpha = Math.min(1, age / 0.5);
        var pulse = 1 + Math.sin(state.time * 4) * 0.05;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(boss.x, boss.y);

        var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, boss.radius * 1.5);
        grad.addColorStop(0, boss.color);
        grad.addColorStop(0.5, boss.color + '40');
        grad.addColorStop(1, boss.color + '00');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, boss.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(boss.rotation);
        ctx.strokeStyle = boss.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, boss.radius * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.rotate(-boss.rotation);
        ctx.fillStyle = boss.color;
        ctx.shadowColor = boss.color;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
            var a = (i / 8) * Math.PI * 2 + boss.rotation * 0.3;
            var r = boss.radius * (i % 2 === 0 ? 1 : 0.75) * pulse;
            var x = Math.cos(a) * r;
            var y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#08070a';
        ctx.beginPath();
        ctx.arc(0, 0, boss.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();

        var eyeAngle = boss.angle;
        ctx.fillStyle = boss.color;
        ctx.beginPath();
        ctx.arc(Math.cos(eyeAngle) * boss.radius * 0.25, Math.sin(eyeAngle) * boss.radius * 0.25, boss.radius * 0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function drawTurret() {
        var visible = state.invulnTime <= 0 || Math.floor(state.time * 20) % 2 === 0;
        if (!visible && !state.dash.active) return;

        if (state.activePowerups.shield) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.5 + Math.sin(state.time * 8) * 0.3) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(state.cx, state.cy, CONFIG.playerRadius + 14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (state.dash.active) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = '#4dd4ff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(state.dash.startX, state.dash.startY);
            ctx.lineTo(state.cx, state.cy);
            ctx.stroke();
            ctx.restore();
        }

        ctx.strokeStyle = 'rgba(237, 227, 207, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(state.cx, state.cy, CONFIG.playerRadius + 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.save();
        ctx.translate(state.cx, state.cy);
        ctx.rotate(state.time * 0.4);
        ctx.strokeStyle = 'rgba(255, 92, 51, 0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, CONFIG.playerRadius - 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(state.cx, state.cy);
        ctx.rotate(state.turret.angle);

        var w = WEAPONS[state.weaponIndex];
        var barrelColor = w.color;
        var barrelLen = CONFIG.playerRadius + 10;
        var barrelW = 6;

        ctx.fillStyle = '#ede3cf';
        ctx.fillRect(0, -barrelW / 2, barrelLen, barrelW);

        ctx.fillStyle = barrelColor;
        ctx.fillRect(barrelLen - 8, -barrelW / 2 - 1, 6, barrelW + 2);

        if (state.turret.cooldown > 0) {
            var glow = state.turret.cooldown / w.rate;
            ctx.fillStyle = barrelColor;
            ctx.globalAlpha = glow * 0.6;
            ctx.beginPath();
            ctx.arc(barrelLen + 4, 0, 8 * glow, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.restore();

        ctx.fillStyle = '#ede3cf';
        ctx.beginPath();
        ctx.arc(state.cx, state.cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#08070a';
        ctx.beginPath();
        ctx.arc(state.cx, state.cy, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawAimReticle() {
        var x = state.mouse.x;
        var y = state.mouse.y;
        var pulse = 1 + Math.sin(state.time * 6) * 0.1;

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 92, 51, 0.8)';
        ctx.lineWidth = 1.5;

        var size = 10 * pulse;
        ctx.beginPath();
        ctx.moveTo(x - size, y); ctx.lineTo(x - size + 4, y);
        ctx.moveTo(x + size - 4, y); ctx.lineTo(x + size, y);
        ctx.moveTo(x, y - size); ctx.lineTo(x, y - size + 4);
        ctx.moveTo(x, y + size - 4); ctx.lineTo(x, y + size);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 92, 51, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y, size + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }

    function drawPopups() {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        for (var i = 0; i < state.popups.length; i++) {
            var p = state.popups[i];
            var alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
        }
        ctx.restore();
    }

    function drawVignette() {
        var grad = ctx.createRadialGradient(
            state.W / 2, state.H / 2, Math.min(state.W, state.H) * 0.35,
            state.W / 2, state.H / 2, Math.max(state.W, state.H) * 0.75
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.55)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, state.W, state.H);
    }

    /* ============ UI UPDATE ============ */

    function updateHUD() {
        dom.waveVal.textContent = pad2(Math.max(1, state.wave));
        dom.scoreVal.textContent = state.score.toLocaleString('id-ID');
    }

    function updateHPUI() {
        dom.hpRow.innerHTML = '';
        for (var i = 0; i < CONFIG.playerHp; i++) {
            var seg = document.createElement('div');
            seg.className = 'hp-seg' + (i >= state.hp ? ' hp-seg--empty' : '');
            dom.hpRow.appendChild(seg);
        }
        if (state.hp < CONFIG.playerHp) {
            var segs = dom.hpRow.querySelectorAll('.hp-seg');
            if (segs[state.hp]) segs[state.hp].classList.add('hp-seg--hit');
        }
    }

    function updateComboUI() {
        if (state.combo.count >= 3) {
            dom.comboBlock.classList.add('active');
            dom.comboX.textContent = '×' + state.combo.multiplier;
        } else {
            dom.comboBlock.classList.remove('active');
        }
    }

    function updateAbilityUI() {
        if (state.dash.cooldown <= 0) {
            dom.dashAbility.classList.add('ability--ready');
            dom.dashAbility.querySelector('.ability-ring').style.setProperty('--cooldown-pct', '0%');
        } else {
            dom.dashAbility.classList.remove('ability--ready');
            var pct = (1 - state.dash.cooldown / CONFIG.dashCooldown) * 100;
            dom.dashAbility.querySelector('.ability-ring').style.setProperty('--cooldown-pct', pct + '%');
        }

        if (state.bomb.cooldown <= 0) {
            dom.bombAbility.classList.add('ability--ready');
            dom.bombAbility.querySelector('.ability-ring').style.setProperty('--cooldown-pct', '0%');
        } else {
            dom.bombAbility.classList.remove('ability--ready');
            var pct2 = (1 - state.bomb.cooldown / CONFIG.bombCooldown) * 100;
            dom.bombAbility.querySelector('.ability-ring').style.setProperty('--cooldown-pct', pct2 + '%');
        }
    }

    function updateBossUI() {
        if (state.currentBoss) {
            var pct = Math.max(0, state.currentBoss.hp / state.currentBoss.maxHp);
            dom.bossHpFill.style.width = (pct * 100) + '%';
        }
    }

    /* ============ GAME FLOW ============ */

    function startGame() {
        initAudio();
        resumeAudio();
        resize();

        state.running = true;
        state.over = false;
        state.score = 0;
        state.wave = 0;
        state.hp = CONFIG.playerHp;
        state.invulnTime = 0;
        state.shakeTime = 0;
        state.chromatic = 0;
        state.turret = { angle: -Math.PI / 2, cooldown: 0 };
        state.weaponIndex = 0;
        state.dash = { active: false, cooldown: 0, timeLeft: 0, startX: 0, startY: 0, endX: 0, endY: 0 };
        state.bomb = { cooldown: 0, charging: false, chargeTime: 0 };
        state.combo = { count: 0, multiplier: 1, timer: 0 };
        state.enemies = [];
        state.bullets = [];
        state.enemyBullets = [];
        state.particles = [];
        state.popups = [];
        state.shockwaves = [];
        state.powerups = [];
        state.activePowerups = { rapid: 0, triple: 0, shield: false };
        state.waveState = 'idle';
        state.waveTimer = 0;
        state.spawnQueue = [];
        state.currentBoss = null;
        state.stats = { kills: 0, shots: 0, hits: 0, bestWave: state.stats.bestWave, bestScore: state.stats.bestScore };
        lastComboPlayed = 0;

        dom.startScreen.classList.add('hidden');
        dom.endScreen.classList.add('hidden');
        dom.bossBar.classList.add('hidden');
        updateHPUI();
        updateHUD();
        updateComboUI();
        updateWeaponUI();
        updateAbilityUI();

        state.mouse.x = state.cx;
        state.mouse.y = state.cy - 100;

        startWave(1);
    }

    function endGame() {
        state.running = false;
        state.over = true;
        state.firing = false;

        if (state.score > state.stats.bestScore) state.stats.bestScore = state.score;

        setTimeout(function () {
            dom.endScreen.classList.remove('hidden');
            animateNumber(dom.finalScore, 0, state.score, 900);
            dom.finalWave.textContent = 'Wave ' + pad2(state.stats.bestWave);

            var rank = getRank(state.score, state.stats.bestWave);
            dom.rankName.textContent = rank.name;
            dom.rankName.style.color = rank.color;

            var accuracy = state.stats.shots > 0 ? Math.round((state.stats.hits / state.stats.shots) * 100) : 0;
            dom.statWave.textContent = state.stats.bestWave;
            dom.statKills.textContent = state.stats.kills;
            dom.statAcc.textContent = accuracy + '%';
            dom.statBest.textContent = state.stats.bestScore.toLocaleString('id-ID');
        }, 700);
    }

    function getRank(score, wave) {
        if (wave >= 20) return { name: 'Ascendant', color: '#b84dff' };
        if (wave >= 15) return { name: 'Sentinel Prime', color: '#ff5c33' };
        if (wave >= 10) return { name: 'Vanguard', color: '#ff8f4d' };
        if (wave >= 7) return { name: 'Operator', color: '#ffb84d' };
        if (wave >= 5) return { name: 'Analyst', color: '#ede3cf' };
        if (wave >= 3) return { name: 'Rookie', color: '#a89e88' };
        return { name: 'Magang', color: '#6a6154' };
    }

    function animateNumber(el, from, to, duration) {
        var start = performance.now();
        function step(now) {
            var p = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(from + (to - from) * eased).toLocaleString('id-ID');
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = to.toLocaleString('id-ID');
        }
        requestAnimationFrame(step);
    }

    /* ============ MAIN LOOP ============ */

    var lastFrameTime = 0;

    function loop(now) {
        if (!lastFrameTime) lastFrameTime = now;
        var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        if (state.running && !state.over) {
            update(dt);
            updateBossUI();
            if (state.waveState === 'active' || state.waveState === 'spawning') {
                var total = 4 + state.wave * 2;
                var remaining = state.spawnQueue.length + state.enemies.length;
                var pct = Math.min(1, 1 - remaining / Math.max(1, total));
                dom.waveProgress.style.strokeDashoffset = 94.2 * (1 - pct);
            }
        } else {
            state.time += dt;
        }

        render();
        requestAnimationFrame(loop);
    }

    /* ============ INIT ============ */

    document.addEventListener('DOMContentLoaded', function () {
        resize();
        setupInput();
        initMuteState();

        var muteBtn = document.getElementById('muteBtn');
        if (muteBtn) {
            muteBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                toggleMute();
            });
        }

        dom.startBtn.addEventListener('click', startGame);
        dom.restartBtn.addEventListener('click', startGame);

        // Audio resume on any first interaction
        document.addEventListener('click', resumeAudio, { once: true });
        document.addEventListener('touchstart', resumeAudio, { once: true });
        document.addEventListener('keydown', resumeAudio, { once: true });

        requestAnimationFrame(loop);
    });

})();