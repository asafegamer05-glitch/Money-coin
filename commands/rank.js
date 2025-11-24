const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

// Função para ler dados
function readEconomyData() {
  const filePath = path.join(__dirname, '../data/economy.json');
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

module.exports = {
  name: 'rank',
  aliases: ['leaderboard', 'top', 'ranking'],
  description: 'Mostra o ranking global de moedas',
  
  async execute(message, args) {
    try {
      const economyData = readEconomyData();
      const userId = message.author.id;

      // Criar array com users e moedas
      const ranking = Object.entries(economyData)
        .map(([id, coins]) => ({ id, coins: coins || 0 }))
        .sort((a, b) => b.coins - a.coins);

      // Encontrar posição do usuário
      const userRank = ranking.findIndex(u => u.id === userId) + 1;
      const userCoins = economyData[userId] || 0;

      // Pegar top 5
      const top5 = ranking.slice(0, 5);

      // Criar imagem
      const canvas = createCanvas(1200, 700);
      const ctx = canvas.getContext('2d');

      // Fundo com gradiente de cassino (vermelho/dourado/preto)
      const gradient = ctx.createLinearGradient(0, 0, 0, 700);
      gradient.addColorStop(0, '#1a0000');
      gradient.addColorStop(0.5, '#330000');
      gradient.addColorStop(1, '#000000');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1200, 700);

      // Borda dourada
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 5;
      ctx.strokeRect(5, 5, 1190, 690);

      // Título
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 60px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('🏆 RANKING GLOBAL 🏆', 600, 80);

      // Linha decorativa
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(100, 100);
      ctx.lineTo(1100, 100);
      ctx.stroke();

      // Desenhar top 5
      let yPos = 150;
      for (let i = 0; i < top5.length; i++) {
        const user = top5[i];
        const position = i + 1;
        const xPosAvatar = 80;
        const xPosInfo = 200;

        try {
          // Fetch user
          const discordUser = await message.client.users.fetch(user.id).catch(() => null);
          
          if (discordUser) {
            // Baixar avatar
            const avatarURL = discordUser.displayAvatarURL({ extension: 'png', size: 256 });
            const image = await loadImage(avatarURL).catch(() => null);
            
            if (image) {
              // Desenhar círculo do avatar
              ctx.fillStyle = '#FFD700';
              ctx.beginPath();
              ctx.arc(xPosAvatar + 45, yPos + 45, 48, 0, Math.PI * 2);
              ctx.fill();

              // Desenhar avatar
              ctx.save();
              ctx.beginPath();
              ctx.arc(xPosAvatar + 45, yPos + 45, 45, 0, Math.PI * 2);
              ctx.clip();
              ctx.drawImage(image, xPosAvatar, yPos, 90, 90);
              ctx.restore();
            }
          }

          // Posição medal
          ctx.fillStyle = position === 1 ? '#FFD700' : position === 2 ? '#C0C0C0' : '#CD7F32';
          ctx.font = 'bold 40px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('🥇', 45, yPos + 55);

          // Nome do usuário
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px Arial';
          ctx.textAlign = 'left';
          const name = discordUser?.username || `User ${user.id.slice(0, 6)}`;
          ctx.fillText(name.slice(0, 20), xPosInfo, yPos + 35);

          // Moedas
          ctx.fillStyle = '#FFD700';
          ctx.font = 'bold 24px Arial';
          ctx.fillText(`💰 ${user.coins.toLocaleString()} moedas`, xPosInfo, yPos + 65);

          // Linha separadora
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(60, yPos + 105);
          ctx.lineTo(1140, yPos + 105);
          ctx.stroke();

          yPos += 120;
        } catch (e) {
          console.error('Erro ao desenhar usuário:', e);
        }
      }

      // Posição do usuário
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Você está em #${userRank}º lugar com ${userCoins.toLocaleString()} moedas!`,
        600,
        680
      );

      // Salvar imagem
      const buffer = canvas.toBuffer('image/png');
      const attachment = new AttachmentBuilder(buffer, { name: 'ranking.png' });

      message.reply({ files: [attachment] });
    } catch (error) {
      console.error('Erro no comando rank:', error);
      message.reply('❌ Erro ao gerar o ranking!');
    }
  }
};
