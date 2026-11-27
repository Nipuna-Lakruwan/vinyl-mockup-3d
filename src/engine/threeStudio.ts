/*
 * File: src/engine/threeStudio.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Vanilla Three.js WebGL PBR studio engine managing the 4 procedural 3D physical
 *              mockup models (Vinyl LP + Sleeve, Transparent Cassette, Holographic Foil Card,
 *              3D Product Box), procedural PMREM studio lightbox reflections, damped spherical
 *              orbit camera, 3-point lighting rig, 4K transparent PNG export, and turntable
 *              looping WebM video recording.
 */

import * as THREE from 'three';
import type {
  BackdropPresetId,
  CameraSpherical,
  MockupModelId,
  StudioState,
} from '../types/studio';
import {
  getBackdropSpec,
  getVinylColorSpec,
  type VinylColorSpec,
} from './presets';
import {
  clamp,
  clampStudioParams,
  computeLightRigPositions,
  computeVinylDiscLayout,
  getCameraPoseForPreset,
  sphericalToCartesian,
} from './sceneMath';
import {
  createBackSleeveCanvas,
  createCassetteLabelCanvas,
  createHoloCardFrontCanvas,
  createHoloPrismRoughnessCanvas,
  createSlabHeaderCanvas,
  createSpineCanvas,
  createVinylGrooveMaps,
  createVinylLabelCanvas,
  createVinylPatternCanvas,
  renderArtworkPresetToCanvas,
} from './proceduralArtwork';

interface ModelHandles {
  root: THREE.Group;
  vinylGroup: THREE.Group;
  vinylDiscPivot: THREE.Group;
  vinylDiscMaterial: THREE.MeshPhysicalMaterial;
  vinylLabelMaterial: THREE.MeshStandardMaterial;
  vinylSleeveFrontMat: THREE.MeshPhysicalMaterial;
  vinylSleeveBackMat: THREE.MeshStandardMaterial;
  vinylSleeveSpineMat: THREE.MeshStandardMaterial;

  cassetteGroup: THREE.Group;
  cassetteBodyGroup: THREE.Group;
  cassetteShellMaterial: THREE.MeshPhysicalMaterial;
  cassetteLabelMaterial: THREE.MeshPhysicalMaterial;
  cassetteLeftReel: THREE.Group;
  cassetteRightReel: THREE.Group;

  holoGroup: THREE.Group;
  holoCardGroup: THREE.Group;
  holoCardFrontMat: THREE.MeshPhysicalMaterial;
  holoCardEdgeMat: THREE.MeshPhysicalMaterial;
  holoSlabHeaderMat: THREE.MeshStandardMaterial;

  boxGroup: THREE.Group;
  boxLidGroup: THREE.Group;
  boxFrontMat: THREE.MeshPhysicalMaterial;
  boxBackMat: THREE.MeshStandardMaterial;
  boxSpineMat: THREE.MeshStandardMaterial;
  boxTrimMat: THREE.MeshPhysicalMaterial;
  boxInnerTrayMat: THREE.MeshStandardMaterial;
}

export class VinylStudioEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private shadowPlaneMat: THREE.ShadowMaterial;
  private contactGlowMat: THREE.MeshBasicMaterial;

  private models: ModelHandles;
  private state: StudioState;
  private activeArtworkSource: CanvasImageSource;

  private currentSpherical: CameraSpherical;
  private targetSpherical: CameraSpherical;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private isRecordingOverride = false;
  private recordStartAzimuth = 0;
  private recordProgress = 0;
  private disposed = false;

  // Managed textures for clean GPU memory disposal on updates
  private ownedTextures: THREE.Texture[] = [];
  private grooveBumpTex: THREE.CanvasTexture;
  private grooveRoughTex: THREE.CanvasTexture;
  private holoPrismRoughTex: THREE.CanvasTexture;

  constructor(canvas: HTMLCanvasElement, initialState: StudioState) {
    this.canvas = canvas;
    this.state = initialState;
    this.activeArtworkSource = renderArtworkPresetToCanvas(initialState.artworkPresetId, 1024);

    // Initialize WebGLRenderer with alpha enabled for true transparent PNG exports
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialState.params.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();

    const initialWidth = canvas.clientWidth || 960;
    const initialHeight = canvas.clientHeight || 700;
    this.renderer.setSize(initialWidth, initialHeight, false);

    this.camera = new THREE.PerspectiveCamera(34, initialWidth / Math.max(1, initialHeight), 0.1, 80);

    // Build procedural studio softbox environment map via PMREMGenerator (zero external HDRIs)
    this.envRenderTarget = this.createStudioEnvironment();
    this.scene.environment = this.envRenderTarget.texture;

    // Shared procedural surface maps
    const { bumpCanvas, roughnessCanvas } = createVinylGrooveMaps(1024);
    this.grooveBumpTex = new THREE.CanvasTexture(bumpCanvas);
    this.grooveBumpTex.anisotropy = 8;

    this.grooveRoughTex = new THREE.CanvasTexture(roughnessCanvas);
    this.grooveRoughTex.anisotropy = 8;

    const prismCanvas = createHoloPrismRoughnessCanvas(512);
    this.holoPrismRoughTex = new THREE.CanvasTexture(prismCanvas);
    this.holoPrismRoughTex.wrapS = THREE.RepeatWrapping;
    this.holoPrismRoughTex.wrapT = THREE.RepeatWrapping;
    this.holoPrismRoughTex.repeat.set(3, 4);

    // 3-point studio lighting rig
    this.hemiLight = new THREE.HemisphereLight('#f5f2fc', '#c7c3d8', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fffaf5', 2.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    this.keyLight.shadow.camera.left = -5.5;
    this.keyLight.shadow.camera.right = 5.5;
    this.keyLight.shadow.camera.top = 5.5;
    this.keyLight.shadow.camera.bottom = -5.5;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.radius = 4;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#d9e3ff', 1.15);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#f3d9ff', 1.35);
    this.scene.add(this.rimLight);

    // Ground shadow catcher plane + soft radial contact vignette
    this.shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.2 });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), this.shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.02;
    shadowPlane.receiveShadow = true;
    this.scene.add(shadowPlane);

    const contactTex = this.createContactShadowTexture();
    this.contactGlowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), this.contactGlowMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -2.01;
    this.scene.add(contactPlane);

    // Build all 4 procedural physical mockup assemblies
    this.models = this.buildAllModels();
    this.scene.add(this.models.root);

    // Initial camera pose
    const pose = getCameraPoseForPreset(
      initialState.cameraPreset,
      initialState.params.cameraTilt
    );
    this.currentSpherical = { ...pose };
    this.targetSpherical = { ...pose };

    // Apply initial state & textures
    this.syncTexturesAndMaterials();
    this.applyStateToScene(true);

    // Bind pointer orbit, zoom, and resize observer
    this.bindEvents();

    // Launch real-time render loop
    this.lastFrameTime = performance.now();
    this.animate(this.lastFrameTime);
  }

  /**
   * Generates a procedural studio lightbox PMREM cube texture with soft overhead and side panels
   * so clearcoat, vinyl grooves, glass cassette shells, and holographic foils reflect cleanly.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private createStudioEnvironment(): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#252432');

    // Overhead diffused studio softbox
    const topPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
    );
    topPanel.position.set(0, 9, 0);
    topPanel.rotation.x = Math.PI / 2;
    envScene.add(topPanel);

    // Cool left reflector strip
    const leftPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshBasicMaterial({ color: '#dbe8ff', side: THREE.DoubleSide })
    );
    leftPanel.position.set(-10, 2, 2);
    leftPanel.rotation.y = Math.PI / 2;
    envScene.add(leftPanel);

    // Warm right editorial bounce strip
    const rightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 9),
      new THREE.MeshBasicMaterial({ color: '#ffe9d6', side: THREE.DoubleSide })
    );
    rightPanel.position.set(10, 3, -1);
    rightPanel.rotation.y = -Math.PI / 2;
    envScene.add(rightPanel);

    // Subtle iridescent spectral accent strip behind camera for vivid foil & groove catchlights
    const backStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3.2),
      new THREE.MeshBasicMaterial({ color: '#f0d9ff', side: THREE.DoubleSide })
    );
    backStrip.position.set(0, 4.5, 11);
    backStrip.rotation.y = Math.PI;
    envScene.add(backStrip);

    const floorBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: '#706c85', side: THREE.DoubleSide })
    );
    floorBounce.position.set(0, -8, 0);
    floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt;
  }

  /**
   * Builds a soft radial gradient contact shadow texture to anchor floating models on the floor.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private createContactShadowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 240);
      grad.addColorStop(0, 'rgba(18, 16, 28, 0.72)');
      grad.addColorStop(0.45, 'rgba(18, 16, 28, 0.28)');
      grad.addColorStop(1, 'rgba(18, 16, 28, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    this.ownedTextures.push(tex);
    return tex;
  }

  /**
   * Constructs all four procedural 3D physical mockup assemblies so switching models is instant.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private buildAllModels(): ModelHandles {
    const root = new THREE.Group();

    // =========================================================================
    // MODEL 1: Vinyl LP + Cardboard Gatefold Sleeve
    // =========================================================================
    const vinylGroup = new THREE.Group();
    const sleeveSize = 3.14;
    const sleeveDepth = 0.13;

    const vinylSleeveFrontMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });
    const vinylSleeveBackMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.52,
      metalness: 0.02,
    });
    const vinylSleeveSpineMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.48,
      metalness: 0.04,
    });
    const sleeveEdgeMat = new THREE.MeshStandardMaterial({
      color: '#e8e4dc',
      roughness: 0.78,
      metalness: 0.0,
    });
    const sleeveOpeningMat = new THREE.MeshStandardMaterial({
      color: '#121216',
      roughness: 0.9,
      metalness: 0.0,
    });

    // BoxGeometry face order: +X (right opening), -X (left spine), +Y (top), -Y (bottom), +Z (front), -Z (back)
    const sleeveGeo = new THREE.BoxGeometry(sleeveSize, sleeveSize, sleeveDepth);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, [
      sleeveOpeningMat,
      vinylSleeveSpineMat,
      sleeveEdgeMat,
      sleeveEdgeMat,
      vinylSleeveFrontMat,
      vinylSleeveBackMat,
    ]);
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    sleeveMesh.position.set(-0.55, 0, 0.04);
    vinylGroup.add(sleeveMesh);

    // Grooved 12-inch Vinyl LP Disc Assembly
    const layout = computeVinylDiscLayout(this.state.params.discSlide, sleeveSize);
    const vinylDiscPivot = new THREE.Group();
    vinylDiscPivot.position.set(-0.55 + layout.discCenterX, 0, -0.02);

    const vinylDiscMaterial = new THREE.MeshPhysicalMaterial({
      color: '#141418',
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
      bumpMap: this.grooveBumpTex,
      bumpScale: 0.018,
      roughnessMap: this.grooveRoughTex,
      iridescence: 0.45,
      iridescenceIOR: 1.32,
      iridescenceThicknessRange: [120, 560],
      transparent: true,
      opacity: 1.0,
      ior: 1.52,
      thickness: 0.22,
    });

    // Main vinyl disc body (Cylinder rotated so flat faces align with XY plane)
    const discGeo = new THREE.CylinderGeometry(layout.discRadius, layout.discRadius, 0.028, 128);
    discGeo.rotateX(Math.PI / 2);
    const discMesh = new THREE.Mesh(discGeo, vinylDiscMaterial);
    discMesh.castShadow = true;
    discMesh.receiveShadow = true;
    vinylDiscPivot.add(discMesh);

    // Subtle outer lead-in bevel ring
    const rimGeo = new THREE.TorusGeometry(layout.discRadius - 0.014, 0.016, 16, 128);
    const rimMesh = new THREE.Mesh(rimGeo, vinylDiscMaterial);
    vinylDiscPivot.add(rimMesh);

    // Front & Back printed center labels
    const vinylLabelMaterial = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.62,
      metalness: 0.02,
    });
    const labelGeo = new THREE.CircleGeometry(layout.labelRadius, 64);
    const frontLabel = new THREE.Mesh(labelGeo, vinylLabelMaterial);
    frontLabel.position.z = 0.0165;
    vinylDiscPivot.add(frontLabel);

    const backLabel = new THREE.Mesh(labelGeo, vinylLabelMaterial);
    backLabel.rotation.y = Math.PI;
    backLabel.position.z = -0.0165;
    vinylDiscPivot.add(backLabel);

    // Authentic spindle hole ring
    const spindleHoleMat = new THREE.MeshStandardMaterial({
      color: '#16161d',
      roughness: 0.7,
      metalness: 0.2,
    });
    const spindleRing = new THREE.Mesh(
      new THREE.CylinderGeometry(layout.spindleRadius, layout.spindleRadius, 0.036, 32).rotateX(
        Math.PI / 2
      ),
      spindleHoleMat
    );
    vinylDiscPivot.add(spindleRing);

    vinylGroup.add(vinylDiscPivot);
    root.add(vinylGroup);

    // =========================================================================
    // MODEL 2: Transparent Polycarbonate Cassette + Clear Outer Slipcase
    // =========================================================================
    const cassetteGroup = new THREE.Group();

    // Clear outer acrylic slipcase sleeve (left side)
    const slipcaseMat = new THREE.MeshPhysicalMaterial({
      color: '#eef2ff',
      roughness: 0.09,
      metalness: 0.02,
      transmission: 0.84,
      transparent: true,
      opacity: 0.42,
      ior: 1.49,
      thickness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    });

    const slipcaseGroup = new THREE.Group();
    slipcaseGroup.position.set(-0.62, 0, 0);
    const caseW = 3.36;
    const caseH = 2.18;
    const caseD = 0.48;
    const wallT = 0.032;

    const addCaseWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), slipcaseMat);
      m.position.set(x, y, z);
      slipcaseGroup.add(m);
    };
    addCaseWall(caseW, caseH, wallT, 0, 0, caseD / 2);
    addCaseWall(caseW, caseH, wallT, 0, 0, -caseD / 2);
    addCaseWall(caseW, wallT, caseD, 0, caseH / 2, 0);
    addCaseWall(caseW, wallT, caseD, 0, -caseH / 2, 0);
    addCaseWall(wallT, caseH, caseD, -caseW / 2, 0, 0);
    cassetteGroup.add(slipcaseGroup);

    // Cassette internal body that slides out along +X
    const cassetteBodyGroup = new THREE.Group();
    const cassetteShellMaterial = new THREE.MeshPhysicalMaterial({
      color: '#cfd9f2',
      roughness: 0.14,
      metalness: 0.05,
      transmission: 0.68,
      transparent: true,
      opacity: 0.72,
      ior: 1.52,
      thickness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.25,
    });

    const shellMain = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.02, 0.36),
      cassetteShellMaterial
    );
    shellMain.castShadow = true;
    shellMain.receiveShadow = true;
    cassetteBodyGroup.add(shellMain);

    // Internal dark tape housing chassis visible through the translucent polycarbonate
    const innerChassisMat = new THREE.MeshStandardMaterial({
      color: '#1b1c24',
      roughness: 0.55,
      metalness: 0.25,
    });
    const innerBackplate = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 1.76, 0.06),
      innerChassisMat
    );
    innerBackplate.position.z = -0.02;
    cassetteBodyGroup.add(innerBackplate);

    // Bottom trapezoidal tape-head bridge
    const bridgeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.08, 0.38, 0.4),
      cassetteShellMaterial
    );
    bridgeMesh.position.set(0, -0.82, 0);
    cassetteBodyGroup.add(bridgeMesh);

    // Front & back J-card printed paper label stickers
    const cassetteLabelMaterial = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.28,
    });
    const labelPlaneGeo = new THREE.PlaneGeometry(2.86, 1.18);
    const cassetteFrontLabel = new THREE.Mesh(labelPlaneGeo, cassetteLabelMaterial);
    cassetteFrontLabel.position.set(0, 0.24, 0.184);
    cassetteBodyGroup.add(cassetteFrontLabel);

    const cassetteBackLabel = new THREE.Mesh(labelPlaneGeo, cassetteLabelMaterial);
    cassetteBackLabel.rotation.y = Math.PI;
    cassetteBackLabel.position.set(0, 0.24, -0.184);
    cassetteBodyGroup.add(cassetteBackLabel);

    // Recessed center tape window frame
    const windowMat = new THREE.MeshStandardMaterial({
      color: '#111218',
      roughness: 0.35,
      metalness: 0.3,
    });
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.39), windowMat);
    windowFrame.position.set(0, -0.06, 0);
    cassetteBodyGroup.add(windowFrame);

    // Build rotating left & right spoked tape reels with wound magnetic tape
    const buildTapeReel = (tapeOuterRadius: number): THREE.Group => {
      const reel = new THREE.Group();
      const tapeMat = new THREE.MeshStandardMaterial({
        color: '#2d1c16',
        roughness: 0.32,
        metalness: 0.35,
      });
      const spool = new THREE.Mesh(
        new THREE.CylinderGeometry(tapeOuterRadius, tapeOuterRadius, 0.22, 48).rotateX(Math.PI / 2),
        tapeMat
      );
      reel.add(spool);

      const hubMat = new THREE.MeshStandardMaterial({
        color: '#f2f0eb',
        roughness: 0.28,
        metalness: 0.15,
      });
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.28, 24).rotateX(Math.PI / 2),
        hubMat
      );
      reel.add(hub);

      const boreMat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.6 });
      const bore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.31, 18).rotateX(Math.PI / 2),
        boreMat
      );
      reel.add(bore);

      // 6 radial white drive teeth so reel spinning is unmistakably visible
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.1, 0.3), hubMat);
        tooth.position.set(Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, 0);
        tooth.rotation.z = angle;
        reel.add(tooth);
      }
      return reel;
    };

    const cassetteLeftReel = buildTapeReel(0.5);
    cassetteLeftReel.position.set(-0.74, -0.06, 0);
    cassetteBodyGroup.add(cassetteLeftReel);

    const cassetteRightReel = buildTapeReel(0.38);
    cassetteRightReel.position.set(0.74, -0.06, 0);
    cassetteBodyGroup.add(cassetteRightReel);

    // 4 metallic chrome corner screws + 2 guide rollers
    const screwMat = new THREE.MeshStandardMaterial({
      color: '#cfd4e0',
      roughness: 0.22,
      metalness: 0.9,
    });
    const screwPositions: [number, number][] = [
      [-1.44, 0.86],
      [1.44, 0.86],
      [-1.44, -0.86],
      [1.44, -0.86],
      [0, -0.86],
    ];
    for (const [sx, sy] of screwPositions) {
      const screw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.39, 16).rotateX(Math.PI / 2),
        screwMat
      );
      screw.position.set(sx, sy, 0);
      cassetteBodyGroup.add(screw);
    }

    cassetteGroup.add(cassetteBodyGroup);
    root.add(cassetteGroup);

    // =========================================================================
    // MODEL 3: Graded Holographic Foil Collectible Card
    // =========================================================================
    const holoGroup = new THREE.Group();

    // Crystal-clear acrylic grading slab case
    const slabMat = new THREE.MeshPhysicalMaterial({
      color: '#f4f7ff',
      roughness: 0.06,
      metalness: 0.02,
      transmission: 0.86,
      transparent: true,
      opacity: 0.44,
      ior: 1.5,
      thickness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    const slabFrameGroup = new THREE.Group();
    const slabBack = new THREE.Mesh(new THREE.BoxGeometry(2.68, 3.88, 0.04), slabMat);
    slabBack.position.z = -0.095;
    slabBack.castShadow = true;
    slabFrameGroup.add(slabBack);

    // Perimeter clear acrylic bevel rails
    const addSlabRail = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), slabMat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      slabFrameGroup.add(mesh);
    };
    addSlabRail(0.14, 3.88, 0.22, -1.27, 0, 0);
    addSlabRail(0.14, 3.88, 0.22, 1.27, 0, 0);
    addSlabRail(2.68, 0.14, 0.22, 0, -1.87, 0);
    addSlabRail(2.68, 0.14, 0.22, 0, 1.87, 0);

    // Top GEM MT 10 grading header plaque
    const holoSlabHeaderMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.35,
      metalness: 0.08,
    });
    const slabHeaderMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.5, 0.06),
      holoSlabHeaderMat
    );
    slabHeaderMesh.position.set(0, 1.5, 0.01);
    slabFrameGroup.add(slabHeaderMesh);

    holoGroup.add(slabFrameGroup);

    // Collectible Holographic Foil Card inside slab (slides out with discSlide)
    const holoCardGroup = new THREE.Group();
    const holoCardFrontMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.22,
      roughnessMap: this.holoPrismRoughTex,
      metalness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.92,
      iridescenceIOR: 1.42,
      iridescenceThicknessRange: [140, 760],
    });
    const holoCardEdgeMat = new THREE.MeshPhysicalMaterial({
      color: '#d8dbe8',
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.9,
      iridescence: 0.85,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [180, 680],
    });

    const cardGeo = new THREE.BoxGeometry(2.26, 3.12, 0.055);
    const cardMesh = new THREE.Mesh(cardGeo, [
      holoCardEdgeMat,
      holoCardEdgeMat,
      holoCardEdgeMat,
      holoCardEdgeMat,
      holoCardFrontMat,
      holoCardEdgeMat,
    ]);
    cardMesh.position.set(0, -0.24, 0.02);
    cardMesh.castShadow = true;
    cardMesh.receiveShadow = true;
    holoCardGroup.add(cardMesh);

    holoGroup.add(holoCardGroup);
    root.add(holoGroup);

    // =========================================================================
    // MODEL 4: Minimalist 3D Designer Product Packaging Box
    // =========================================================================
    const boxGroup = new THREE.Group();

    const boxInnerTrayMat = new THREE.MeshStandardMaterial({
      color: '#1b1b24',
      roughness: 0.58,
      metalness: 0.12,
    });
    // Satin inner drawer body revealed as telescopic lid rises
    const innerBox = new THREE.Mesh(new THREE.BoxGeometry(2.26, 3.06, 0.94), boxInnerTrayMat);
    innerBox.position.set(0, -0.06, 0);
    innerBox.castShadow = true;
    innerBox.receiveShadow = true;
    boxGroup.add(innerBox);

    const boxLidGroup = new THREE.Group();
    const boxFrontMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      iridescence: 0.25,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [140, 520],
    });
    const boxBackMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.45,
      metalness: 0.05,
    });
    const boxSpineMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.42,
      metalness: 0.06,
    });
    const boxSideMat = new THREE.MeshStandardMaterial({
      color: '#1a1a22',
      roughness: 0.46,
      metalness: 0.08,
    });
    const boxTrimMat = new THREE.MeshPhysicalMaterial({
      color: '#d4a644',
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.95,
      iridescence: 0.4,
    });

    const outerLid = new THREE.Mesh(new THREE.BoxGeometry(2.44, 3.24, 1.06), [
      boxSideMat,
      boxSpineMat,
      boxSideMat,
      boxSideMat,
      boxFrontMat,
      boxBackMat,
    ]);
    outerLid.castShadow = true;
    outerLid.receiveShadow = true;
    boxLidGroup.add(outerLid);

    // Metallic foil emboss trim collar near bottom & top edges
    const foilBandBottom = new THREE.Mesh(
      new THREE.BoxGeometry(2.465, 0.065, 1.085),
      boxTrimMat
    );
    foilBandBottom.position.y = -1.46;
    boxLidGroup.add(foilBandBottom);

    const foilBandTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.465, 0.045, 1.085),
      boxTrimMat
    );
    foilBandTop.position.y = 1.54;
    boxLidGroup.add(foilBandTop);

    boxGroup.add(boxLidGroup);
    root.add(boxGroup);

    return {
      root,
      vinylGroup,
      vinylDiscPivot,
      vinylDiscMaterial,
      vinylLabelMaterial,
      vinylSleeveFrontMat,
      vinylSleeveBackMat,
      vinylSleeveSpineMat,
      cassetteGroup,
      cassetteBodyGroup,
      cassetteShellMaterial,
      cassetteLabelMaterial,
      cassetteLeftReel,
      cassetteRightReel,
      holoGroup,
      holoCardGroup,
      holoCardFrontMat,
      holoCardEdgeMat,
      holoSlabHeaderMat,
      boxGroup,
      boxLidGroup,
      boxFrontMat,
      boxBackMat,
      boxSpineMat,
      boxTrimMat,
      boxInnerTrayMat,
    };
  }

  /**
   * Loads a custom image DataURL or renders the active built-in artwork preset and rebuilds
   * all model textures cleanly without memory leaks.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public setState(nextState: StudioState, snapCamera = false): void {
    const prev = this.state;
    const artworkChanged =
      prev.artworkPresetId !== nextState.artworkPresetId ||
      prev.customArtworkUrl !== nextState.customArtworkUrl;
    const metadataChanged =
      prev.metadata.artistName !== nextState.metadata.artistName ||
      prev.metadata.albumTitle !== nextState.metadata.albumTitle ||
      prev.metadata.catalogNumber !== nextState.metadata.catalogNumber ||
      prev.metadata.spineLabel !== nextState.metadata.spineLabel;
    const vinylColorChanged = prev.vinylColor !== nextState.vinylColor;
    const cameraPresetChanged =
      prev.cameraPreset !== nextState.cameraPreset ||
      prev.params.cameraTilt !== nextState.params.cameraTilt;

    this.state = {
      ...nextState,
      params: clampStudioParams(nextState.params),
    };

    if (cameraPresetChanged || snapCamera) {
      const pose = getCameraPoseForPreset(
        this.state.cameraPreset,
        this.state.params.cameraTilt
      );
      this.targetSpherical = { ...pose };
      if (snapCamera) {
        this.currentSpherical = { ...pose };
      }
    }

    if (artworkChanged) {
      if (nextState.customArtworkUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (this.disposed) return;
          this.activeArtworkSource = img;
          this.syncTexturesAndMaterials();
        };
        img.src = nextState.customArtworkUrl;
      } else {
        this.activeArtworkSource = renderArtworkPresetToCanvas(
          nextState.artworkPresetId,
          1024
        );
        this.syncTexturesAndMaterials();
      }
    } else if (metadataChanged || vinylColorChanged) {
      this.syncTexturesAndMaterials();
    }

    this.applyStateToScene(false);
  }

  /**
   * Immediately animates the camera back to the currently active camera preset.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public resetCameraToPreset(): void {
    const pose = getCameraPoseForPreset(
      this.state.cameraPreset,
      this.state.params.cameraTilt
    );
    this.targetSpherical = { ...pose };
  }

  /**
   * Re-generates all dynamic CanvasTextures (cover art, center vinyl label, splatter/marble map,
   * back sleeve, spine, cassette J-card, holographic card front, slab plaque) and disposes old maps.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private syncTexturesAndMaterials(): void {
    const prevOwned = this.ownedTextures;
    this.ownedTextures = [];

    const makeTex = (source: HTMLCanvasElement | CanvasImageSource, srgb = true): THREE.Texture => {
      const tex =
        source instanceof HTMLCanvasElement
          ? new THREE.CanvasTexture(source)
          : new THREE.Texture(source as HTMLImageElement);
      tex.needsUpdate = true;
      tex.anisotropy = 8;
      if (srgb) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      this.ownedTextures.push(tex);
      return tex;
    };

    const vinylSpec = getVinylColorSpec(this.state.vinylColor);

    // Square cover art canvas (handles non-square uploaded images via center-crop)
    const squareCover = document.createElement('canvas');
    squareCover.width = 1024;
    squareCover.height = 1024;
    const sCtx = squareCover.getContext('2d');
    if (sCtx) {
      const srcW =
        this.activeArtworkSource instanceof HTMLImageElement
          ? this.activeArtworkSource.naturalWidth || 1024
          : (this.activeArtworkSource as HTMLCanvasElement).width || 1024;
      const srcH =
        this.activeArtworkSource instanceof HTMLImageElement
          ? this.activeArtworkSource.naturalHeight || 1024
          : (this.activeArtworkSource as HTMLCanvasElement).height || 1024;
      const crop = Math.min(srcW, srcH);
      const sx = (srcW - crop) / 2;
      const sy = (srcH - crop) / 2;
      sCtx.drawImage(this.activeArtworkSource, sx, sy, crop, crop, 0, 0, 1024, 1024);
    }

    const coverTex = makeTex(squareCover, true);
    const backTex = makeTex(createBackSleeveCanvas(this.state.metadata, 1024), true);
    const spineTex = makeTex(createSpineCanvas(this.state.metadata), true);
    const labelTex = makeTex(
      createVinylLabelCanvas(this.state.metadata, vinylSpec, 1024),
      true
    );
    const cassetteLabelTex = makeTex(
      createCassetteLabelCanvas(squareCover, this.state.metadata),
      true
    );
    const holoFrontTex = makeTex(
      createHoloCardFrontCanvas(squareCover, this.state.metadata, vinylSpec.swatchHex),
      true
    );
    const slabHeaderTex = makeTex(createSlabHeaderCanvas(this.state.metadata), true);

    // Apply vinyl disc color & optional procedural splatter/marble pattern
    this.applyVinylFinish(vinylSpec, makeTex);

    // Vinyl LP materials
    this.models.vinylSleeveFrontMat.map = coverTex;
    this.models.vinylSleeveFrontMat.needsUpdate = true;
    this.models.vinylSleeveBackMat.map = backTex;
    this.models.vinylSleeveBackMat.needsUpdate = true;
    this.models.vinylSleeveSpineMat.map = spineTex;
    this.models.vinylSleeveSpineMat.needsUpdate = true;
    this.models.vinylLabelMaterial.map = labelTex;
    this.models.vinylLabelMaterial.needsUpdate = true;

    // Cassette materials
    this.models.cassetteLabelMaterial.map = cassetteLabelTex;
    this.models.cassetteLabelMaterial.needsUpdate = true;
    this.models.cassetteShellMaterial.color.set(
      vinylSpec.id === 'obsidian' ? '#585d70' : vinylSpec.swatchHex
    );
    this.models.cassetteShellMaterial.needsUpdate = true;

    // Holo Card materials
    this.models.holoCardFrontMat.map = holoFrontTex;
    this.models.holoCardFrontMat.needsUpdate = true;
    this.models.holoCardEdgeMat.color.set(
      vinylSpec.id === 'gold-foil' ? '#e7c268' : '#d9dce8'
    );
    this.models.holoSlabHeaderMat.map = slabHeaderTex;
    this.models.holoSlabHeaderMat.needsUpdate = true;

    // Product Box materials
    this.models.boxFrontMat.map = coverTex;
    this.models.boxFrontMat.needsUpdate = true;
    this.models.boxBackMat.map = backTex;
    this.models.boxBackMat.needsUpdate = true;
    this.models.boxSpineMat.map = spineTex;
    this.models.boxSpineMat.needsUpdate = true;
    this.models.boxTrimMat.color.set(
      vinylSpec.id === 'obsidian' ? '#d4a644' : vinylSpec.swatchHex
    );
    this.models.boxInnerTrayMat.color.set(
      vinylSpec.id === 'mint-pastel' || vinylSpec.id === 'marble' ? '#2c2f3b' : '#181822'
    );

    // Dispose superseded textures safely after materials bind new ones
    for (const tex of prevOwned) {
      tex.dispose();
    }
  }

  /**
   * Configures PBR properties and procedural pattern textures for the chosen VinylColorSpec.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private applyVinylFinish(
    spec: VinylColorSpec,
    makeTex: (source: HTMLCanvasElement, srgb?: boolean) => THREE.Texture
  ): void {
    const mat = this.models.vinylDiscMaterial;
    const patternCanvas = createVinylPatternCanvas(spec, 1024);

    if (patternCanvas) {
      mat.map = makeTex(patternCanvas, true);
      mat.color.set('#ffffff');
    } else {
      mat.map = null;
      mat.color.set(spec.baseHex);
    }

    mat.emissive.set(spec.emissiveHex);
    mat.roughness = spec.roughness;
    mat.metalness = spec.metalness;
    mat.transmission = spec.transmission;
    mat.opacity = spec.opacity;
    mat.needsUpdate = true;
  }

  /**
   * Applies lighting rig, backdrop visibility, model visibility, optics sliders, and slide layout.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private applyStateToScene(immediate: boolean): void {
    const { model, backdrop, params } = this.state;

    // Toggle visible 3D mockup model
    const show = (id: MockupModelId) => model === id;
    this.models.vinylGroup.visible = show('vinyl-lp');
    this.models.cassetteGroup.visible = show('cassette');
    this.models.holoGroup.visible = show('holo-card');
    this.models.boxGroup.visible = show('product-box');

    // Update backdrop lighting and clear alpha
    this.applyBackdrop(backdrop);

    // Update renderer exposure
    this.renderer.toneMappingExposure = params.exposure;

    // Update 3-point orbital light rig positions
    const rig = computeLightRigPositions(params.lightAngle, 7.6);
    this.keyLight.position.set(rig.key.x, rig.key.y, rig.key.z);
    this.fillLight.position.set(rig.fill.x, rig.fill.y, rig.fill.z);
    this.rimLight.position.set(rig.rim.x, rig.rim.y, rig.rim.z);

    // Update physical optics sliders (clearcoat & holographic iridescence)
    const coat = params.clearcoatGloss;
    const sheen = params.holoSheen;

    this.models.vinylDiscMaterial.clearcoat = coat;
    this.models.vinylDiscMaterial.clearcoatRoughness = clamp(0.32 - coat * 0.24, 0.05, 0.35);
    this.models.vinylDiscMaterial.iridescence = sheen;

    this.models.vinylSleeveFrontMat.clearcoat = coat * 0.55;
    this.models.vinylSleeveFrontMat.iridescence = sheen * 0.35;

    this.models.cassetteShellMaterial.clearcoat = coat;
    this.models.cassetteShellMaterial.iridescence = sheen * 0.65;

    this.models.holoCardFrontMat.clearcoat = clamp(0.4 + coat * 0.6, 0, 1);
    this.models.holoCardFrontMat.iridescence = clamp(0.35 + sheen * 0.65, 0, 1);
    this.models.holoCardEdgeMat.iridescence = clamp(0.3 + sheen * 0.7, 0, 1);

    this.models.boxFrontMat.clearcoat = coat * 0.85;
    this.models.boxFrontMat.iridescence = sheen * 0.55;
    this.models.boxTrimMat.iridescence = sheen * 0.75;

    // Immediate spatial positioning if requested (otherwise smoothed in animate loop)
    if (immediate) {
      this.applySlideTransforms(params.discSlide, 1);
    }
  }

  /**
   * Configures scene clear alpha and 3-point light colors for the selected BackdropPresetId.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private applyBackdrop(backdropId: BackdropPresetId): void {
    const spec = getBackdropSpec(backdropId);
    // Keep WebGL canvas transparent so the rich CSS studio gradient or alpha checkerboard shows cleanly
    this.scene.background = null;
    this.renderer.setClearColor(0x000000, 0);

    this.keyLight.color.set(spec.keyColor);
    this.keyLight.intensity = spec.keyIntensity;
    this.fillLight.color.set(spec.fillColor);
    this.fillLight.intensity = spec.fillIntensity;
    this.rimLight.color.set(spec.rimColor);
    this.rimLight.intensity = spec.rimIntensity;
    this.hemiLight.color.set(spec.ambientColor);
    this.hemiLight.intensity = spec.ambientIntensity;

    this.shadowPlaneMat.opacity = spec.shadowOpacity;
    this.contactGlowMat.opacity = spec.isTransparent ? 0.16 : spec.isDark ? 0.5 : 0.32;
  }

  /**
   * Smoothly interpolates the interactive slide-out geometry for whichever 3D model is active.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private applySlideTransforms(discSlide: number, lerpFactor: number): void {
    // 1. Vinyl LP slides out to the right from inside the gatefold sleeve
    const layout = computeVinylDiscLayout(discSlide, 3.14);
    const targetDiscX = -0.55 + layout.discCenterX;
    this.models.vinylDiscPivot.position.x = THREE.MathUtils.lerp(
      this.models.vinylDiscPivot.position.x,
      targetDiscX,
      lerpFactor
    );
    // Slight subtle Z shift so disc clears sleeve smoothly
    this.models.vinylGroup.position.x = THREE.MathUtils.lerp(
      this.models.vinylGroup.position.x,
      -layout.exposedFraction * 0.32,
      lerpFactor
    );

    // 2. Transparent Cassette slides smoothly out of its clear acrylic slipcase
    const targetCassetteX = -0.62 + discSlide * 1.92;
    this.models.cassetteBodyGroup.position.x = THREE.MathUtils.lerp(
      this.models.cassetteBodyGroup.position.x,
      targetCassetteX,
      lerpFactor
    );
    this.models.cassetteGroup.position.x = THREE.MathUtils.lerp(
      this.models.cassetteGroup.position.x,
      -discSlide * 0.45,
      lerpFactor
    );

    // 3. Holographic Card glides subtly upward and forward from its clear acrylic grading slab
    const targetCardY = discSlide * 0.72;
    const targetCardZ = discSlide * 0.38;
    this.models.holoCardGroup.position.y = THREE.MathUtils.lerp(
      this.models.holoCardGroup.position.y,
      targetCardY,
      lerpFactor
    );
    this.models.holoCardGroup.position.z = THREE.MathUtils.lerp(
      this.models.holoCardGroup.position.z,
      targetCardZ,
      lerpFactor
    );

    // 4. Product Box telescopic outer lid glides upward revealing satin inner tray
    const targetLidY = discSlide * 1.05;
    this.models.boxLidGroup.position.y = THREE.MathUtils.lerp(
      this.models.boxLidGroup.position.y,
      targetLidY,
      lerpFactor
    );
  }

  /**
   * Binds damped pointer drag orbit, scroll-wheel zoom, double-click reset, and ResizeObserver.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private bindEvents(): void {
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || this.isRecordingOverride) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging || this.isRecordingOverride) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      this.targetSpherical.azimuth -= dx * 0.0085;
      this.targetSpherical.polar = clamp(
        this.targetSpherical.polar - dy * 0.007,
        0.32,
        2.12
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
      this.isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (this.isRecordingOverride) return;
      e.preventDefault();
      this.targetSpherical.distance = clamp(
        this.targetSpherical.distance + e.deltaY * 0.0038,
        3.6,
        11.2
      );
    };

    const onDoubleClick = () => {
      this.resetCameraToPreset();
    };

    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointercancel', onPointerUp);
    this.canvas.addEventListener('wheel', onWheel, { passive: false });
    this.canvas.addEventListener('dblclick', onDoubleClick);

    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
      }
    });
    this.resizeObserver.observe(this.canvas);

    // Store cleanup handle on instance via closure override
    this.unbindEvents = () => {
      this.canvas.removeEventListener('pointerdown', onPointerDown);
      this.canvas.removeEventListener('pointermove', onPointerMove);
      this.canvas.removeEventListener('pointerup', onPointerUp);
      this.canvas.removeEventListener('pointercancel', onPointerUp);
      this.canvas.removeEventListener('wheel', onWheel);
      this.canvas.removeEventListener('dblclick', onDoubleClick);
      this.resizeObserver?.disconnect();
    };
  }

  private unbindEvents: () => void = () => {};

  /**
   * Main 60 FPS WebGL animation loop driving turntable spin, reel motion, damped orbit, and floats.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  private animate = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    const { params } = this.state;

    // Spin vinyl LP disc & cassette reels smoothly
    const angularDelta = params.spinSpeed * 1.95 * dt;
    this.models.vinylDiscPivot.rotation.z -= angularDelta;
    this.models.cassetteLeftReel.rotation.z -= angularDelta * 1.35;
    this.models.cassetteRightReel.rotation.z -= angularDelta * 1.75;

    // Gentle museum-grade floating breath for active showcase subject
    const floatY = Math.sin(now * 0.00135) * 0.045;
    this.models.root.position.y = floatY;

    // Smooth slide-out animation for whichever model is active
    this.applySlideTransforms(params.discSlide, Math.min(1, dt * 8.5));

    // Camera orbit update (recording sweep vs auto-turntable vs damped user orbit)
    if (this.isRecordingOverride) {
      this.currentSpherical.azimuth =
        this.recordStartAzimuth + this.recordProgress * Math.PI * 2;
    } else {
      if (params.autoTurntable && !this.isDragging) {
        this.targetSpherical.azimuth += dt * 0.55;
      }
      const damp = Math.min(1, dt * 7.5);
      this.currentSpherical.azimuth = THREE.MathUtils.lerp(
        this.currentSpherical.azimuth,
        this.targetSpherical.azimuth,
        damp
      );
      this.currentSpherical.polar = THREE.MathUtils.lerp(
        this.currentSpherical.polar,
        this.targetSpherical.polar,
        damp
      );
      this.currentSpherical.distance = THREE.MathUtils.lerp(
        this.currentSpherical.distance,
        this.targetSpherical.distance,
        damp
      );
      this.currentSpherical.targetY = THREE.MathUtils.lerp(
        this.currentSpherical.targetY,
        this.targetSpherical.targetY,
        damp
      );
    }

    const pos = sphericalToCartesian(this.currentSpherical);
    this.camera.position.set(pos.x, pos.y, pos.z);
    this.camera.lookAt(0, this.currentSpherical.targetY, 0);

    this.renderer.render(this.scene, this.camera);
  };

  /**
   * Renders a crisp high-resolution PNG (up to 4K 3840x2160) with optional true alpha transparency,
   * or composited studio backdrop color when opaque export is chosen.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public captureHighResPng(
    width = 3840,
    height = 2160,
    transparentBackground = false
  ): string {
    const prevWidth = this.canvas.clientWidth || 960;
    const prevHeight = this.canvas.clientHeight || 700;
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevAspect = this.camera.aspect;
    const prevBg = this.scene.background;

    const backdropSpec = getBackdropSpec(this.state.backdrop);
    const useAlpha = transparentBackground || backdropSpec.isTransparent;

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    if (useAlpha) {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
    } else if (backdropSpec.sceneHex) {
      this.scene.background = new THREE.Color(backdropSpec.sceneHex);
      this.renderer.setClearColor(new THREE.Color(backdropSpec.sceneHex), 1);
    }

    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.canvas.toDataURL('image/png');

    // Restore interactive viewport seamlessly
    this.scene.background = prevBg;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(prevPixelRatio);
    this.renderer.setSize(prevWidth, prevHeight, false);
    this.camera.aspect = prevAspect;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);

    return dataUrl;
  }

  /**
   * Captures a compact studio thumbnail for the Snapshot History drawer.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public captureThumbnail(width = 360, height = 270): string {
    return this.captureHighResPng(width, height, false);
  }

  /**
   * Records a seamless 360-degree turntable loop as a WebM video using canvas.captureStream
   * and MediaRecorder while reporting live progress (0 to 1).
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public async recordTurntableWebM(
    durationSec = 4,
    fps = 30,
    onProgress?: (progress: number) => void
  ): Promise<Blob> {
    if (typeof MediaRecorder === 'undefined' || !this.canvas.captureStream) {
      throw new Error('WebM video recording is not supported in this browser.');
    }

    const backdropSpec = getBackdropSpec(this.state.backdrop);
    const prevBg = this.scene.background;

    // Composite clean studio color background for crisp WebM encoding
    if (backdropSpec.sceneHex) {
      this.scene.background = new THREE.Color(backdropSpec.sceneHex);
    } else {
      this.scene.background = new THREE.Color('#ece9f3');
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

    const stream = this.canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 6_500_000,
    });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const donePromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        this.scene.background = prevBg;
        this.isRecordingOverride = false;
        this.targetSpherical.azimuth = this.recordStartAzimuth;
        this.currentSpherical.azimuth = this.recordStartAzimuth;
        onProgress?.(1);
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.onerror = () => {
        this.scene.background = prevBg;
        this.isRecordingOverride = false;
        reject(new Error('MediaRecorder encountered an encoding error.'));
      };
    });

    this.recordStartAzimuth = this.currentSpherical.azimuth;
    this.recordProgress = 0;
    this.isRecordingOverride = true;
    recorder.start(120);

    const startMs = performance.now();
    const totalMs = durationSec * 1000;

    const tickProgress = () => {
      const elapsed = performance.now() - startMs;
      const t = Math.min(1, elapsed / totalMs);
      this.recordProgress = t;
      onProgress?.(t);
      if (t < 1 && !this.disposed) {
        requestAnimationFrame(tickProgress);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    };
    requestAnimationFrame(tickProgress);

    return donePromise;
  }

  /**
   * Disposes all WebGL geometries, materials, textures, PMREM targets, and DOM event listeners.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.unbindEvents();

    for (const tex of this.ownedTextures) {
      tex.dispose();
    }
    this.grooveBumpTex.dispose();
    this.grooveRoughTex.dispose();
    this.holoPrismRoughTex.dispose();
    this.envRenderTarget.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
  }
}
