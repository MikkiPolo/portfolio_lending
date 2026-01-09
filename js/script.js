document.addEventListener('DOMContentLoaded', () => {
    
    // 1. ИНИЦИАЛИЗАЦИЯ ИКОНОК
    lucide.createIcons();

    // 2. КОНФИГУРАЦИЯ
    const N8N_WEBHOOK_URL = 'https://lipolo.ru/webhook/chat_lending';

    // 3. АНИМАЦИЯ ФОНА "НЕЙРОСЕТЬ (СИМБИОЗ)"
    const canvas = document.getElementById('network-bg');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width, height, particles;
        const properties = { particleCount: 70, lineLength: 150, particleSpeed: 0.4 };
        
        const resize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', resize);
        resize();

        class Particle {
            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * properties.particleSpeed;
                this.vy = (Math.random() - 0.5) * properties.particleSpeed;
                this.isAI = Math.random() > 0.85; 
                this.color = this.isAI ? 'rgba(245, 158, 11, 0.8)' : 'rgba(59, 130, 246, 0.3)';
                this.size = this.isAI ? 2.5 : 1.5;
            }
            update() {
                this.x += this.vx; this.y += this.vy;
                if (this.x < 0 || this.x > width) this.vx *= -1;
                if (this.y < 0 || this.y > height) this.vy *= -1;
            }
            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }
        }

        const initParticles = () => {
            particles = [];
            for (let i = 0; i < properties.particleCount; i++) {
                particles.push(new Particle());
            }
        };

        const drawLines = () => {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dist = Math.sqrt(Math.pow(particles[i].x - particles[j].x, 2) + Math.pow(particles[i].y - particles[j].y, 2));
                    if (dist < properties.lineLength) {
                        const opacity = 1 - (dist / properties.lineLength);
                        ctx.lineWidth = 0.5;
                        ctx.strokeStyle = (particles[i].isAI || particles[j].isAI) ? `rgba(245, 158, 11, ${opacity * 0.3})` : `rgba(59, 130, 246, ${opacity * 0.2})`;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            }
        };

        const animate = () => {
            ctx.clearRect(0, 0, width, height);
            for (let i in particles) {
                particles[i].update();
                particles[i].draw();
            }
            drawLines();
            requestAnimationFrame(animate);
        };
        
        initParticles();
        animate();
    }

    // --- 4. ИСПРАВЛЕННАЯ АНИМАЦИЯ ПОЯВЛЕНИЯ БЛОКОВ ---
    // Убираем сложный IntersectionObserver и делаем простую, надежную анимацию
    const revealElements = document.querySelectorAll('.reveal');
    revealElements.forEach((element, index) => {
        // Каждая секция будет появляться на 150 миллисекунд позже предыдущей
        setTimeout(() => {
            element.classList.add('visible');
        }, index * 150);
    });
    
    // --- 5. АВТОВОСПРОИЗВЕДЕНИЕ ВИДЕО (ДЕСКТОП + МОБИЛЬНЫЕ) ---
    const projectVideos = document.querySelectorAll('.project-card-hover video');

    if (projectVideos.length) {
        const playVideo = (video) => video.play().catch(() => {});

        projectVideos.forEach(video => {
            video.autoplay = true;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.setAttribute('muted', '');
            video.setAttribute('playsinline', '');
            video.addEventListener('loadeddata', () => playVideo(video));
        });

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    const vid = entry.target;
                    if (entry.isIntersecting) {
                        playVideo(vid);
                    } else {
                        vid.pause();
                    }
                });
            }, { threshold: 0.35 });

            projectVideos.forEach(video => observer.observe(video));
        } else {
            projectVideos.forEach(video => playVideo(video));
        }
    }

    // --- 6. ЛОГИКА ЧАТ-БОТА ---
    // (Этот код не менялся и работает)
    const chatBtn = document.getElementById('chatBtn');
    const chatWindow = document.getElementById('chatWindow');
    const chatClose = document.getElementById('chatClose');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const typingIndicator = document.getElementById('typingIndicator');

    function toggleChat() {
        chatWindow.classList.toggle('active');
        if (chatWindow.classList.contains('active')) {
            setTimeout(() => chatInput.focus(), 300);
        }
    }

    if (chatBtn) chatBtn.addEventListener('click', toggleChat);
    if (chatClose) chatClose.addEventListener('click', toggleChat);
    if (chatInput) chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    if (sendBtn) sendBtn.addEventListener('click', sendMessage);

    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text) return;
        addMessage(text, 'user');
        chatInput.value = '';
        setInputState(true);
        try {
            const response = await fetch(N8N_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            if (!response.ok) throw new Error('Network error');
            const data = await response.json();
            const botReply = data.output || data.message || data.text || JSON.stringify(data);
            addMessage(botReply, 'bot');
        } catch (error) {
            console.error(error);
            addMessage("Ошибка связи. Попробуйте позже.", 'bot');
        } finally {
            setInputState(false);
        }
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function linkify(text) {
        const escaped = escapeHtml(text);
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return escaped.replace(urlRegex, (url) => {
            return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
        });
    }

    function addMessage(text, sender) {
        const div = document.createElement('div');
        div.className = `message ${sender}`;
        div.innerHTML = linkify(text);
        if(chatMessages) {
            chatMessages.appendChild(div);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }

    function setInputState(isLoading) {
        if(sendBtn) sendBtn.disabled = isLoading;
        if(chatInput) chatInput.disabled = isLoading;
        if(typingIndicator) typingIndicator.style.display = isLoading ? 'block' : 'none';
        if (!isLoading && chatInput) chatInput.focus();
    }
});
