async function getDeviceDetails() {
    try {
        // Fetching your public IP from a free service
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        
        document.getElementById('device-ip').textContent = `IP: ${data.ip}`;
        
        document.getElementById('device-mac').textContent = "MAC: Restricted by Browser";
        
    } catch (error) {
        console.error("Error fetching IP:", error);
        document.getElementById('device-ip').textContent = "IP: Unable to load";
    }
}

window.onload = getDeviceDetails;

// 1min cd
let bottleInterval;
let wifiInterval;
let remainingWifiTime = 0;
let isPaused = false;

const statusDiv = document.getElementById('status');
const wifiTimerDisplay = document.getElementById('wifi-timer');
const btnDone = document.getElementById('btn-done-inserting');
const btnPause = document.getElementById('btn-pause');

// Beep Sound
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// --- 1. Bottle Insertion Logic ---
const insertBottleModal = document.getElementById('insert_bottle');

// Beep Function
function playBeep(frequency = 400, duration = 0.1) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    //Change mo anong type gusto mo here or do some research if needed 'sine', 'square', 'sawtooth', 'triangle'
    oscillator.type = 'square'; 
    oscillator.frequency.value = frequency; // Frequency in Hz (440 is middle A)
    
    // Smooth volume ramp to avoid "clicking" sounds
    gainNode.gain.setValueAtTime(50, audioCtx.currentTime); 
    gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime + duration - 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + duration);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}

insertBottleModal.addEventListener('shown.bs.modal', function () {
    let timeLeft = 60;
    const progress = document.getElementById('timer-progress');
    const counter = document.getElementById('insert-bottle-counter');
    
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    clearInterval(bottleInterval);
    
    bottleInterval = setInterval(() => {
        timeLeft--;
        
        // Play the beep every second
        playBeep(600, 0.1); 
        
        counter.innerHTML = `${timeLeft}<span class="fs-6 text-muted ms-1">sec left</span>`;
        progress.style.width = `${(timeLeft / 60) * 100}%`;
        
        // Make the beep higher pitched for the last 5 seconds to add urgency
        if (timeLeft <= 5 && timeLeft > 0) {
            playBeep(880, 0.15); 
        }
        
        if (timeLeft <= 0) {
            clearInterval(bottleInterval);
            playBeep(300, 0.5); 
            bootstrap.Modal.getInstance(insertBottleModal).hide();
        }
    }, 1000);
});

// --- 2. Switch to WiFi Timer when "Done" is clicked ---
btnDone.addEventListener('click', function() {
    clearInterval(bottleInterval); // Stop bottle timer
    bootstrap.Modal.getInstance(insertBottleModal).hide(); // Close modal
    
    startWifiTimer(300); // Start 5 minutes (300 seconds)
});


// --- 3. WiFi Timer and Status Function ---
function startWifiTimer(durationSeconds) {
    let timer = durationSeconds;
    
    // Update Status to Connected
    statusDiv.classList.remove('text-danger');
    statusDiv.classList.add('text-success');
    statusDiv.innerHTML = '<i class="bi bi-wifi"></i> CONNECTED';
    
    clearInterval(wifiInterval); // Reset if already running
    
    wifiInterval = setInterval(() => {
        let hrs = Math.floor(timer / 3600);
        let mins = Math.floor((timer % 3600) / 60);
        let secs = timer % 60;
        
        // Format with leading zeros
        const hDisplay = String(hrs).padStart(2, '0');
        const mDisplay = String(mins).padStart(2, '0');
        const sDisplay = String(secs).padStart(2, '0');
        
        wifiTimerDisplay.innerHTML = `${hDisplay}<span class="fs-6">HR</span>:${mDisplay}<span class="fs-6">M</span>:${sDisplay}<span class="fs-6">S</span>`;
        
        if (--timer < 0) {
            clearInterval(wifiInterval);
            // Revert status when time is up
            statusDiv.classList.replace('text-success', 'text-danger');
            statusDiv.innerHTML = '<i class="bi bi-wifi-off"></i> DISCONNECTED';
        }
    }, 1000);
}

// Resume and Pause
function startWifiTimer(durationSeconds) {
    remainingWifiTime = durationSeconds;
    isPaused = false;
    btnPause.disabled = false; // Enable pause button now that timer started
    btnPause.textContent = "Pause Session";
    btnPause.classList.replace('btn-success', 'btn-warning');
    
    runTicker();
}

function runTicker() {
    // UI Update: Connected
    statusDiv.classList.remove('text-danger', 'text-warning');
    statusDiv.classList.add('text-success');
    statusDiv.innerHTML = '<i class="bi bi-wifi"></i> CONNECTED';
    
    clearInterval(wifiInterval);
    
    wifiInterval = setInterval(() => {
        if (!isPaused) {
            let hrs = Math.floor(remainingWifiTime / 3600);
            let mins = Math.floor((remainingWifiTime % 3600) / 60);
            let secs = remainingWifiTime % 60;
            
            wifiTimerDisplay.innerHTML = 
            `${String(hrs).padStart(2,'0')}<span class="fs-6">HR</span>:` +
            `${String(mins).padStart(2,'0')}<span class="fs-6">M</span>:` +
            `${String(secs).padStart(2,'0')}<span class="fs-6">S</span>`;
            
            if (--remainingWifiTime < 0) {
                clearInterval(wifiInterval);
                btnPause.disabled = true;
                statusDiv.classList.replace('text-success', 'text-danger');
                statusDiv.innerHTML = '<i class="bi bi-wifi-off"></i> DISCONNECTED';
            }
        }
    }, 1000);
}

btnPause.addEventListener('click', function() {
    if (!isPaused) {
        // PAUSE ACTION
        isPaused = true;
        btnPause.textContent = "Resume Session";
        btnPause.classList.replace('btn-warning', 'btn-success'); // Turn green for resume
        
        // Update Status to show it is paused
        statusDiv.classList.replace('text-success', 'text-warning');
        statusDiv.innerHTML = '<i class="bi bi-pause-circle"></i> SESSION PAUSED';
    } else {
        // RESUME ACTION
        isPaused = false;
        btnPause.textContent = "Pause Session";
        btnPause.classList.replace('btn-success', 'btn-warning'); // Turn yellow for pause
        
        // Update Status back to connected
        statusDiv.classList.replace('text-warning', 'text-success');
        statusDiv.innerHTML = '<i class="bi bi-wifi"></i> CONNECTED';
    }
});