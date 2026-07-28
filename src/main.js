import './style.css';
import { ThreeScene } from './three-scene.js';
import { AnimationManager } from './animations.js';
import { AudioManager } from './audio.js';
import confetti from 'canvas-confetti';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Core Engines
  const threeScene = new ThreeScene();
  const animationManager = new AnimationManager(threeScene);
  const audioManager = new AudioManager();

  // 2. Wire UI sound triggers to interactive elements
  setupSoundHooks();

  // 3. Contact Form Transmission Logic
  setupContactForm();

  // 4. Initialize Interactive Theme Controller & Logger HUD
  setupThemeController(threeScene);
});

/**
 * Attaches hover and click event dispatchers to all clickable elements.
 * This decouples the DOM from the audio manager.
 */
function setupSoundHooks() {
  // Hover/Click targets
  const clickTargets = document.querySelectorAll('a, button, .cyber-input, .audio-control');
  const hoverTargets = document.querySelectorAll('a, button, .glass-card, .skill-pill, .cyber-input');

  clickTargets.forEach(target => {
    // Avoid double clicks on nav links which already have specific scroll clicks
    target.addEventListener('click', () => {
      // Dispatches click sound request
      window.dispatchEvent(new CustomEvent('ui-click'));
    });
  });

  hoverTargets.forEach(target => {
    target.addEventListener('mouseenter', () => {
      // Dispatches hover sound request
      window.dispatchEvent(new CustomEvent('ui-hover'));
    });
  });

  // Track FPS dynamically in HUD
  const hudFps = document.getElementById('hud-fps');
  if (hudFps) {
    let lastTime = performance.now();
    let frames = 0;
    
    function measureFps() {
      frames++;
      const time = performance.now();
      if (time >= lastTime + 1000) {
        const fps = Math.round((frames * 1000) / (time - lastTime));
        hudFps.innerText = `${Math.min(fps, 60)} FPS`;
        frames = 0;
        lastTime = time;
      }
      requestAnimationFrame(measureFps);
    }
    requestAnimationFrame(measureFps);
  }
}

// Customize this with your Make.com webhook URL
const webhookUrl = 'https://hook.eu1.make.com/gzevh62q0vrhy1gsfdvebeim4vahqfei';

/**
 * Manages form validators and handles Make.com webhook submission 
 * with a futuristic UI response and celebration confetti.
 */
function setupContactForm() {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');
  if (!form || !submitBtn) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Collect form data
    const formData = {
      name: form.querySelector('[name="name"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim(),
      subject: form.querySelector('[name="subject"]').value.trim(),
      message: form.querySelector('[name="message"]').value.trim(),
      submittedAt: new Date().toISOString(),
    };

    // Basic client-side validation
    if (!formData.name || !formData.email || !formData.message) {
      alert('Please fill in all required fields.');
      return;
    }

    // Change button status to transmitting
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `Sending Message... <span class="arrow">⚙</span>`;
    submitBtn.style.background = 'linear-gradient(135deg, var(--neon-cyan) 0%, var(--neon-purple) 100%)';
    submitBtn.style.boxShadow = '0 0 25px var(--cyan-glow)';

    // Synthesize multiple quick click sounds for loading simulation
    let count = 0;
    const interval = setInterval(() => {
      window.dispatchEvent(new CustomEvent('ui-click'));
      count++;
      if (count >= 3) clearInterval(interval);
    }, 150);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      clearInterval(interval); // stop click sounds if still running

      if (!response.ok) {
        throw new Error(`Webhook responded with status ${response.status}`);
      }

      // Success state
      triggerConfetti();
      form.reset();
      submitBtn.innerHTML = `Message Sent ✔`;
      submitBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
      submitBtn.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.5)';
      window.dispatchEvent(new CustomEvent('core-click'));

    } catch (error) {
      clearInterval(interval);
      console.error('Contact form submission failed:', error);

      // Error state on button
      submitBtn.innerHTML = `Failed to Send ✖`;
      submitBtn.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      submitBtn.style.boxShadow = '0 0 25px rgba(239, 68, 68, 0.5)';

      alert('Something went wrong sending your message. Please try again or email me directly.');

    } finally {
      // Revert button after 3.5 seconds regardless of outcome
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        submitBtn.style.background = '';
        submitBtn.style.boxShadow = '';
      }, 3500);
    }
  });
}

/**
 * Fires a high-end confetti celebration burst
 */
function triggerConfetti() {
  const duration = 2 * 1000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 3,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: ['#00f0ff', '#ff007f', '#7000ff']
    });
    confetti({
      particleCount: 3,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: ['#00f0ff', '#ff007f', '#7000ff']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  }());
}

/**
 * Configures the interactive theme buttons and prints updates to the console HUD.
 */
function setupThemeController(threeScene) {
  const themeButtons = document.querySelectorAll('.theme-btn');
  const consoleBox = document.getElementById('hud-console');

  if (!consoleBox) return;

  // Logger helper
  function printLog(message, type = 'info') {
    const line = document.createElement('div');
    line.className = `console-line ${type}`;
    line.innerText = message;
    consoleBox.appendChild(line);
    consoleBox.scrollTop = consoleBox.scrollHeight;

    // Cap at 15 logs to prevent memory leaks
    while (consoleBox.children.length > 15) {
      consoleBox.removeChild(consoleBox.firstChild);
    }
  }

  // Click handler
  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;

      themeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const themeName = btn.getAttribute('data-theme');
      
      // Update Three.js
      if (threeScene) {
        threeScene.updateThemeColors(themeName);
        threeScene.triggerCoreBurst();
      }

      printLog(`[THEME] Requesting core recalibration...`, 'warn');
      setTimeout(() => {
        printLog(`[RENDER] Switched theme to ${themeName.toUpperCase()}`, 'success');
        printLog(`[SYSTEM] Core recolored successfully.`, 'info');
      }, 250);
    });
  });

  // Live diagnostic logs loop
  const mockLogs = [
    { text: '[AGENT] Initializing Gemini prompt workflow...', type: 'info' },
    { text: '[DATABASE] Supabase active connections: stable.', type: 'success' },
    { text: '[AUTOMATION] Make.com webhook listener: standby.', type: 'info' },
    { text: '[SEO] Sitemap XML validation: OK.', type: 'success' },
    { text: '[AGENT] Completed Lead generation query (150ms)', type: 'success' },
    { text: '[SYSTEM] Stripe API webhook validation: success.', type: 'success' },
    { text: '[THEME] Orbit rotational vectors matching coordinates.', type: 'info' },
    { text: '[RENDER] Frame refresh locked at 60 FPS.', type: 'info' },
    { text: '[WARNING] High user traffic detected in PrimeForge pipeline.', type: 'alert' }
  ];

  setInterval(() => {
    const randomLog = mockLogs[Math.floor(Math.random() * mockLogs.length)];
    printLog(randomLog.text, randomLog.type);
  }, 7500);
}
