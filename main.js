(function() {
    const err = document.getElementById('err');
    function showError(msg) { 
        err.textContent = msg; 
        err.style.display = 'block';
        setTimeout(() => err.style.display = 'none', 5000);
    }

    // ====== AUDIO ======
    const audio = document.getElementById('audio');
    const playBtn = document.getElementById('playBtn');
    const pickBtn = document.getElementById('pickBtn');
    const pickFile = document.getElementById('pickFile');

    playBtn.onclick = async () => {
        try {
            if (audio.paused) {
                await audio.play();
                playBtn.textContent = '⏸';
            } else {
                audio.pause();
                playBtn.textContent = '▶';
            }
        } catch (e) {
            showError('Si no suena, elige un MP3 de tu dispositivo.');
        }
    };

    pickBtn.onclick = () => pickFile.click();
    pickFile.onchange = () => {
        if (pickFile.files && pickFile.files[0]) {
            const url = URL.createObjectURL(pickFile.files[0]);
            audio.src = url;
            audio.play().then(() => playBtn.textContent = '⏸').catch(() => {});
        }
    };

    // ====== WEBGL CHECK ======
    try {
        const test = document.createElement('canvas').getContext('webgl') || document.createElement('canvas').getContext('experimental-webgl');
        if (!test) throw new Error('WebGL no disponible');
    } catch (e) {
        showError('Por favor habilita la aceleración por hardware en tu navegador.');
        return;
    }

    // ====== THREE.JS GALAXY ======
    const canvas = document.getElementById('galaxy-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 10;
    controls.maxDistance = 300;

    function setCam() {
        const w = window.innerWidth, h = window.innerHeight;
        const isMobile = w < 768 || w < h;
        camera.fov = isMobile ? 90 : 75;
        camera.position.set(0, isMobile ? 30 : 25, isMobile ? 120 : 80);
        camera.updateProjectionMatrix();
        controls.update();
    }
    setCam();
    window.addEventListener('resize', () => {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        setCam();
    });

    // ---------- Background Starfield ----------
    function makeStarTexture(size = 1024, count = 3000) {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const g = c.getContext('2d');
        const r = size / 2;
        const bg = g.createRadialGradient(r, r, r * 0.2, r, r, r);
        bg.addColorStop(0, '#050010');
        bg.addColorStop(1, '#000000');
        g.fillStyle = bg;
        g.fillRect(0, 0, size, size);

        for (let i = 0; i < count; i++) {
            const x = Math.random() * size, y = Math.random() * size;
            const b = Math.random() * 0.7 + 0.3;
            g.fillStyle = `rgba(255, 255, 255, ${b})`;
            g.beginPath();
            g.arc(x, y, Math.random() * 1.5 + 0.5, 0, Math.PI * 2);
            g.fill();
        }
        return new THREE.CanvasTexture(c);
    }

    const bgGeo = new THREE.SphereGeometry(800, 64, 64);
    const starTex = makeStarTexture();
    const bg = new THREE.Mesh(bgGeo, new THREE.MeshBasicMaterial({ map: starTex, side: THREE.BackSide }));
    scene.add(bg);

    // ---------- Galaxy Group ----------
    const galaxy = new THREE.Group();
    scene.add(galaxy);

    const phrases = ["Te Amo Jocelyn 💖", "Eres Mi Universo ✨", "Mi Reina 👑", "Para Siempre ♾", "Mi Amor Infinito", "Bella Jocelyn 🌹", "Eres Mi Luz 🌠"];
    const phraseCount = 200;
    const arms = 5, radius = 100, maxH = 25;

    function makeTextTexture(text) {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 128;
        const g = c.getContext('2d');
        g.font = '800 64px -apple-system,BlinkMacSystemFont,Segoe UI,Roboto';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = 'rgba(255, 77, 148, 0.8)'; g.shadowBlur = 20;
        g.fillStyle = '#fff';
        g.fillText(text, c.width / 2, c.height / 2);
        return new THREE.CanvasTexture(c);
    }

    // Phrases
    for (let i = 0; i < phraseCount; i++) {
        const text = phrases[i % phrases.length];
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeTextTexture(text), transparent: true, depthWrite: false }));
        const perArm = phraseCount / arms;
        const ang = (i % perArm) * (Math.PI * 2 / perArm);
        const armAng = Math.floor(i / perArm) * (Math.PI * 2 / arms);
        const dist = Math.pow(i / phraseCount, 0.7) * radius;
        const thickness = Math.pow(1 - (dist / radius), 2);
        const x = Math.cos(ang + armAng) * dist;
        const z = Math.sin(ang + armAng) * dist;
        const y = (Math.random() - 0.5) * maxH * thickness;
        spr.position.set(x, y, z);
        spr.scale.set(18, 2.5, 1);
        galaxy.add(spr);
    }

    // ---------- Image Sprites ----------
    const loader = new THREE.TextureLoader();
    const imagePaths = [
        'assets/romantic_1.png', 'assets/romantic_2.png',
        'assets/romantic_3.png', 'assets/romantic_4.png',
        'assets/romantic_5.png', 'assets/romantic_6.png'
    ];
    
    imagePaths.forEach((path, idx) => {
        loader.load(path, (tex) => {
            for(let i=0; i<3; i++) { // Repeat each image a bit
                const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9 });
                const spr = new THREE.Sprite(mat);
                const angle = Math.random() * Math.PI * 2;
                const dist = 30 + Math.random() * 60;
                spr.position.set(Math.cos(angle)*dist, (Math.random()-0.5)*15, Math.sin(angle)*dist);
                spr.scale.set(12, 12, 1);
                galaxy.add(spr);
            }
        });
    });

    // Star points
    const starCount = 10000;
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const ang = Math.random() * Math.PI * 2, dist = Math.random() * radius * 1.2;
        const y = (Math.random() - 0.5) * 40 * Math.pow(1 - Math.min(dist, radius) / radius, 1.5);
        pos[i * 3] = Math.cos(ang) * dist;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(ang) * dist;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    galaxy.add(new THREE.Points(geom, new THREE.PointsMaterial({ color: 0xffb3d9, size: 0.3, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })));

    // ---------- Center Core (The Sun of Love) ----------
    const coreR = 15;
    const coreGeo = new THREE.SphereGeometry(coreR, 64, 64);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xff4d94 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    // Photon Ring
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(coreR * 1.1, coreR * 1.5, 128),
        new THREE.MeshBasicMaterial({ color: 0xff99cc, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    // Halo
    function makeHalo(size = 512) {
        const c = document.createElement('canvas'); c.width = c.height = size;
        const g = c.getContext('2d');
        const grd = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        grd.addColorStop(0, 'rgba(255, 77, 148, 0.6)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd; g.fillRect(0,0,size,size);
        return new THREE.CanvasTexture(c);
    }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map: makeHalo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.rotation.x = Math.PI/2;
    scene.add(halo);

    // ---------- Animation Loop ----------
    function animate() {
        requestAnimationFrame(animate);
        const t = performance.now() * 0.001;
        galaxy.rotation.y = t * 0.04;
        core.rotation.y = t * 0.1;
        ring.rotation.z = t * 0.15;
        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    // ====== HEARTS FX ======
    const fx = document.getElementById('fx');
    const ctx2 = fx.getContext('2d');
    function resizeFx() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        fx.width = innerWidth * dpr;
        fx.height = innerHeight * dpr;
        fx.style.width = innerWidth + 'px';
        fx.style.height = innerHeight + 'px';
        ctx2.scale(dpr, dpr);
    }
    window.addEventListener('resize', resizeFx); resizeFx();

    const hearts = [];
    function spawnHearts(x, y) {
        for (let i = 0; i < 15; i++) {
            const a = Math.random() * Math.PI * 2;
            const v = 1 + Math.random() * 2;
            hearts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, s: 10 + Math.random() * 15 });
        }
    }

    function drawHeart(x, y, s, opacity) {
        ctx2.save();
        ctx2.translate(x, y);
        ctx2.beginPath();
        ctx2.moveTo(0, -s * 0.3);
        ctx2.bezierCurveTo(s * 0.5, -s, s * 1.5, -s * 0.1, 0, s);
        ctx2.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.5, -s, 0, -s * 0.3);
        ctx2.fillStyle = `rgba(255, 77, 148, ${opacity})`;
        ctx2.fill();
        ctx2.restore();
    }

    function loopFx() {
        ctx2.clearRect(0, 0, innerWidth, innerHeight);
        for (let i = hearts.length - 1; i >= 0; i--) {
            const h = hearts[i];
            h.x += h.vx; h.y += h.vy;
            h.vy += 0.05; // gravity
            h.life -= 0.015;
            if (h.life <= 0) { hearts.splice(i, 1); continue; }
            drawHeart(h.x, h.y, h.s, h.life);
        }
        requestAnimationFrame(loopFx);
    }
    loopFx();

    window.addEventListener('mousedown', (e) => spawnHearts(e.clientX, e.clientY));
    window.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        spawnHearts(t.clientX, t.clientY);
    });

})();
