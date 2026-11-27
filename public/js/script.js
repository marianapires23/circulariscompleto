const API_BASE_URL = "https://circulariscompleto.onrender.com";

document.addEventListener('DOMContentLoaded', async () => {
  // Substitua pelo ID do usuário logado (ex: vindo de um Token JWT ou Session)
  const idUsuario = 1;

  try {
    const response = await fetch(`${API_BASE_URL}/api/perfil/${idUsuario}`);
    if (!response.ok) throw new Error('Falha ao carregar perfil');

    const dados = await response.json();

    // Preenche os campos do formulário com os dados vindos do Neon
    document.getElementById('cnpj').value = dados.cnpj || '';
    document.getElementById('telefone').value = dados.telefone || '';
    document.getElementById('descricao').value = dados.descricao || '';
  } catch (error) {
    console.error('Erro:', error);
  }
});