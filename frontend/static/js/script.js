// Moved JavaScript file
const stream = document.getElementById("stream");
const taskInput = document.getElementById("taskInput");
const startBtn = document.getElementById("startBtn");
const micBtn = document.getElementById("micBtn");
const orb = document.getElementById("orbCore");
const statusTxt = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const miniLog = document.getElementById("mini-log");
const systemClock = document.getElementById("systemClock");
const footerTime = document.getElementById("footerTime");

setInterval(updateTime, 1000);
setInterval(simulateMetrics, 2500);

function updateTime() {
    const now = new Date();
    if (systemClock) systemClock.innerText = now.toLocaleTimeString();
    if (footerTime) footerTime.innerText = now.toLocaleDateString() + " | " + now.toLocaleTimeString();
}

function simulateMetrics() {
    const cpu = Math.floor(Math.random() * 25) + 8;
    const lat = Math.floor(Math.random() * 25) + 15;
    const temp = Math.floor(Math.random() * 8) + 62;
}