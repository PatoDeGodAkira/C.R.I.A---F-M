// /Front-End/Login/script.js

document.addEventListener('DOMContentLoaded', () => {
    // Referências principais para o toggle e forms
    const container = document.querySelector('.container');
    const registerForm = document.getElementById('meuFormulario'); // Form de Registro
    const loginForm = document.getElementById('loginForm');       // Form de Login

    const registerBtn = document.querySelector('.register-btn');
    const loginBtn = document.querySelector('.login-btn');

    // --- Lógica de Toggle (Já Existente) ---
    registerBtn.addEventListener('click', () => {
        container.classList.add('active');
    });

    loginBtn.addEventListener('click', () => {
        container.classList.remove('active');
    });


    // --- LÓGICA DE REGISTRO (CADASTRAR) ---
    if (registerForm) {
        registerForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // Impede o envio tradicional

            const nomeInput = registerForm.querySelector('input[name="username"]').value;
            const emailInput = registerForm.querySelector('input[name="email"]').value;
            const senhaInput = registerForm.querySelector('input[name="password"]').value;
            
            const userData = {
                nome: nomeInput, 
                email: emailInput,
                senha: senhaInput 
            };
            
            try {
                const response = await fetch('http://localhost:3001/api/auth/register', { 
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userData)
                });

                const data = await response.json();

                if (response.ok) {
                    console.log('Registro bem-sucedido!', data);
                    
                    // Não salvamos o token aqui, pois o usuário fará o login a seguir.
                    // Caso o login esteja na mesma página (toggle), basta remover a classe 'active'.

                    // 🎯 NOVO FLUXO: Redireciona para a tela de Login
                    alert('Cadastro realizado com sucesso! Faça login para continuar.');
                    
                    // Se a tela de login é a raiz do seu app ou a página /
                    // window.location.href = '/'; 
                    
                    // Se a tela de login for o painel dentro da mesma página (toggle):
                    container.classList.remove('active');
                    
                } else {
                    alert(`Erro no registro: ${data.error || data.message || 'Tente novamente.'}`);
                    console.error('Erro de registro:', data);
                }

            } catch (error) {
                console.error('Erro de rede ou servidor:', error);
                alert('Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
            }
        });
    }

    // --- LÓGICA DE LOGIN (Mantida para fins de contexto) ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault(); // Impede o envio tradicional

            // IMPORTANTE: Coletar os campos de EMAIL e SENHA
            const emailInput = loginForm.querySelector('input[name="email"]').value;
            const senhaInput = loginForm.querySelector('input[name="password"]').value;
            
            const loginData = {
                email: emailInput,
                senha: senhaInput 
            };
            
            try {
                const response = await fetch('http://localhost:3001/api/auth/login', { 
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(loginData)
                });

                const data = await response.json();

                if (response.ok) {
                    console.log('Login bem-sucedido!', data);
                    
                    // 1. Salvar ID do Usuário
                    const userId = data.userId || data.id; 
                    if (userId) {
                        localStorage.setItem('userId', userId);
                        console.log("UserID salvo:", userId);
                    }
                    
                    // 2. Salvar o token JWT
                    if (data.token) {
                        localStorage.setItem('jwt_token', data.token);
                    }

                    // 🎯 Login bem-sucedido: Redirecionar para /inicio
                    window.location.href = '/inicio'; 
                    
                } else {
                    // Erro (Ex: 401 - Email ou senha incorretos)
                    alert(`Falha no Login: ${data.error || data.message || 'Email ou senha incorretos.'}`);
                    console.error('Erro de Login:', data);
                }

            } catch (error) {
                console.error('Erro de rede ou servidor:', error);
                alert('Não foi possível conectar ao servidor.');
            }
        });
    }

});