// Doodle Jump
// main game file

// canvas stuff
const W = 400;
const H = 600;

// colors (VC palette)
const CYAN = [0, 245, 255];
const PINK = [255, 46, 155];
const GOLD = [255, 205, 55];
const WHITE = [255, 240, 250];

// game variables
let player;
let platforms = [];
let dustParticles = []; // little puffs that appear when the robot jumps/lands
let scorePopups = [];
let camY = 0;
let maxY;

let score = 0;
let highScore = 0;
let level = 1;
let levelAlpha = 0;
let gameState = "start"; // "start" | "playing" | "gameover"
let debugOn = false;
let paused = false;
let jumpCount = 0; // how many times we've bounced this run
let startTime = 0; // millis() when the run started, used to show survival time
let finalTime = 0; // survival time, frozen the moment the run ends

let confettiParticles = [];
let celebratedThisRun = false; // only pop confetti once per run, the first time we beat the old best
let newBestAlpha = 0;

let helicopters = [];
let nextHeliTime = 0;

let cocktails = [];
let doubleScoreEnd = 0;

// background music variables
const TRACKS = [
    {
        name: "Midnight City :)",
        stepMs: 140,
        lead: [71, 0, 76, 0, 75, 0, 71, 68, 0, 0, 71, 0, 76, 0, 75, 0, 71, 0, 78, 0, 76, 0, 75, 71, 0, 0, 76, 0, 75, 0, 71, 0],
        bass: [56, 56, 68, 56, 56, 56, 68, 56, 52, 52, 64, 52, 52, 52, 64, 52, 59, 59, 71, 59, 59, 59, 71, 59, 54, 54, 66, 54, 54, 54, 66, 54]
    },
    {
        name: "Flower in a Hurricane :)",
        stepMs: 130,
        lead: [62, 65, 69, 74, 72, 69, 65, 62, 70, 74, 77, 74, 72, 70, 69, 65, 69, 72, 76, 72, 69, 65, 62, 65, 67, 70, 74, 72, 69, 67, 64, 62],
        bass: [50, 50, 62, 50, 50, 50, 62, 50, 46, 46, 58, 46, 46, 46, 58, 46, 53, 53, 65, 53, 53, 53, 65, 53, 48, 48, 60, 48, 48, 48, 60, 48]
    },
    {
        name: "Hot Together :)",
        stepMs: 125,
        lead: [72, 0, 75, 77, 0, 80, 77, 75, 72, 0, 70, 72, 0, 0, 68, 0, 70, 0, 72, 75, 0, 77, 75, 72, 75, 0, 77, 80, 0, 77, 75, 72],
        bass: [53, 65, 53, 65, 53, 65, 53, 65, 56, 68, 56, 68, 56, 68, 56, 68, 58, 70, 58, 70, 58, 70, 58, 70, 60, 72, 60, 72, 60, 72, 60, 72]
    },
    {
        name: "Love Is a Long Road :)",
        stepMs: 120,
        lead: [69, 0, 72, 0, 74, 0, 76, 74, 72, 0, 69, 0, 67, 0, 69, 0, 72, 0, 74, 0, 76, 0, 79, 76, 74, 0, 72, 0, 69, 0, 67, 0],
        bass: [45, 45, 45, 45, 45, 45, 45, 45, 43, 43, 43, 43, 43, 43, 43, 43, 41, 41, 41, 41, 41, 41, 41, 41, 40, 40, 40, 40, 43, 43, 43, 43]
    }
];

let musicOn = true;
let audioCtx = null;
let musicTimer = null;
let currentTrack = 0;
let currentStep = 0;
let trackBannerAlpha = 0;

function playJumpSound(isBoost = false) {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    let now = audioCtx.currentTime;
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(isBoost ? 320 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(isBoost ? 960 : 580, now + (isBoost ? 0.2 : 0.12));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBoost ? 0.14 : 0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoost ? 0.21 : 0.13));

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + (isBoost ? 0.22 : 0.14));
}

function playDriftSound() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    let now = audioCtx.currentTime;
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.18);
}

function playCocktailSound() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    let now = audioCtx.currentTime;
    let notes = [987.77, 1318.51];
    for (let i = 0; i < notes.length; i++) {
        let t = now + i * 0.07;
        let osc = audioCtx.createOscillator();
        let gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.23);
    }
}

function playSynthNote(midi, dur, type, vol) {
    if (!audioCtx || !midi) return;
    let now = audioCtx.currentTime;
    let osc = audioCtx.createOscillator();
    let filter = audioCtx.createBiquadFilter();
    let gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(440 * Math.pow(2, (midi - 69) / 12), now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(type === "sawtooth" ? 1500 : 900, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + dur + 0.02);
}

function startMusic() {
    if (!musicOn) return;
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    if (musicTimer) return;

    let scheduleStep = () => {
        if (!musicOn) return;
        let track = TRACKS[currentTrack];
        let idx = currentStep % track.lead.length;

        playSynthNote(track.lead[idx], (track.stepMs / 1000) * 1.35, "sawtooth", 0.055);
        playSynthNote(track.bass[idx], (track.stepMs / 1000) * 0.9, "triangle", 0.075);

        currentStep++;
        if (currentStep >= track.lead.length * 6) {
            currentStep = 0;
            currentTrack = (currentTrack + 1) % TRACKS.length;
        }
        musicTimer = setTimeout(scheduleStep, TRACKS[currentTrack].stepMs);
    };
    scheduleStep();
}

function stopMusic() {
    if (musicTimer) {
        clearTimeout(musicTimer);
        musicTimer = null;
    }
}

function toggleMusic() {
    musicOn = !musicOn;
    trackBannerAlpha = 255;
    if (musicOn) {
        startMusic();
    } else {
        stopMusic();
    }
}

function isMusicButtonClicked(mx, my) {
    return mx >= 260 && mx <= 296 && my >= 5 && my <= 35;
}

function drawMusicButton() {
    push();
    let bx = 264;
    let by = 9;
    let bw = 28;
    let bh = 22;

    fill(18, 6, 40, 200);
    stroke(musicOn ? color(...CYAN) : color(170, 70, 125));
    strokeWeight(1.5);
    rect(bx, by, bw, bh, 5);

    // speaker icon
    noStroke();
    fill(musicOn ? color(...CYAN) : color(170, 70, 125));
    rect(bx + 6, by + 8, 4, 6, 1);
    triangle(bx + 10, by + 8, bx + 15, by + 4, bx + 15, by + 18);
    triangle(bx + 10, by + 8, bx + 10, by + 14, bx + 15, by + 18);

    if (musicOn) {
        noFill();
        stroke(...PINK);
        strokeWeight(1.5);
        arc(bx + 16, by + 11, 7, 9, -HALF_PI + 0.3, HALF_PI - 0.3);
        arc(bx + 16, by + 11, 13, 15, -HALF_PI + 0.3, HALF_PI - 0.3);
    } else {
        stroke(...PINK);
        strokeWeight(1.8);
        line(bx + 18, by + 8, bx + 23, by + 14);
        line(bx + 23, by + 8, bx + 18, by + 14);
    }

    if (trackBannerAlpha > 0) {
        noStroke();
        textFont("Rajdhani");
        textStyle(BOLD);
        textAlign(CENTER, TOP);
        textSize(12);
        if (musicOn) {
            fill(CYAN[0], CYAN[1], CYAN[2], trackBannerAlpha);
            text("♪ Flash FM", W / 2, 36);
        } else {
            fill(PINK[0], PINK[1], PINK[2], trackBannerAlpha);
            text("Flash FM", W / 2, 36);
        }
        trackBannerAlpha = max(0, trackBannerAlpha - 2);
    }
    pop();
}

// a single dust puff
class Dust {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = random(-1.5, 1.5);
        this.vy = random(-2, -0.5);
        this.size = random(6, 12);
        this.life = 255; // acts as alpha, counts down to 0
        this.isPink = random() < 0.5;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.05; // slight drift so it settles instead of flying forever
        this.life -= 14;
    }

    draw() {
        noStroke();
        if (this.isPink) {
            fill(255, 120, 200, this.life);
        } else {
            fill(120, 245, 255, this.life);
        }
        circle(this.x, this.y, this.size);
    }

    isDead() {
        return this.life <= 0;
    }
}

function spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
        dustParticles.push(new Dust(x, y));
    }
}

class ScorePopup {
    constructor(x, y, points, col, prefix = "+") {
        this.x = x;
        this.y = y;
        this.points = points;
        this.col = col;
        this.prefix = prefix;
        this.vy = -0.6;
        this.life = 255;
    }

    update() {
        this.y += this.vy;
        this.life -= 7;
    }

    draw() {
        textFont("Rajdhani");
        textStyle(BOLD);
        textAlign(CENTER, TOP);
        textSize(15);
        fill(15, 5, 30, this.life);
        text(this.prefix + this.points, this.x + 1, this.y + 1);
        fill(this.col[0], this.col[1], this.col[2], this.life);
        text(this.prefix + this.points, this.x, this.y);
    }

    isDead() {
        return this.life <= 0;
    }
}

// collectible Vice City cocktail — grants 2x points for 30 seconds
class Cocktail {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.r = 12;
        this.phase = random(TWO_PI);
        this.collected = false;
    }

    draw() {
        let bobY = this.y + sin(frameCount * 0.1 + this.phase) * 3;
        push();
        translate(this.x, bobY);

        // soft neon aura
        noStroke();
        fill(255, 46, 155, 45 + sin(frameCount * 0.15 + this.phase) * 20);
        circle(0, 0, 28);

        // neon straw
        stroke(...CYAN);
        strokeWeight(1.8);
        line(2, -3, 7, -12);

        // cocktail drink fill (pink & sunset gold)
        noStroke();
        fill(...PINK);
        triangle(-7, -4, 7, -4, 0, 3);
        fill(...GOLD);
        triangle(-5, -4, 5, -4, 0, -1);

        // lime garnish on rim
        fill(80, 245, 160);
        arc(-7, -5, 7, 7, PI * 0.7, PI * 1.9);

        // martini glass outline, stem & base
        stroke(...WHITE);
        strokeWeight(1.5);
        noFill();
        triangle(-8, -5, 8, -5, 0, 3);
        line(0, 3, 0, 10);
        line(-5, 10, 5, 10);

        pop();
    }
}

// a single confetti piece — celebrates beating your previous best
class Confetti {
    constructor() {
        this.x = random(W);
        this.y = -10 - random(40);
        this.vx = random(-2, 2);
        this.vy = random(-1, 1);
        this.size = random(5, 9);
        this.rot = random(TWO_PI);
        this.spin = random(-0.2, 0.2);
        this.life = 255;

        let palette = [CYAN, PINK, GOLD, WHITE];
        this.col = palette[floor(random(palette.length))];
    }

    update() {
        this.vy += 0.15; // gravity, so it flutters down
        this.x += this.vx;
        this.y += this.vy;
        this.rot += this.spin;
        this.life -= 3;
    }

    draw() {
        push();
        translate(this.x, this.y);
        rotate(this.rot);
        rectMode(CENTER);
        noStroke();
        fill(this.col[0], this.col[1], this.col[2], this.life);
        rect(0, 0, this.size, this.size * 0.6, 1);
        pop();
    }

    isDead() {
        return this.life <= 0 || this.y > H + 20;
    }
}

function spawnConfetti(count) {
    for (let i = 0; i < count; i++) {
        confettiParticles.push(new Confetti());
    }
}

// background police helicopter silhouette (visual only)
class PoliceHelicopter {
    constructor(customY = null, customDir = null) {
        this.dir = customDir !== null ? customDir : (random() < 0.5 ? 1 : -1);
        this.x = this.dir === 1 ? -70 : W + 70;
        this.y = customY !== null ? customY : random(65, H * 0.56);
        this.s = random(0.8, 1.05);
        this.speed = random(1.1, 1.75) * this.dir;
        this.phase = random(TWO_PI);
    }

    update() {
        this.x += this.speed;
        this.y += sin(frameCount * 0.05 + this.phase) * 0.22;
    }

    isOffScreen() {
        return (this.dir === 1 && this.x > W + 85) || (this.dir === -1 && this.x < -85);
    }

    draw() {
        push();
        translate(this.x, this.y);
        scale(this.dir * this.s, this.s);

        // subtle searchlight cone
        noStroke();
        fill(210, 245, 255, 22);
        triangle(12, 5, 36, 68, 4, 68);

        // fuselage
        fill(18, 7, 38, 225);
        ellipse(2, 0, 34, 15);

        // cockpit glass reflection
        fill(75, 35, 115, 130);
        arc(8, -1, 18, 10, -HALF_PI, 0.25);

        // tail boom
        fill(18, 7, 38, 225);
        beginShape();
        vertex(-12, -3);
        vertex(-38, -2);
        vertex(-38, 1);
        vertex(-12, 4);
        endShape(CLOSE);

        // tail fin
        triangle(-34, -2, -41, -11, -39, 3);

        // tail rotor
        stroke(18, 7, 38, 200);
        strokeWeight(1.5);
        let tailSpin = sin(frameCount * 0.7) * 5;
        line(-39, -3 - tailSpin, -39, -3 + tailSpin);

        // landing skids
        stroke(18, 7, 38, 225);
        strokeWeight(1.5);
        line(-4, 7, -6, 11);
        line(8, 7, 10, 11);
        line(-11, 11, 15, 11);

        // main rotor mast & blades
        line(2, -7, 2, -12);
        let bladeW = 26 * abs(cos(frameCount * 0.55)) + 4;
        strokeWeight(1.8);
        line(2 - bladeW, -12, 2 + bladeW, -12);

        // police strobe lights
        noStroke();
        let flash = frameCount % 18 < 9;
        fill(flash ? color(255, 45, 85, 230) : color(0, 220, 255, 230));
        circle(-38, -11, 3.2);
        fill(flash ? color(0, 220, 255, 220) : color(255, 45, 85, 220));
        circle(2, 7, 3);

        pop();
    }
}

// player class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.w = 42;
        this.h = 42;
        this.speed = 5;

        this.vx = 0;
        this.vy = 0;
        this.gravity = 0.6;
        this.jumpForce = -13;
        this.prevBottom = y + this.h;

        this.facingDir = 1;   // -1 left, 1 right — used so the eyes "look" where you're going
        this.squashTimer = 0; // counts down after landing, drives the squash animation
    }

    // player jump (auto-triggered on landing, not a manual key)
    jump(force = this.jumpForce) {
        let isBoost = force < this.jumpForce;
        if (!isBoost && level >= 25) {
            force = this.jumpForce * 1.09;
        }
        this.vy = force;
        spawnDust(this.x + this.w / 2, this.y + this.h, isBoost ? 16 : 8); // dust kicks off the ground
        playJumpSound(isBoost);
        jumpCount++;
    }

    update() {
        this.prevBottom = this.y + this.h;
        this.x += this.vx;
        this.vx *= 0.91;
        if (abs(this.vx) < 0.05) this.vx = 0;

        let grav = level >= 25 ? this.gravity * 1.18 : this.gravity;
        this.vy += grav;
        this.y += this.vy;

        // go to the other side
        if (this.x > W) {
            this.x = -this.w;
        }

        if (this.x + this.w < 0) {
            this.x = W;
        }

        if (this.squashTimer > 0) this.squashTimer--;
    }

    // player movement
    move() {
        let moveSpeed = level >= 25 ? this.speed * 1.32 : this.speed;
        if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
            this.x -= moveSpeed;
            this.facingDir = -1;
        }

        if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
            this.x += moveSpeed;
            this.facingDir = 1;
        }
    }

    // draw player — a little robot (Vice City edition)
    draw() {
        push();
        translate(this.x + this.w / 2, this.y + this.h / 2); // origin = robot's center

        // squash & stretch
        let scaleX = 1;
        let scaleY = 1;

        if (this.squashTimer > 0) {
            // just landed squish flat, easing back to normal over a few frames
            let t = this.squashTimer / 8;
            scaleY = 1 - t * 0.35;
            scaleX = 1 + t * 0.35;
        } else if (this.vy < -2) {
            // launching upward: stretch tall and thin
            let t = constrain(map(this.vy, -2, -13, 0, 1), 0, 1);
            scaleY = 1 + t * 0.25;
            scaleX = 1 - t * 0.15;
        }

        scale(scaleX, scaleY);
        rectMode(CENTER);

        const w = this.w;
        const h = this.h;
        const headH = h * 0.42;
        const bodyH = h - headH;
        const headY = -h / 2 + headH / 2;
        const bodyY = h / 2 - bodyH / 2;

        // antenna with a blinking neon light on top
        stroke(20, 8, 40);
        strokeWeight(2);
        line(0, headY - headH / 2, 0, headY - headH / 2 - h * 0.18);
        noStroke();
        fill(frameCount % 40 < 20 ? color(255, 46, 155) : color(0, 245, 255));
        circle(0, headY - headH / 2 - h * 0.18, w * 0.15);

        // head (pastel white)
        stroke(20, 8, 40);
        strokeWeight(2);
        fill(250, 238, 248);
        rect(0, headY, w * 0.8, headH, 6);

        // eyes — blink occasionally, look slightly toward movement direction
        const lookX = this.facingDir * 2;
        const blinking = frameCount % 150 > 144;
        noStroke();
        fill(25, 10, 45);
        if (blinking) {
            rect(-w * 0.16 + lookX, headY, w * 0.16, 2);
            rect(w * 0.16 + lookX, headY, w * 0.16, 2);
        } else {
            circle(-w * 0.16 + lookX, headY, w * 0.14);
            circle(w * 0.16 + lookX, headY, w * 0.14);
        }

        // torso (Vice City pastel cyan suit)
        stroke(20, 8, 40);
        strokeWeight(2);
        fill(65, 210, 235);
        rect(0, bodyY, w * 0.95, bodyH, 6);

        // chest light (hot neon pink)
        noStroke();
        fill(255, 46, 155);
        rect(0, bodyY, w * 0.32, bodyH * 0.32, 3);

        // arms, gentle idle sway
        const armSway = sin(frameCount * 0.15) * 2;
        stroke(20, 8, 40);
        strokeWeight(2);
        fill(255, 110, 185);
        rect(-w * 0.58, bodyY + armSway, w * 0.18, bodyH * 0.55, 4);
        rect(w * 0.58, bodyY - armSway, w * 0.18, bodyH * 0.55, 4);

        // legs
        noStroke();
        fill(40, 145, 185);
        rect(-w * 0.22, h / 2 - h * 0.06, w * 0.24, h * 0.14, 3);
        rect(w * 0.22, h / 2 - h * 0.06, w * 0.24, h * 0.14, 3);

        // thruster flames while launching upward
        if (this.vy < -1) {
            fill(255, 46, 155, 230);
            const flameH = map(-this.vy, 1, 13, 4, 18);
            triangle(-w * 0.22 - 4, h / 2, -w * 0.22 + 4, h / 2, -w * 0.22, h / 2 + flameH);
            triangle(w * 0.22 - 4, h / 2, w * 0.22 + 4, h / 2, w * 0.22, h / 2 + flameH);
        }

        pop();
    }
}

// normal platform
class Platform {
    constructor(x, y, w, isBonus = false) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = 14;
        this.type = isBonus ? "bonus" : "normal";
        this.points = isBonus ? 10 : 100;
        this.scored = false;
    }

    update() {}

    // breaking platforms override this to stop counting as landable once broken
    isLandable() {
        return true;
    }

    draw() {
        noStroke();
        if (this.type === "bonus") {
            fill(...GOLD);
            rect(this.x, this.y, this.w, this.h, 4);
            fill(255, 245, 180, 180);
            rect(this.x + 2, this.y + 1, this.w - 4, 3, 2);
        } else {
            fill(...CYAN);
            rect(this.x, this.y, this.w, this.h, 4);
            fill(210, 252, 255, 190);
            rect(this.x + 2, this.y + 1, this.w - 4, 3, 2);
        }
    }
}

// moving platform — slides left/right, bounces off the screen edges
class MovingPlatform extends Platform {
    constructor(x, y, w) {
        super(x, y, w);
        this.type = "moving";
        this.points = 5;
        this.speed = random(1, 2.5) * (random() < 0.5 ? -1 : 1);
    }

    update() {
        let mult = level >= 25 ? 1.35 : 1;
        this.x += this.speed * mult;

        if (this.x < 0 || this.x + this.w > W) {
            this.speed *= -1;
        }

        this.x = constrain(this.x, 0, W - this.w);
    }

    draw() {
        noStroke();
        fill(...PINK);
        rect(this.x, this.y, this.w, this.h, 4);
        fill(255, 185, 225, 190);
        rect(this.x + 2, this.y + 1, this.w - 4, 3, 2);
    }
}

// breaking platform — crumbles and fades out once you land on it
class BreakingPlatform extends Platform {
    constructor(x, y, w) {
        super(x, y, w);
        this.type = "breaking";
        this.points = 4;
        this.broken = false;
        this.breakTimer = 0;
    }

    update() {
        if (this.broken) {
            this.breakTimer++;
        }
    }

    isLandable() {
        return !this.broken;
    }

    draw() {
        noStroke();

        if (!this.broken) {
            fill(255, 105, 80);
            rect(this.x, this.y, this.w, this.h, 4);

            stroke(120, 20, 55);
            strokeWeight(1.5);
            line(this.x + this.w * 0.3, this.y + 2, this.x + this.w * 0.38, this.y + this.h - 2);
            line(this.x + this.w * 0.65, this.y + 2, this.x + this.w * 0.57, this.y + this.h - 2);
            noStroke();
        } else {
            fill(255, 105, 80, max(0, 255 - this.breakTimer * 15));
            rect(this.x, this.y + this.breakTimer * 2, this.w / 2 - 2, this.h, 3);
            rect(this.x + this.w / 2 + 2, this.y + this.breakTimer * 3, this.w / 2 - 2, this.h, 3);
        }
    }
}

// spike platform — wide platform with deadly spikes covering one half
class SpikePlatform extends Platform {
    constructor(x, y, w) {
        super(x, y, w);
        this.type = "spike";
        this.points = 10;
        this.spikesOnLeft = random() < 0.5;
    }

    hitsSpikes(player) {
        let spikeX1 = this.spikesOnLeft ? this.x : this.x + this.w * 0.5;
        let spikeX2 = this.spikesOnLeft ? this.x + this.w * 0.5 : this.x + this.w;
        let footLeft = player.x + 10;
        let footRight = player.x + player.w - 10;
        return footRight > spikeX1 + 2 && footLeft < spikeX2 - 2;
    }

    draw() {
        let halfW = this.w * 0.5;
        let spikeX = this.spikesOnLeft ? this.x : this.x + halfW;
        let safeX = this.spikesOnLeft ? this.x + halfW : this.x;

        noStroke();
        fill(75, 25, 65);
        rect(this.x, this.y, this.w, this.h, 4);

        fill(...CYAN);
        rect(safeX, this.y, halfW, this.h, 4);
        fill(210, 252, 255, 190);
        rect(safeX + 2, this.y + 1, halfW - 4, 3, 2);

        fill(255, 45, 75);
        rect(spikeX, this.y, halfW, 4, 2);

        let spikeCount = floor(halfW / 10);
        let stepW = halfW / spikeCount;
        for (let i = 0; i < spikeCount; i++) {
            let sx = spikeX + i * stepW;
            fill(255, 45, 75);
            triangle(sx + 1, this.y, sx + stepW * 0.5, this.y - 8, sx + stepW - 1, this.y);
            fill(255, 220, 230);
            triangle(sx + stepW * 0.35, this.y - 3, sx + stepW * 0.5, this.y - 8, sx + stepW * 0.65, this.y - 3);
        }
    }
}

// boost platform — blue spring pad with light-blue upward arrows that launches ~5 platforms up
class BoostPlatform extends Platform {
    constructor(x, y, w) {
        super(x, y, w);
        this.type = "boost";
        this.points = 10;
        this.boostForce = -25;
    }

    draw() {
        stroke(140, 220, 255);
        strokeWeight(1.2);
        fill(24, 110, 255);
        rect(this.x, this.y, this.w, this.h, 4);

        noStroke();
        fill(165, 235, 255);
        let bob = sin(frameCount * 0.18) * 1;
        let positions = [0.25, 0.5, 0.75];
        for (let pos of positions) {
            let ax = this.x + this.w * pos;
            triangle(ax, this.y + 2 + bob, ax - 4, this.y + 7 + bob, ax + 4, this.y + 7 + bob);
            rect(ax - 1.5, this.y + 7 + bob, 3, 4, 1);
        }
    }
}

// drift platform — neon purple pad that flings the player sideways on landing
class DriftPlatform extends Platform {
    constructor(x, y, w) {
        super(x, y, w);
        this.type = "drift";
        this.points = 10;
        this.dir = random() < 0.5 ? -1 : 1;
        this.driftForce = 12.5;
    }

    draw() {
        stroke(225, 155, 255);
        strokeWeight(1.2);
        fill(150, 42, 255);
        rect(this.x, this.y, this.w, this.h, 4);

        noStroke();
        let shift = ((frameCount * 0.45) % 12) * this.dir;
        let cy = this.y + this.h * 0.5;
        let positions = [0.25, 0.5, 0.75];
        for (let i = 0; i < positions.length; i++) {
            let ax = this.x + this.w * positions[i] + shift * 0.35;
            fill(245, 210, 255, 220);
            triangle(
                ax + 4 * this.dir, cy,
                ax - 3 * this.dir, cy - 3.5,
                ax - 3 * this.dir, cy + 3.5
            );
        }
    }
}

// check for cocktail pickups
function checkCocktails() {
    let px = player.x + player.w / 2;
    let py = player.y + player.h / 2;

    for (let c of cocktails) {
        if (c.collected) continue;
        if (dist(px, py, c.x, c.y) < player.w * 0.5 + c.r) {
            c.collected = true;
            doubleScoreEnd = millis() + 30000;
            spawnDust(c.x, c.y, 14);
            playCocktailSound();
            scorePopups.push(new ScorePopup(c.x, c.y - 12, "2X!", GOLD, ""));
        }
    }
}

// check for a landing and auto-bounce the player
function checkPlatforms() {
    if (player.vy < 0) return; // only check while falling

    let bottom = player.y + player.h;

    for (let p of platforms) {
        if (!p.isLandable()) continue;

        if (p instanceof SpikePlatform) {
            let spikeHitY = player.prevBottom <= p.y + 4 && bottom >= p.y - 5;
            if (spikeHitY && p.hitsSpikes(player)) {
                spawnDust(player.x + player.w / 2, player.y + player.h / 2, 16);
                gameState = "gameover";
                finalTime = floor((millis() - startTime) / 1000);
                return;
            }
        }

        let landing = player.prevBottom <= p.y + 2 && bottom >= p.y;
        let overlapX = player.x + player.w > p.x + 6 && player.x < p.x + p.w - 6;

        if (landing && overlapX) {
            player.y = p.y - player.h;
            player.jump(p instanceof BoostPlatform ? p.boostForce : player.jumpForce);
            player.squashTimer = 8;

            if (p instanceof DriftPlatform) {
                player.vx = p.dir * p.driftForce;
                player.facingDir = p.dir;
                spawnDust(player.x + player.w / 2, p.y, 10);
                playDriftSound();
            }

            if (!p.scored) {
                let pts = p.points;
                if (level >= 5 && p.type !== "breaking") {
                    pts *= 2;
                }
                if (millis() < doubleScoreEnd) {
                    pts *= 2;
                }
                score += pts;
                p.scored = true;
                let col = [random(80, 255), random(80, 255), random(80, 255)];
                col[floor(random(3))] = 255;
                scorePopups.push(new ScorePopup(player.x + player.w / 2, p.y - 2, pts, col));
            }

            if (p instanceof BreakingPlatform) {
                p.broken = true;
                spawnDust(p.x + p.w / 2, p.y + p.h / 2, 10);
            }

            break; // only one landing per frame
        }
    }
}

// camera follows the player upwards only
function updateCam() {
    let limit = camY + H * 0.4;

    if (player.y < limit) {
        camY = player.y - H * 0.4;
    }
}

// keep generating platforms above the camera
function platformGenerator() {
    let v0 = abs(level >= 25 ? player.jumpForce * 1.09 : player.jumpForce);
    let g = level >= 25 ? player.gravity * 1.18 : player.gravity;
    let moveSpeed = level >= 25 ? player.speed * 1.32 : player.speed;
    let upFrames = floor((v0 - 1e-6) / g);
    let maxJumpH = upFrames * (v0 - g * (upFrames + 1) / 2);

    let step = min(floor(score / 50), 4);
    let hard = level >= 25;
    let minGap = min(75 + step * 7 + (hard ? 6 : 0), floor(maxJumpH * 0.72));
    let maxGap = min(112 + step * 5 + (hard ? 8 : 0), floor(maxJumpH * 0.85));
    let minW = 85 - step * 5 - (hard ? 8 : 0);
    let maxW = 115 - step * 5 - (hard ? 8 : 0);

    while (maxY > camY - 100) {
        let gap = random(minGap, maxGap);
        maxY -= gap;
        let w = random(minW, maxW);
        let prev = platforms[platforms.length - 1];
        let prevCenter = prev.x + prev.w / 2;
        if (prev instanceof SpikePlatform) {
            prevCenter = prev.spikesOnLeft ? prev.x + prev.w * 0.75 : prev.x + prev.w * 0.25;
        }

        let airFrames = (v0 / g) + sqrt(2 * max(0, maxJumpH - gap) / g);
        let maxOffset = min(100 + score, floor(airFrames * moveSpeed * 0.85 + 25), W * 0.5);

        let x = random(max(0, prevCenter - maxOffset - w / 2), min(W - w, prevCenter + maxOffset - w / 2));
        let r = random();
        if (r < 0.05) {
            platforms.push(new Platform(x, maxY, w, true));
        } else if (level >= 20 && r < 0.12) {
            platforms.push(new BoostPlatform(x, maxY, w));
        } else if (level >= 25 && r < 0.24) {
            platforms.push(new DriftPlatform(x, maxY, w));
        } else if (level >= 15 && r < (hard ? 0.40 : 0.34)) {
            let spikeW = random(120, 145);
            let spikeX = random(max(0, prevCenter - maxOffset - spikeW / 2), min(W - spikeW, prevCenter + maxOffset - spikeW / 2));
            let sp = new SpikePlatform(spikeX, maxY, spikeW);
            let safeCenter = sp.spikesOnLeft ? sp.x + sp.w * 0.75 : sp.x + sp.w * 0.25;
            if (abs(safeCenter - prevCenter) > maxOffset) {
                sp.spikesOnLeft = !sp.spikesOnLeft;
            }
            platforms.push(sp);
        } else if (level >= 5 && r < (hard ? 0.58 : 0.52)) {
            platforms.push(new BreakingPlatform(x, maxY, w));
        } else if (level >= 10 && r < (hard ? 0.74 : 0.66) && prev.type !== "breaking") {
            platforms.push(new MovingPlatform(x, maxY, w));
        } else {
            platforms.push(new Platform(x, maxY, w, false));
        }

        if (random() < 0.01) {
            let spawned = platforms[platforms.length - 1];
            let cx = spawned.x + spawned.w / 2;
            if (spawned instanceof SpikePlatform) {
                cx = spawned.spikesOnLeft ? spawned.x + spawned.w * 0.75 : spawned.x + spawned.w * 0.25;
            }
            cocktails.push(new Cocktail(cx, spawned.y - 24));
        }
    }
}

// remove platforms that are below the screen, or fully faded breaking ones
function removePlatforms() {
    platforms = platforms.filter(p => p.y < camY + H + 50 && !(p.broken && p.breakTimer > 18));
    cocktails = cocktails.filter(c => !c.collected && c.y < camY + H + 50);
}

// start or restart game
function resetGame() {
    player = new Player(W / 2, H - 100);
    platforms = [];
    dustParticles = [];
    scorePopups = [];
    confettiParticles = [];
    celebratedThisRun = false;
    newBestAlpha = 0;
    helicopters = [];
    nextHeliTime = 0;
    cocktails = [];
    doubleScoreEnd = 0;
    camY = 0;
    score = 0;
    level = 1;
    levelAlpha = 255;
    jumpCount = 0;
    startTime = millis();

    // ground, full width
    platforms.push(new Platform(0, H - 40, W));
    platforms[0].scored = true;
    maxY = H - 40;

    platformGenerator();
}

function startGame() {
    resetGame();
    gameState = "playing";
    startMusic();
}

// Vice City sunset & palm skyline background
function drawViceCityBackground() {
    noFill();
    let horizonY = H * 0.78;

    // twilight violet to tropical sunset gradient
    for (let y = 0; y < horizonY; y += 2) {
        let t = y / horizonY;
        let c;
        if (t < 0.45) {
            c = lerpColor(color(15, 6, 36), color(68, 16, 102), t / 0.45);
        } else if (t < 0.8) {
            c = lerpColor(color(68, 16, 102), color(190, 42, 114), (t - 0.45) / 0.35);
        } else {
            c = lerpColor(color(190, 42, 114), color(255, 132, 74), (t - 0.8) / 0.2);
        }
        stroke(c);
        strokeWeight(2);
        line(0, y, W, y);
    }

    // upper sky stars
    noStroke();
    fill(255, 235, 250, 160);
    circle(45, 55, 2);
    circle(115, 92, 1.5);
    circle(195, 42, 2);
    circle(285, 78, 1.5);
    circle(345, 48, 2);
    circle(78, 145, 1.5);
    circle(318, 132, 1.5);

    // retro striped Vice City sun
    let sunX = W / 2;
    let sunY = horizonY - 22;
    let sunR = 78;
    for (let dy = -sunR; dy <= sunR; dy += 2) {
        if (sunY + dy > horizonY) break;
        // horizontal synthwave cutouts on lower half of sun
        if (dy > 8 && floor(dy / 7) % 2 === 0) continue;
        let halfW = sqrt(sunR * sunR - dy * dy);
        let st = map(dy, -sunR, sunR, 0, 1);
        stroke(lerpColor(color(255, 224, 90, 230), color(255, 52, 145, 230), st));
        strokeWeight(2);
        line(sunX - halfW, sunY + dy, sunX + halfW, sunY + dy);
    }

    // distant downtown Miami / Vice City skyline silhouettes
    noStroke();
    fill(22, 8, 44);
    rect(18, horizonY - 46, 26, 46);
    rect(48, horizonY - 68, 22, 68);
    rect(74, horizonY - 36, 28, 36);
    rect(112, horizonY - 54, 18, 54);
    rect(268, horizonY - 48, 24, 48);
    rect(296, horizonY - 74, 26, 74);
    rect(326, horizonY - 40, 22, 40);
    rect(354, horizonY - 58, 28, 58);

    // palm tree silhouettes (left & right)
    drawPalmSilhouette(26, horizonY, 0.95, 1);
    drawPalmSilhouette(W - 28, horizonY, 1.05, -1);

    // ocean / neon boulevard below horizon
    fill(14, 5, 30);
    rect(0, horizonY, W, H - horizonY);

    // subtle neon water/grid reflections
    stroke(255, 46, 155, 70);
    strokeWeight(1.5);
    line(0, horizonY, W, horizonY);
    for (let i = 1; i <= 6; i++) {
        let gy = horizonY + i * i * 3.5;
        if (gy < H) {
            stroke(0, 245, 255, 45 - i * 5);
            line(0, gy, W, gy);
        }
    }
}

function drawPalmSilhouette(baseX, baseY, s, dir) {
    push();
    translate(baseX, baseY);
    scale(dir * s, s);
    fill(16, 6, 34);
    noStroke();

    // curved trunk
    beginShape();
    vertex(-4, 0);
    vertex(4, 0);
    vertex(14, -55);
    vertex(24, -105);
    vertex(19, -106);
    vertex(8, -55);
    endShape(CLOSE);

    // palm fronds
    let topX = 21;
    let topY = -105;
    stroke(16, 6, 34);
    strokeWeight(3);
    noFill();
    arc(topX - 18, topY + 6, 38, 22, PI, TWO_PI - 0.3);
    arc(topX + 18, topY + 8, 40, 24, PI + 0.2, TWO_PI);
    arc(topX - 14, topY + 14, 34, 24, PI + 0.1, TWO_PI - 0.4);
    arc(topX + 15, topY + 16, 34, 24, PI + 0.3, TWO_PI - 0.1);
    pop();
}

function drawWantedStar(cx, cy, r1, r2) {
    beginShape();
    for (let i = 0; i < 10; i++) {
        let angle = -HALF_PI + (i * PI) / 5;
        let r = i % 2 === 0 ? r1 : r2;
        vertex(cx + cos(angle) * r, cy + sin(angle) * r);
    }
    endShape(CLOSE);
}

function getPerimeterPoint(d) {
    const perim = 2 * (W + H);
    d = ((d % perim) + perim) % perim;
    if (d < W) {
        return { x: d, y: 0 };
    } else if (d < W + H) {
        return { x: W, y: d - W };
    } else if (d < 2 * W + H) {
        return { x: W - (d - W - H), y: H };
    } else {
        return { x: 0, y: H - (d - 2 * W - H) };
    }
}

// roaming red & blue police lights around the screen frame at 6 stars (level 25+)
function drawPoliceBorderLights() {
    push();
    const perim = 2 * (W + H);
    const headRed = (frameCount * 10) % perim;
    const headBlue = (headRed + perim * 0.5) % perim;
    const beacons = [
        { head: headRed, col: [255, 35, 75] },
        { head: headBlue, col: [0, 195, 255] }
    ];

    const trailSteps = 26;
    const stepLen = 14;
    noFill();

    for (let b of beacons) {
        for (let i = trailSteps; i >= 0; i--) {
            let t = 1 - i / trailSteps;
            let p1 = getPerimeterPoint(b.head - i * stepLen);
            let p2 = getPerimeterPoint(b.head - (i + 1) * stepLen);
            let bend = p1.x !== p2.x && p1.y !== p2.y;
            let cx = (p1.x === 0 || p1.x === W) ? p1.x : p2.x;
            let cy = (p1.y === 0 || p1.y === H) ? p1.y : p2.y;

            stroke(b.col[0], b.col[1], b.col[2], t * t * 55);
            strokeWeight(14);
            if (bend) {
                line(p1.x, p1.y, cx, cy);
                line(cx, cy, p2.x, p2.y);
            } else {
                line(p1.x, p1.y, p2.x, p2.y);
            }

            stroke(b.col[0], b.col[1], b.col[2], t * t * 210);
            strokeWeight(4);
            if (bend) {
                line(p1.x, p1.y, cx, cy);
                line(cx, cy, p2.x, p2.y);
            } else {
                line(p1.x, p1.y, p2.x, p2.y);
            }
        }

        let tip = getPerimeterPoint(b.head);
        noStroke();
        fill(b.col[0], b.col[1], b.col[2], 90);
        circle(tip.x, tip.y, 26);
        fill(255, 245, 255, 220);
        circle(tip.x, tip.y, 7);
        noFill();
    }
    pop();
}

// draw score
function drawScore() {
    textFont("Rajdhani");
    textStyle(BOLD);
    textSize(19);

    let scoreText = "SCORE " + score;
    let levelText = "LEVEL " + level;
    let levelX = 12 + textWidth(scoreText) + 12;

    textAlign(LEFT, TOP);
    fill(15, 5, 30, 180);
    text(scoreText, 13, 13);
    text(levelText, levelX + 1, 13);

    fill(...WHITE);
    text(scoreText, 12, 12);
    fill(...PINK);
    text(levelText, levelX, 12);

    let stars = min(1 + floor(level / 5), 6);
    let starX = levelX + textWidth(levelText) + 8;
    let starY = 20;
    noStroke();
    for (let i = 0; i < stars; i++) {
        let cx = starX + i * 12;
        fill(15, 5, 30, 160);
        drawWantedStar(cx + 1, starY + 1, 5.2, 2.2);
        fill(255);
        drawWantedStar(cx, starY, 5.2, 2.2);
    }

    if (gameState === "playing" && millis() < doubleScoreEnd) {
        let rem = ceil((doubleScoreEnd - millis()) / 1000);
        textAlign(LEFT, TOP);
        textSize(14);
        fill(15, 5, 30, 180);
        text("2X  " + rem + "s", 13, 35);
        fill(...GOLD);
        text("2X  " + rem + "s", 12, 34);
    }

    drawMusicButton();

    textAlign(RIGHT, TOP);
    fill(15, 5, 30, 180);
    text("BEST " + highScore, W - 11, 13);
    fill(...GOLD);
    text("BEST " + highScore, W - 12, 12);
}

// start screen
function drawStartScreen() {
    drawMusicButton();

    textFont("Pacifico");
    textStyle(NORMAL);
    textAlign(CENTER, CENTER);
    textSize(38);

    // neon cyan & hot pink Vice City title
    fill(...CYAN);
    text("Doodle Jump", W / 2 + 2, H / 2 - 118);
    fill(...PINK);
    text("Doodle Jump", W / 2, H / 2 - 120);

    textFont("Rajdhani");
    textStyle(BOLD);
    fill(...WHITE);
    textSize(15);
    text("ARROW KEYS or A / D to move", W / 2, H / 2 - 42);
    text("Land on platforms. Don't fall!", W / 2, H / 2 - 18);

    fill(18, 6, 40, 190);
    stroke(...CYAN);
    strokeWeight(2);
    rect(W / 2 - 84, H / 2 + 20, 168, 44, 6);

    noStroke();
    fill(...CYAN);
    textSize(17);
    text("[ SPACE ] RUN", W / 2, H / 2 + 42);

    if (highScore > 0) {
        fill(...GOLD);
        textSize(15);
        text("BEST: " + highScore, W / 2, H / 2 + 95);
    }
}

// game over screen
function drawGameOver() {
    noStroke();
    fill(14, 5, 30, 165);
    rect(36, H / 2 - 125, W - 72, 235, 10);
    stroke(...PINK);
    strokeWeight(1.5);
    noFill();
    rect(36, H / 2 - 125, W - 72, 235, 10);

    noStroke();
    textFont("Pacifico");
    textStyle(NORMAL);
    textAlign(CENTER, CENTER);
    textSize(34);
    fill(...CYAN);
    text("Game Over", W / 2 + 2, H / 2 - 83);
    fill(...PINK);
    text("Game Over", W / 2, H / 2 - 85);

    textFont("Rajdhani");
    textStyle(BOLD);
    fill(...WHITE);
    textSize(20);
    text("SCORE: " + score, W / 2, H / 2 - 28);

    fill(...GOLD);
    textSize(17);
    text("BEST: " + highScore, W / 2, H / 2 + 4);

    fill(...WHITE);
    textSize(14);
    text("Jumps: " + jumpCount + "   Time: " + finalTime + "s", W / 2, H / 2 + 34);

    fill(...CYAN);
    textSize(17);
    text("[ R ] RESTART", W / 2, H / 2 + 72);
}

// paused overlay
function drawPausedOverlay() {
    noStroke();
    fill(14, 5, 30, 200);
    rect(0, 0, W, H);

    textFont("Pacifico");
    textStyle(NORMAL);
    textAlign(CENTER, CENTER);
    textSize(32);
    fill(...CYAN);
    text("Paused", W / 2 + 2, H / 2 - 16);
    fill(...PINK);
    text("Paused", W / 2, H / 2 - 18);

    textFont("Rajdhani");
    textStyle(BOLD);
    fill(...WHITE);
    textSize(16);
    text("[ P ] RESUME", W / 2, H / 2 + 28);
    text("[ Q ] QUIT TO MENU", W / 2, H / 2 + 54);
}

// debug overlay
function drawDebugOverlay() {
    textFont("Rajdhani");
    textStyle(BOLD);
    textAlign(LEFT, TOP);
    textSize(12);
    fill(...CYAN);

    text("fps: " + Math.round(frameRate()), 12, H - 72);
    text("platforms: " + platforms.length, 12, H - 58);
    text("camY: " + Math.round(camY), 12, H - 44);
    text("vy: " + player.vy.toFixed(2), 12, H - 30);
}

// initialize the game
function setup() {
    createCanvas(W, H);
    highScore = Number(localStorage.getItem("doodleHighScore")) || 0;
    resetGame();
}

// main loop
function draw() {
    drawViceCityBackground();

    if (gameState === "start") {
        drawStartScreen();
        return;
    }

    for (let h of helicopters) {
        h.draw();
    }

    if (gameState === "gameover") {
        drawScore();
        drawGameOver();
        return;
    }

    // gameState === "playing" from here on
    if (paused && millis() < doubleScoreEnd) {
        doubleScoreEnd += deltaTime;
    }

    if (!paused) {
        if (level >= 25) {
            while (helicopters.length < 2) {
                let other = helicopters[0];
                let hy = other
                    ? (other.y < H * 0.32 ? random(H * 0.36, H * 0.56) : random(65, H * 0.28))
                    : random(65, H * 0.56);
                let hdir = other ? -other.dir : null;
                helicopters.push(new PoliceHelicopter(hy, hdir));
            }
        } else if (level >= 15) {
            if (nextHeliTime === 0) {
                nextHeliTime = millis() + random(2000, 5000);
            } else if (millis() >= nextHeliTime) {
                helicopters.push(new PoliceHelicopter());
                nextHeliTime = millis() + random(15000, 20000);
            }
        }

        for (let h of helicopters) {
            h.update();
        }
        helicopters = helicopters.filter(h => !h.isOffScreen());

        player.move();
        player.update();
        checkCocktails();
        checkPlatforms();
        updateCam();

        for (let p of platforms) {
            p.update();
        }

        platformGenerator();
        removePlatforms();

        for (let d of dustParticles) {
            d.update();
        }
        dustParticles = dustParticles.filter(d => !d.isDead());

        for (let s of scorePopups) {
            s.update();
        }
        scorePopups = scorePopups.filter(s => !s.isDead());

        let newLevel = floor(score / 50) + 1;
        if (newLevel > level) {
            level = newLevel;
            levelAlpha = 255;
        }

        if (levelAlpha > 0) {
            levelAlpha = max(0, levelAlpha - 3);
        }

        if (score > highScore) {
            highScore = score;
            localStorage.setItem("doodleHighScore", highScore);

            if (!celebratedThisRun) {
                celebratedThisRun = true;
                spawnConfetti(40);
                newBestAlpha = 255;
            }
        }

        for (let c of confettiParticles) {
            c.update();
        }
        confettiParticles = confettiParticles.filter(c => !c.isDead());

        if (newBestAlpha > 0) {
            newBestAlpha = max(0, newBestAlpha - 3);
        }

        if (player.y > camY + H) {
            gameState = "gameover";
            finalTime = floor((millis() - startTime) / 1000); // freeze it here, not every frame on the game-over screen
        }
    }

    // everything inside push/pop is drawn relative to the camera
    push();
    translate(0, -camY);

    for (let p of platforms) {
        p.draw();
    }

    for (let c of cocktails) {
        c.draw();
    }

    for (let d of dustParticles) {
        d.draw();
    }

    for (let s of scorePopups) {
        s.draw();
    }

    player.draw();

    pop();

    for (let c of confettiParticles) {
        c.draw();
    }

    drawScore();
    if (level >= 25) drawPoliceBorderLights();

    if (newBestAlpha > 0) {
        textFont("Pacifico");
        textStyle(NORMAL);
        textAlign(CENTER, CENTER);
        textSize(26);
        fill(GOLD[0], GOLD[1], GOLD[2], newBestAlpha);
        text("New Best!", W / 2 + 2, H * 0.42 + 2);
        fill(WHITE[0], WHITE[1], WHITE[2], newBestAlpha);
        text("New Best!", W / 2, H * 0.42);
    }

    if (levelAlpha > 0) {
        textFont("Pacifico");
        textStyle(NORMAL);
        textAlign(CENTER, CENTER);
        textSize(30);
        fill(CYAN[0], CYAN[1], CYAN[2], levelAlpha);
        text("Level " + level, W / 2 + 2, H * 0.28 + 2);
        fill(PINK[0], PINK[1], PINK[2], levelAlpha);
        text("Level " + level, W / 2, H * 0.28);
    }
    if (debugOn) drawDebugOverlay();
    if (paused) drawPausedOverlay();
}

// keyboard controls
function keyPressed() {
    if (key === "`") {
        debugOn = !debugOn;
    }

    if (gameState === "playing" && (key === "p" || key === "P")) {
        paused = !paused;
    }

    if (paused && (key === "q" || key === "Q")) {
        paused = false;
        gameState = "start";
    }

    if (gameState === "start" && key === " ") {
        startGame();
    }

    else if (gameState === "gameover" && (key === "r" || key === "R")) {
        startGame();
    }
}

// click to start
function mousePressed() {
    if (isMusicButtonClicked(mouseX, mouseY)) {
        toggleMusic();
        return;
    }

    if (gameState === "start" || gameState === "gameover") {
        startGame();
    }
}
