const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// UI Elements
const toolBtns = document.querySelectorAll('.tool-btn[data-tool]');
const colorPicker = document.getElementById('colorPicker');
const sizePicker = document.getElementById('sizePicker');
const clearBtn = document.getElementById('clearBtn');
const toggleBoardBtn = document.getElementById('toggleBoard');
const saveBtn = document.getElementById('saveBtn');
const importFile = document.getElementById('importFile');
const cursorIndicator = document.getElementById('cursorIndicator');

// State
let isDrawing = false;
let currentTool = 'marker'; // marker, chalk, eraser
let currentColor = '#000000';
let currentSize = 5;
let isBlackboard = false;
let lastX = 0;
let lastY = 0;

// Text tool state
let currentTextInput = null;

// Resize canvas to fill window
function resizeCanvas() {
    // Save current drawing
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Restore drawing
    if (imageData && canvas.width > 0 && canvas.height > 0) {
        ctx.putImageData(imageData, 0, 0);
    }
}
window.addEventListener('resize', resizeCanvas);
// Initialize canvas size
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Update cursor indicator
function updateCursorIndicator(e) {
    if (currentTool === 'text') {
        cursorIndicator.style.display = 'none';
        return;
    }
    
    // Show cursor on canvas
    if (e.target !== canvas) {
        cursorIndicator.style.display = 'none';
        return;
    }
    
    cursorIndicator.style.display = 'block';
    const { clientX, clientY } = e.touches ? e.touches[0] : e;
    cursorIndicator.style.left = clientX + 'px';
    cursorIndicator.style.top = clientY + 'px';
    
    // Size cursor
    cursorIndicator.style.width = currentSize + 'px';
    cursorIndicator.style.height = currentSize + 'px';
    
    // Color cursor slightly based on tool
    if (currentTool === 'eraser') {
        cursorIndicator.style.backgroundColor = 'rgba(239, 68, 68, 0.2)'; // semi-transparent red for eraser
    } else {
        cursorIndicator.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
        if (isBlackboard) cursorIndicator.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
    }
}

// Drawing logic
function startDrawing(e) {
    const { clientX, clientY } = e.touches ? e.touches[0] : e;
    
    updateCursorIndicator(e);
    
    if (currentTool === 'text') {
        if (currentTextInput) {
            finalizeText();
        }
        // Click on the same place right after finalize won't recreate
        // if user just clicked outside to finalize, it creates a new one. 
        // We defer creation slightly to let finalize happen if clicking on canvas
        setTimeout(() => createNewTextInput(clientX, clientY), 10);
        return;
    }

    isDrawing = true;
    lastX = clientX;
    lastY = clientY;
    
    // Draw dot on click
    draw(e);
}

function stopDrawing() {
    isDrawing = false;
    ctx.beginPath(); // Reset the path
}

function createNewTextInput(x, y) {
    if (currentTextInput) return; // Prevent multiple text inputs

    currentTextInput = document.createElement('textarea');
    currentTextInput.className = 'text-input';
    currentTextInput.style.left = x + 'px';
    currentTextInput.style.top = y + 'px';
    currentTextInput.style.color = currentColor;
    // Map currentSize to font size roughly
    const fontSize = Math.max(16, currentSize * 3);
    currentTextInput.style.fontSize = fontSize + 'px';
    
    document.body.appendChild(currentTextInput);
    
    // Auto-focus
    setTimeout(() => currentTextInput.focus(), 0);
    
    // Resize dynamically
    currentTextInput.addEventListener('input', function() {
        this.style.width = 'auto';
        this.style.width = (this.scrollWidth + 10) + 'px';
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight + 10) + 'px';
    });
    
    // Finalize on blur
    currentTextInput.addEventListener('blur', finalizeText);
}

function finalizeText() {
    if (!currentTextInput) return;
    
    const text = currentTextInput.value;
    if (text.trim() !== '') {
        const x = parseInt(currentTextInput.style.left, 10);
        const y = parseInt(currentTextInput.style.top, 10);
        const fontSize = parseInt(currentTextInput.style.fontSize, 10);
        
        ctx.font = `500 ${fontSize}px Inter, sans-serif`;
        ctx.fillStyle = currentColor;
        ctx.textBaseline = 'top';
        
        // Handle multiline text
        const lines = text.split('\n');
        lines.forEach((line, index) => {
            // Padding roughly equivalent to textarea padding
            ctx.fillText(line, x + 1, y + (index * fontSize * 1.2) + 1);
        });
    }
    
    if (currentTextInput.parentNode) {
        currentTextInput.parentNode.removeChild(currentTextInput);
    }
    currentTextInput = null;
}

function drawChalk(x, y, lx, ly, size, color) {
    const dx = x - lx;
    const dy = y - ly;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(distance, 1);
    
    ctx.fillStyle = color;
    
    for (let i = 0; i < steps; i++) {
        const cx = lx + (dx * i) / steps;
        const cy = ly + (dy * i) / steps;
        
        // Draw random particles to simulate chalk texture
        const particles = Math.floor(size * 1.5);
        for(let j=0; j<particles; j++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * (size / 2);
            const px = cx + Math.cos(angle) * radius;
            const py = cy + Math.sin(angle) * radius;
            
            ctx.globalAlpha = Math.random() * 0.5 + 0.1;
            ctx.beginPath();
            ctx.arc(px, py, Math.random() * 1.5 + 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1.0;
}

function draw(e) {
    updateCursorIndicator(e);
    if (!isDrawing) return;
    if (currentTool === 'text') return;
    e.preventDefault();

    const { clientX, clientY } = e.touches ? e.touches[0] : e;
    
    ctx.lineWidth = currentSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (currentTool === 'eraser') {
        // Eraser acts by making pixels transparent
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(clientX, clientY);
        ctx.stroke();
        
    } else {
        ctx.globalCompositeOperation = 'source-over';
        
        if (currentTool === 'chalk') {
            drawChalk(clientX, clientY, lastX, lastY, currentSize, currentColor);
        } else {
            // Standard Marker
            ctx.strokeStyle = currentColor;
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(clientX, clientY);
            ctx.stroke();
        }
    }

    lastX = clientX;
    lastY = clientY;
}

// Event Listeners for Canvas Interaction
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
// Also update indicator on pure mouse move without dragging
canvas.addEventListener('mouseover', updateCursorIndicator);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', (e) => {
    stopDrawing();
    cursorIndicator.style.display = 'none';
});

// Touch Support for mobile/tablets
canvas.addEventListener('touchstart', startDrawing, { passive: false });
canvas.addEventListener('touchmove', draw, { passive: false });
canvas.addEventListener('touchend', (e) => {
    stopDrawing();
    cursorIndicator.style.display = 'none';
});
canvas.addEventListener('touchcancel', (e) => {
    stopDrawing();
    cursorIndicator.style.display = 'none';
});

// Tool buttons handling
toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (currentTextInput && btn.dataset.tool !== 'text') {
            finalizeText();
        }
        toolBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTool = btn.dataset.tool;
        // Hide cursor indicator if switching to text tool
        if (currentTool === 'text') {
            cursorIndicator.style.display = 'none';
        }
    });
});

colorPicker.addEventListener('input', (e) => {
    currentColor = e.target.value;
    // Auto-switch to marker if changing color while eraser is active
    if(currentTool === 'eraser') {
        document.querySelector('.tool-btn[data-tool="marker"]').click();
    }
});

sizePicker.addEventListener('input', (e) => {
    currentSize = e.target.value;
});

clearBtn.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

toggleBoardBtn.addEventListener('click', () => {
    isBlackboard = !isBlackboard;
    if (isBlackboard) {
        document.body.classList.remove('board-white');
        document.body.classList.add('board-black');
        if(currentColor === '#000000') {
            currentColor = '#ffffff';
            colorPicker.value = '#ffffff';
        }
    } else {
        document.body.classList.remove('board-black');
        document.body.classList.add('board-white');
        if(currentColor === '#ffffff') {
            currentColor = '#000000';
            colorPicker.value = '#000000';
        }
    }
});

saveBtn.addEventListener('click', () => {
    if (currentTextInput) finalizeText();
    
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Fill background color
    tempCtx.fillStyle = isBlackboard ? '#1e293b' : '#f8f9fa';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    // Draw current drawings
    tempCtx.drawImage(canvas, 0, 0);
    
    const dataURL = tempCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = 'papan_tulis_' + new Date().getTime() + '.png';
    link.click();
});

importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            // Draw image on canvas (center it or put at 0,0?)
            // We'll put it at 0,0 or scaled to fit if it's too large, 
            // but for a simple whiteboard, drawing it at original size in the center is good.
            const x = Math.max(0, (canvas.width - img.width) / 2);
            const y = Math.max(0, (canvas.height - img.height) / 2);
            
            // If the image is larger than canvas, we scale it down to fit
            let drawWidth = img.width;
            let drawHeight = img.height;
            if (drawWidth > canvas.width || drawHeight > canvas.height) {
                const ratio = Math.min(canvas.width / drawWidth, canvas.height / drawHeight);
                drawWidth = drawWidth * ratio;
                drawHeight = drawHeight * ratio;
            }
            const drawX = (canvas.width - drawWidth) / 2;
            const drawY = (canvas.height - drawHeight) / 2;
            
            // To be able to erase the image, we draw it using source-over
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    // Reset so the same file can be loaded again if needed
    e.target.value = '';
});
