// home.js (ou o arquivo de script da sua página inicial)

document.addEventListener('DOMContentLoaded', () => {
    // 1. Seleciona todos os slides
    const slides = document.querySelectorAll('.hero-slide');
    let currentSlide = 0;
    const intervalTime = 5000; // Tempo em milissegundos (5 segundos)

    // Função para mostrar o slide atual
    function showSlide(index) {
        // Remove a classe 'active' de todos os slides
        slides.forEach(slide => {
            slide.classList.remove('active');
        });

        // Adiciona a classe 'active' ao slide desejado
        slides[index].classList.add('active');
    }

    // Função para avançar para o próximo slide
    function nextSlide() {
        // Incrementa o slide, e volta para 0 se for o último
        currentSlide = (currentSlide + 1) % slides.length; 
        showSlide(currentSlide);
    }

    // Inicia o carrossel: Mostra o primeiro slide e define o intervalo
    if (slides.length > 0) {
        // Inicializa o carrossel no primeiro slide
        showSlide(currentSlide); 
        
        // Define o intervalo de troca automática
        setInterval(nextSlide, intervalTime);
    }
});