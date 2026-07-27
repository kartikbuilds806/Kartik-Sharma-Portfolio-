import { gsap } from 'gsap';

export class AnimationManager {
  constructor(threeScene) {
    this.threeScene = threeScene;
    this.loader = document.getElementById('loader');
    this.loaderBar = document.getElementById('loader-bar');
    this.loaderPercent = document.getElementById('loader-percent');
    this.scrollContainer = document.getElementById('scroll-container');
    this.navLinks = document.querySelectorAll('.nav-link');
    
    this.setupPreloader();
  }

  // ==========================================================================
  // PRELOADER PROGRESS LOADER
  // ==========================================================================
  setupPreloader() {
    // Animate percentage text & bar width
    const progress = { value: 0 };
    
    gsap.to(progress, {
      value: 100,
      duration: 2.2,
      ease: 'power2.out',
      onUpdate: () => {
        const rounded = Math.floor(progress.value);
        if (this.loaderBar) this.loaderBar.style.width = `${rounded}%`;
        if (this.loaderPercent) this.loaderPercent.innerText = `${rounded}%`;
      },
      onComplete: () => {
        // Hide Loader
        if (this.loader) {
          this.loader.classList.add('loaded');
          // Start page interactions once loader fades out
          setTimeout(() => {
            this.startHeroAnimations();
            this.setupScrollObserver();
            this.setupCardTilts();
          }, 800);
        }
      }
    });
  }

  // ==========================================================================
  // HERO PANEL INITIATION ANIMATIONS
  // ==========================================================================
  startHeroAnimations() {
    gsap.fromTo('.animate-init', 
      { opacity: 0, y: 30 },
      { 
        opacity: 1, 
        y: 0, 
        duration: 1.0, 
        stagger: 0.18, 
        ease: 'power3.out' 
      }
    );
  }

  // ==========================================================================
  // INTERSECTION OBSERVER - SECTION SCROLL SYNC
  // ==========================================================================
  setupScrollObserver() {
    const panels = document.querySelectorAll('.panel');
    
    // Trigger callback when panel occupies 30% of viewport (adapted for mobile height panels)
    const observerOptions = {
      root: window.innerWidth < 768 ? null : this.scrollContainer,
      threshold: 0.3
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const targetId = entry.target.id;
          
          // 1. Activate active panel animations
          panels.forEach(p => p.classList.remove('active'));
          entry.target.classList.add('active');

          // 2. Sync Nav Links active class
          this.navLinks.forEach(link => {
            if (link.getAttribute('data-target') === targetId) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });

          // 3. Move WebGL Camera coordinates
          if (this.threeScene) {
            this.threeScene.transitionToSection(targetId);
          }

          // 4. Custom entrance animations for card elements in active panel
          this.animatePanelContent(targetId);
        }
      });
    }, observerOptions);

    panels.forEach(panel => observer.observe(panel));

    // Nav Links clicking smooth translation
    this.navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('data-target');
        const targetElement = document.getElementById(targetId);
        if (targetElement) {
          targetElement.scrollIntoView({ behavior: 'smooth' });
          // Dispatch click sound event
          window.dispatchEvent(new CustomEvent('ui-click'));
        }
      });
    });
  }

  /**
   * Staggered card entry reveals when sections are scrolled into view
   */
  animatePanelContent(sectionId) {
    if (sectionId === 'home') return; // Handled by startHeroAnimations

    // Fade cards inside the visible section
    gsap.fromTo(`#${sectionId} .glass-card`,
      { opacity: 0, y: 40, rotateX: 5 },
      { 
        opacity: 1, 
        y: 0, 
        rotateX: 0,
        duration: 0.8, 
        stagger: 0.15,
        ease: 'power3.out',
        overwrite: 'auto'
      }
    );
  }

  // ==========================================================================
  // GLASSMORPHIC CARD 3D TILT EFFECT
  // ==========================================================================
  setupCardTilts() {
    const cards = document.querySelectorAll('[data-tilt]');
    
    cards.forEach(card => {
      // Mouse move listener for rotation
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        
        // Mouse coordinate offsets relative to card center
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const deltaX = x - centerX;
        const deltaY = y - centerY;

        // Max tilt range: 8 degrees
        const tiltX = (deltaY / centerY) * -8;
        const tiltY = (deltaX / centerX) * 8;

        // Radial glow coordinates in percent
        const percentX = (x / rect.width) * 100;
        const percentY = (y / rect.height) * 100;

        // Apply transformations using GSAP for buttery smooth rendering
        gsap.to(card, {
          rotateX: tiltX,
          rotateY: tiltY,
          scale: 1.02,
          duration: 0.3,
          ease: 'power2.out',
          overwrite: 'auto'
        });

        // Set glow position in card CSS custom properties
        card.style.setProperty('--mouse-x', `${percentX}%`);
        card.style.setProperty('--mouse-y', `${percentY}%`);
      });

      // Mouse leave listener to reset coordinates
      card.addEventListener('mouseleave', () => {
        gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          scale: 1.0,
          duration: 0.6,
          ease: 'power2.out',
          overwrite: 'auto'
        });
        
        card.style.setProperty('--mouse-x', '50%');
        card.style.setProperty('--mouse-y', '50%');
      });

      // Mouse hover sound effects hooks
      card.addEventListener('mouseenter', () => {
        window.dispatchEvent(new CustomEvent('ui-hover'));
      });
    });
  }
}
