// main.js - Configuración de Modelos 2026
// main.js - Sincronizado con tus modelos locales
const API_MODELS = [
    "models/gemini-2.5-flash", 
    "models/gemini-3.1-pro-preview",
    "models/gemini-2.0-flash"
];

let currentModelIndex = 0;
let isAudioOn = false;
let apiKey = import.meta.env.VITE_GEMINI_API_KEY;

// Elementos UI
const chatDisplay = document.getElementById('chat-display');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const audioToggle = document.getElementById('audio-toggle');
const modelStatus = document.getElementById('model-status');
const modalPro = document.getElementById('modal-pro');

// Lógica de Voz
function speak(text) {
    if (!isAudioOn) return;
    window.speechSynthesis.cancel();
    const chunks = text.split(/[.;?!]/);
    chunks.forEach(chunk => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = 'es-ES';
        utterance.rate = 1.1;
        window.speechSynthesis.speak(utterance);
    });
}

// Lógica de Envío
async function sendMessage() {
    const prompt = userInput.value.trim();
    if (!prompt) return;

    appendMessage('user', prompt);
    userInput.value = '';
    
    try {
        const response = await fetchWithFallback(prompt);
        const data = await response.json();

        // Si la API responde pero con un error interno
        if (data.error) {
            throw new Error(`[API ERROR ${data.error.code}]: ${data.error.message}`);
        }

        // Verificación de la estructura del mensaje
        if (data.candidates && data.candidates[0].content) {
            const aiText = data.candidates[0].content.parts[0].text;
            appendMessage('ai', aiText);
            if (isAudioOn) speak(aiText);
        } else {
            // Esto pasa si el prompt es bloqueado por filtros de seguridad
            throw new Error("La IA no pudo generar una respuesta (Posible bloqueo de seguridad/contenido)");
        }
        
    } catch (error) {
        console.error("❌ ERROR DETECTADO:", error);
        
        // Si el error es de autenticación, abrimos el Modal
        if (error.message.includes("API key") || error.message.includes("403") || error.message.includes("400")) {
            document.getElementById('modal-pro').style.display = 'flex';
        }
        
        appendMessage('ai', `🚨 **FALLO DE NÚCLEO:** ${error.message}`);
    }
}

async function fetchWithFallback(prompt) {
    const modelPath = API_MODELS[currentModelIndex];
    // Nota: Como modelPath ya tiene "models/", la URL queda limpia
    const url = `https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${apiKey}`;
    
    console.log(`📡 CONECTANDO A: ${modelPath}...`);

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }]
        })
    });

    if (!response.ok && currentModelIndex < API_MODELS.length - 1) {
        console.warn(`⚠️ Fallo en ${modelPath}, intentando siguiente...`);
        currentModelIndex++;
        return fetchWithFallback(prompt);
    }

    return response;
}

function appendMessage(role, text) {
    const div = document.createElement('div');
    div.className = role === 'user' ? 'user-msg' : 'ai-msg';
    div.innerHTML = `<b>${role.toUpperCase()}:</b> <p>${text}</p>`;
    
    if (role === 'ai') {
        const btnContainer = document.createElement('div');
        btnContainer.innerHTML = `<button onclick="navigator.clipboard.writeText('${text.replace(/'/g, "\\'")}')">[COPIAR]</button>`;
        div.appendChild(btnContainer);
    }

    chatDisplay.appendChild(div);
    chatDisplay.scrollTop = chatDisplay.scrollHeight;
    Prism.highlightAll();
}

// Event Listeners
sendBtn.addEventListener('click', sendMessage);
audioToggle.addEventListener('click', () => {
    isAudioOn = !isAudioOn;
    audioToggle.classList.toggle('active', isAudioOn);
    audioToggle.innerHTML = isAudioOn ? '<i class="fa-solid fa-volume-high"></i>' : '<i class="fa-solid fa-volume-xmark"></i>';
});

userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

document.getElementById('save-pro-key').addEventListener('click', () => {
    apiKey = document.getElementById('pro-api-key').value;
    modalPro.style.display = 'none';
    currentModelIndex = 0;
});