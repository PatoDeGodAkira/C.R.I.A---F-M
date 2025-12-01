// /Front-End/Login/script.js

document.addEventListener('DOMContentLoaded', () => {
    // Referências principais para o toggle e forms
    const container = document.querySelector('.container');
    const registerForm = document.getElementById('meuFormulario'); // Form de Registro
    const loginForm = document.getElementById('loginForm');       // Form de Login

    const registerBtn = document.querySelector('.register-btn');
    const loginBtn = document.querySelector('.login-btn');

    // --- Lógica de Toggle (Já Existente, Agora Unificada) ---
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
                    
                    // 🔑 CORREÇÃO CRÍTICA: Salva o token JWT após o registro
                    if (data.token) {
                        localStorage.setItem('jwt_token', data.token);
                    }

                    // O backend envia 'redirectTo: /inicio' no sucesso do registro
                    if (data.redirectTo) {
                        window.location.href = data.redirectTo; 
                    } else {
                         // Se não tiver redirectTo, vai para a página de lista de fichas
                         window.location.href = '/list.html';
                    }
                } else {
                    alert(`Erro no registro: ${data.message || 'Tente novamente.'}`);
                    console.error('Erro de registro:', data);
                }

            } catch (error) {
                console.error('Erro de rede ou servidor:', error);
                alert('Não foi possível conectar ao servidor. Verifique se o backend está rodando.');
            }
        });
    }

    // --- LÓGICA DE LOGIN ---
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
                    
                    // 🔑 CORREÇÃO CRÍTICA: Salva o token JWT após o login
                    if (data.token) {
                        localStorage.setItem('jwt_token', data.token);
                    }

                    // Sucesso no login: Redirecionar para /inicio (ou list.html)
                    window.location.href = '/list.html'; 
                } else {
                    // Erro (Ex: 401 - Email ou senha incorretos)
                    alert(`Falha no Login: ${data.message || 'Email ou senha incorretos.'}`);
                    console.error('Erro de Login:', data);
                }

            } catch (error) {
                console.error('Erro de rede ou servidor:', error);
                alert('Não foi possível conectar ao servidor.');
            }
        });
    }

});