// Doodle Jump
// main game file

// canvas stuff
const W = 400;
const H = 600;

// colors
const GREEN = [90, 240, 160];
const WHITE = [210, 240, 220];

// game variables
let player;
let platforms = [];
let dustParticles = []; // little puffs that appear when the robot jumps/lands
let camY = 0;
let maxY;

let score = 0;
let highScore = 0;
let gameState = "start"; // "start" | "playing" | "gameover"
let debugOn = false;
let paused = false;
let jumpCount = 0; // how many times we've bounced this run
let startTime = 0; // millis() when the run started, used to show survival time
let finalTime = 0; // survival time, frozen the moment the run ends

// a single dust puff
class Dust {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = random(-1.5, 1.5);
        this.vy = random(-2, -0.5);
        this.size = random(6, 12);
        this.life = 255; // acts as alpha, counts down to 0
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.05; // slight drift so it settles instead of flying forever
        this.life -= 14;
    }

    draw() {
        noStroke();
        fill(210, 210, 210, this.life);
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

// player class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.w = 42;
        this.h = 42;
        this.speed = 5;

        this.vy = 0;
        this.gravity = 0.6;
        this.jumpForce = -13;
        this.prevBottom = y + this.h;

        this.facingDir = 1;   // -1 left, 1 right — used so the eyes "look" where you're going
        this.squashTimer = 0; // counts down after landing, drives the squash animation
    }

    // player jump (auto-triggered on landing, not a manual key)
    jump() {
        this.vy = this.jumpForce;
        spawnDust(this.x
