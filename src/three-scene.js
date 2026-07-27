import * as THREE from 'three';

export class ThreeScene {
  constructor() {
    this.canvas = document.querySelector('canvas.webgl');
    if (!this.canvas) return;

    // Viewport Sizes
    this.sizes = {
      width: window.innerWidth,
      height: window.innerHeight
    };

    // Device performance check (limit particles on mobile)
    this.isMobile = this.sizes.width < 768;

    // Mouse Tracking / Parallax
    this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.raycaster = new THREE.Raycaster();
    this.clickMouse = new THREE.Vector2();

    // Scroll Coordinates State
    this.scrollProgress = 0;
    this.activeSection = 'home';
    this.cameraTargets = {
      home: { x: 0, y: 0, z: 6, rx: 0, ry: 0 },
      about: { x: -2.8, y: 0.2, z: 5, rx: 0.05, ry: 0.4 },
      projects: { x: 2.8, y: -0.2, z: 4.8, rx: -0.05, ry: -0.4 },
      skills: { x: 0, y: 0, z: 3.5, rx: 0.1, ry: 0 },
      contact: { x: 0, y: 1.8, z: 6.5, rx: -0.3, ry: 0 }
    };
    this.currentTarget = { ...this.cameraTargets.home };

    // Scene & Renderer Setup
    this.scene = new THREE.Scene();
    this.setupRenderer();
    this.setupCamera();
    this.setupLights();

    // 3D Objects Setup
    this.createQuantumCore();
    this.createParticleGalaxy();

    // Event Listeners
    window.addEventListener('resize', this.onResize.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));
    window.addEventListener('click', this.onClick.bind(this));

    // Animation Loop
    this.clock = new THREE.Clock();
    this.tick();
  }

  // ==========================================================================
  // RENDERER & CAMERA SETUPS
  // ==========================================================================
  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
  }

  setupCamera() {
    this.camera = new THREE.PerspectiveCamera(60, this.sizes.width / this.sizes.height, 0.1, 100);
    this.camera.position.set(this.currentTarget.x, this.currentTarget.y, this.currentTarget.z);
    this.scene.add(this.camera);
  }

  setupLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.15);
    this.scene.add(this.ambientLight);

    this.pointLight = new THREE.PointLight(0x00f0ff, 2.5, 15);
    this.pointLight.position.set(0, 0, 2);
    this.scene.add(this.pointLight);

    this.purpleLight = new THREE.PointLight(0xff007f, 2.0, 15);
    this.purpleLight.position.set(2, 1, 0);
    this.scene.add(this.purpleLight);
  }

  // ==========================================================================
  // CREATING WEBGL SHAPES & GEOMETRIES
  // ==========================================================================
  
  /**
   * The Quantum Core - Morphing Central wireframe geometry representing skills density
   */
  createQuantumCore() {
    this.coreGroup = new THREE.Group();

    // Central Icosahedron Wireframe
    const geometry = new THREE.IcosahedronGeometry(1.3, 1);
    
    // Custom material with cyan wireframe outline
    this.coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    this.coreMesh = new THREE.Mesh(geometry, this.coreMaterial);
    this.coreGroup.add(this.coreMesh);

    // Inner Glowing Solid Mesh (smaller)
    const innerGeom = new THREE.IcosahedronGeometry(0.85, 0);
    this.innerMaterial = new THREE.MeshBasicMaterial({
      color: 0xff007f,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending
    });
    this.innerMesh = new THREE.Mesh(innerGeom, this.innerMaterial);
    this.coreGroup.add(this.innerMesh);

    // Outer Orbit Ring
    const ringGeom = new THREE.TorusGeometry(2.1, 0.02, 8, 100);
    this.ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x7000ff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });
    this.ringMesh = new THREE.Mesh(ringGeom, this.ringMaterial);
    this.ringMesh.rotation.x = Math.PI / 2.5;
    this.coreGroup.add(this.ringMesh);

    // Outer Orbit Ring 2 (Orthogonal)
    this.ringMesh2 = new THREE.Mesh(ringGeom, this.ringMaterial);
    this.ringMesh2.rotation.x = -Math.PI / 3;
    this.ringMesh2.rotation.y = Math.PI / 4;
    this.coreGroup.add(this.ringMesh2);

    this.scene.add(this.coreGroup);
    
    // Store original vertices for morph calculations
    this.originalPositions = geometry.attributes.position.clone();
  }

  /**
   * 3D Particle Galaxy - Spiral distribution of colored elements
   */
  createParticleGalaxy() {
    const parameters = {
      count: this.isMobile ? 2200 : 8500,
      size: 0.025,
      radius: 5.5,
      branches: 3,
      spin: 1.2,
      randomness: 0.45,
      power: 3.5,
      insideColor: '#00f0ff', // Neon Cyan
      outsideColor: '#ff007f' // Neon Pink
    };

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(parameters.count * 3);
    const colors = new Float32Array(parameters.count * 3);
    this.particleRadii = new Float32Array(parameters.count);

    const colorInside = new THREE.Color(parameters.insideColor);
    const colorOutside = new THREE.Color(parameters.outsideColor);

    for (let i = 0; i < parameters.count; i++) {
      // Position
      const i3 = i * 3;
      const radius = Math.random() * parameters.radius;
      this.particleRadii[i] = radius;
      const spinAngle = radius * parameters.spin;
      const branchAngle = ((i % parameters.branches) / parameters.branches) * Math.PI * 2;

      // Randomness spread
      const randomX = Math.pow(Math.random(), parameters.power) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
      const randomY = Math.pow(Math.random(), parameters.power) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
      const randomZ = Math.pow(Math.random(), parameters.power) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;

      positions[i3] = Math.cos(branchAngle + spinAngle) * radius + randomX;
      positions[i3 + 1] = randomY;
      positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

      // Color lerp (cyan inside, pink outside)
      const mixedColor = colorInside.clone();
      mixedColor.lerp(colorOutside, radius / parameters.radius);

      colors[i3] = mixedColor.r;
      colors[i3 + 1] = mixedColor.g;
      colors[i3 + 2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Particle Texture/Material
    this.galaxyMaterial = new THREE.PointsMaterial({
      size: parameters.size,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      transparent: true,
      opacity: 0.75
    });

    this.galaxyPoints = new THREE.Points(geometry, this.galaxyMaterial);
    this.scene.add(this.galaxyPoints);
  }

  // ==========================================================================
  // INTERACTIONS & EVENTS
  // ==========================================================================
  onResize() {
    this.sizes.width = window.innerWidth;
    this.sizes.height = window.innerHeight;
    this.isMobile = this.sizes.width < 768;

    // Update Camera
    this.camera.aspect = this.sizes.width / this.sizes.height;
    this.camera.updateProjectionMatrix();

    // Update Renderer
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  onMouseMove(event) {
    if (this.isMobile) return;
    // Normalizing mouse from -0.5 to 0.5
    this.mouse.targetX = (event.clientX / this.sizes.width) - 0.5;
    this.mouse.targetY = -((event.clientY / this.sizes.height) - 0.5);

    // Update HUD indicator values if present
    const hudDensity = document.getElementById('hud-density');
    if (hudDensity && Math.random() < 0.05) {
      const scale = Math.floor(8250 + (this.mouse.targetX * 500));
      hudDensity.innerText = `${scale.toLocaleString()} Particles`;
    }
  }

  onClick(event) {
    if (this.isMobile) return;
    // Calculate mouse position in normalized device coordinates
    this.clickMouse.x = (event.clientX / this.sizes.width) * 2 - 1;
    this.clickMouse.y = -(event.clientY / this.sizes.height) * 2 + 1;

    this.raycaster.setFromCamera(this.clickMouse, this.camera);
    const intersects = this.raycaster.intersectObjects([this.coreMesh]);

    if (intersects.length > 0) {
      // Trigger burst effect (spin fast + color flash)
      this.triggerCoreBurst();
    }
  }

  triggerCoreBurst() {
    // Flash core color to magenta/purple
    this.coreMaterial.color.setHex(0xff007f);
    
    // Scale up slightly
    this.coreMesh.scale.set(1.4, 1.4, 1.4);

    // Reset color and scale slowly in animate loop
    setTimeout(() => {
      this.coreMaterial.color.setHex(0x00f0ff);
      this.coreMesh.scale.set(1, 1, 1);
    }, 400);

    // Dispatch Custom Event for main system (to play audio / trigger feedback)
    window.dispatchEvent(new CustomEvent('core-click'));
  }

  transitionToSection(sectionId) {
    if (this.cameraTargets[sectionId]) {
      this.activeSection = sectionId;
      this.currentTarget = this.cameraTargets[sectionId];
    }
  }

  updateThemeColors(themeName) {
    const themes = {
      quantum: {
        coreColor: 0x00f0ff,
        innerColor: 0xff007f,
        ringColor: 0x7000ff,
        inside: '#00f0ff',
        outside: '#ff007f'
      },
      cyber: {
        coreColor: 0xff007f,
        innerColor: 0x7000ff,
        ringColor: 0x00f0ff,
        inside: '#ff007f',
        outside: '#7000ff'
      },
      matrix: {
        coreColor: 0x27c93f,
        innerColor: 0x00f0ff,
        ringColor: 0x7000ff,
        inside: '#27c93f',
        outside: '#00f0ff'
      }
    };

    const config = themes[themeName] || themes.quantum;

    // 1. Update Core Mesh Materials
    if (this.coreMaterial) this.coreMaterial.color.setHex(config.coreColor);
    if (this.innerMaterial) this.innerMaterial.color.setHex(config.innerColor);
    if (this.ringMaterial) this.ringMaterial.color.setHex(config.ringColor);

    // 2. Update Lights
    if (this.pointLight) this.pointLight.color.setHex(config.coreColor);
    if (this.purpleLight) this.purpleLight.color.setHex(config.innerColor);

    // 3. Update Galaxy Colors
    if (this.galaxyPoints && this.particleRadii) {
      const colorInside = new THREE.Color(config.inside);
      const colorOutside = new THREE.Color(config.outside);
      
      const colorsAttribute = this.galaxyPoints.geometry.attributes.color;
      const count = colorsAttribute.count;
      const maxRadius = 5.5; // matching parameter.radius

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const radius = this.particleRadii[i];
        
        const mixedColor = colorInside.clone();
        mixedColor.lerp(colorOutside, radius / maxRadius);

        colorsAttribute.array[i3] = mixedColor.r;
        colorsAttribute.array[i3 + 1] = mixedColor.g;
        colorsAttribute.array[i3 + 2] = mixedColor.b;
      }
      colorsAttribute.needsUpdate = true;
    }
  }

  // ==========================================================================
  // TICK / ANIMATION FRAME LOOP
  // ==========================================================================
  tick() {
    const elapsedTime = this.clock.getElapsedTime();

    // 1. Smooth Camera Translation (Lerp)
    this.camera.position.x += (this.currentTarget.x - this.camera.position.x) * 0.05;
    this.camera.position.y += (this.currentTarget.y - this.camera.position.y) * 0.05;
    this.camera.position.z += (this.currentTarget.z - this.camera.position.z) * 0.05;

    // Smooth Camera Rotation (Lerp)
    this.camera.rotation.x += (this.currentTarget.rx - this.camera.rotation.x) * 0.05;
    this.camera.rotation.y += (this.currentTarget.ry - this.camera.rotation.y) * 0.05;

    // 2. Mouse Parallax (Slow inertia tracking)
    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.06;
    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.06;

    // Apply parallax offset to camera position
    this.camera.position.x += this.mouse.x * 0.4;
    this.camera.position.y += this.mouse.y * 0.4;

    // 3. Rotate Objects
    const spinFactor = this.activeSection === 'projects' ? 1.8 : 1.0;
    
    // Rotate Galaxy
    if (this.galaxyPoints) {
      this.galaxyPoints.rotation.y = elapsedTime * 0.04 * spinFactor;
      // Slight vertical wave
      this.galaxyPoints.rotation.z = Math.sin(elapsedTime * 0.05) * 0.05;
    }

    // Rotate Core Components
    if (this.coreMesh) {
      this.coreMesh.rotation.y = elapsedTime * 0.15 * spinFactor;
      this.coreMesh.rotation.x = elapsedTime * 0.08;
    }
    
    if (this.innerMesh) {
      this.innerMesh.rotation.y = -elapsedTime * 0.25;
      this.innerMesh.rotation.x = -elapsedTime * 0.1;
    }

    if (this.ringMesh && this.ringMesh2) {
      this.ringMesh.rotation.z = elapsedTime * 0.2;
      this.ringMesh2.rotation.z = -elapsedTime * 0.25;
    }

    // 4. Morph Core Mesh Vertices (Disabled on mobile to save CPU/battery)
    if (!this.isMobile && this.coreMesh && this.originalPositions) {
      const positionAttribute = this.coreMesh.geometry.attributes.position;
      const count = positionAttribute.count;
      
      // Determine morph intensity based on section
      let morphAmplitude = 0.08;
      if (this.activeSection === 'about') morphAmplitude = 0.18;
      if (this.activeSection === 'skills') morphAmplitude = 0.25;

      for (let i = 0; i < count; i++) {
        // Original vertex
        const x = this.originalPositions.getX(i);
        const y = this.originalPositions.getY(i);
        const z = this.originalPositions.getZ(i);

        // Perturb distance from origin using sine waves based on time and index
        const length = Math.sqrt(x*x + y*y + z*z);
        const offset = Math.sin(elapsedTime * 2.5 + i * 0.6) * morphAmplitude;
        
        // Normalize vector and scale by original length + offset
        positionAttribute.setXYZ(
          i,
          (x / length) * (length + offset),
          (y / length) * (length + offset),
          (z / length) * (length + offset)
        );
      }
      positionAttribute.needsUpdate = true;
    }

    // 5. Render
    this.renderer.render(this.scene, this.camera);

    // Loop
    window.requestAnimationFrame(this.tick.bind(this));
  }
}
