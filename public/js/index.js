// ==========================================
// 1. ANIMAÇÃO DE PARTÍCULAS NO CANVAS
// ==========================================
const canvas = document.getElementById('particles-canvas');


if (canvas) {
    const ctx = canvas.getContext('2d');
    let particlesArray = [];


    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }


    window.addEventListener('resize', () => {
        resizeCanvas();
        init();
    });


    resizeCanvas();


    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2.5 + 1;
            this.speedX = (Math.random() - 0.3) * 0.4;
            this.speedY = (Math.random() - 0.3) * 0.4;
        }


        update() {
            this.x += this.speedX;
            this.y += this.speedY;


            if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
            if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
        }


        draw() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            ctx.fillStyle = isDark ? 'rgba(221, 235, 216, 0.6)' : 'rgba(19, 83, 55, 0.74)';


            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }


    function init() {
        particlesArray = [];
        const numberOfParticles = Math.floor((canvas.width * canvas.height) / 45000);
        for (let i = 0; i < numberOfParticles; i++) {
            particlesArray.push(new Particle());
        }
    }


    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < particlesArray.length; i++) {
            particlesArray[i].update();
            particlesArray[i].draw();
        }
        requestAnimationFrame(animate);
    }


    init();
    animate();
}


// ==========================================
// 2. INICIALIZAÇÃO DE EVENTOS DA PÁGINA (DOM)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {


    // --- ANIMAÇÃO DE SCROLL (Intersection Observer) ---
    const observadorOpcoes = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };


    const animarAoRolar = (entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('ativo');
            } else {
                entry.target.classList.remove('ativo');
            }
        });
    };


    const observador = new IntersectionObserver(animarAoRolar, observadorOpcoes);
    const elementos = document.querySelectorAll('.revelar');
    elementos.forEach(el => observador.observe(el));




    // --- NAVEGAÇÃO POR TABS ---
    const tabs = document.querySelectorAll('.tab');
    if (tabs.length > 0) {
        tabs.forEach(tab => {
            tab.addEventListener('click', function() {
                tabs.forEach(t => t.classList.remove('active'));
                this.classList.add('active');
            });
        });
    }




    // --- SISTEMA DE MODO CLARO / ESCURO ---
    const themeToggleBtn = document.getElementById("theme-toggle");
    const themeIcon = document.getElementById("theme-icon");  
    const htmlElement = document.documentElement;


  // Função para atualizar apenas o ícone
    function updateIcon(theme) {
        if (themeIcon) {
        themeIcon.textContent = theme === "dark" ? "🌙" : "☀️";
        }
    }


  // 1. Carrega o tema salvo no localStorage ou a preferência do sistema
    const savedTheme = localStorage.getItem("theme");


    if (savedTheme) {
        htmlElement.setAttribute("data-theme", savedTheme);
        updateIcon(savedTheme);
    } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const initialTheme = prefersDark ? "dark" : "light";
        htmlElement.setAttribute("data-theme", initialTheme);
        updateIcon(initialTheme);
    }


  // 2. Alterna o tema ao clicar no botão
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener("click", () => {
            const currentTheme = htmlElement.getAttribute("data-theme");
            const newTheme = currentTheme === "dark" ? "light" : "dark";


        htmlElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        updateIcon(newTheme);
        });
    }
});