const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const Jimp = require('jimp');
const fs = require('fs');
const path = require('path');

function readEconomyData() {
  const filePath = path.join(__dirname, '../data/economy.json');
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

module.exports = {
  name: 'rank',
  aliases: ['leaderboard', 'top', 'ranking'],
  description: 'Mostra o ranking global com imagem do top 5',
  
  async execute(message, args) {
    try {
      const economyData = readEconomyData();
      const userId = message.author.id;

      // Criar array com users e moedas (filtrando mailbox)
      const ranking = Object.entries(economyData)
        .filter(([id, coins]) => !id.startsWith('mailbox_'))
        .map(([id, coins]) => ({ id, coins: typeof coins === 'number' ? coins : 0 }))
        .sort((a, b) => b.coins - a.coins);

      // Encontrar posição do usuário
      const userRank = ranking.findIndex(u => u.id === userId) + 1;
      const userCoins = economyData[userId] || 0;

      // Pegar top 5
      const top5 = ranking.slice(0, 5);

      // Mensagem de carregamento
      const loadingMsg = await message.reply('⏳ Gerando ranking com imagem...');

      // Criar imagem com Jimp
      const image = new Jimp({
        width: 800,
        height: 600,
        color: 0x1a1a2eff // Background azul escuro
      });

      // Adicionar cores gradiente (simulado com retângulos)
      for (let i = 0; i < 600; i++) {
        const r = Math.floor(26 + (15 - 26) * (i / 600));
        const g = Math.floor(26 + (33 - 26) * (i / 600));
        const b = Math.floor(46 + (96 - 46) * (i / 600));
        const color = (r << 24) | (g << 16) | (b << 8) | 0xff;
        
        for (let x = 0; x < 800; x++) {
          image.setPixelColor(color, x, i);
        }
      }

      // Função para desenhar texto simples
      const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      const smallFont = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);

      // Título
      image.print({
        font,
        x: 50,
        y: 20,
        text: '🏆 TOP 5 RANKING 🏆',
        maxWidth: 700
      });

      // Top 5
      const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      let yPos = 100;

      for (let i = 0; i < top5.length; i++) {
        const user = top5[i];
        
        // Fetch username
        let username = 'Unknown User';
        try {
          const discordUser = await message.client.users.fetch(user.id).catch(() => null);
          username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
        } catch (e) {
          username = `User ${user.id.slice(0, 6)}`;
        }

        // Desenhar linha
        const lineText = `${medals[i]} ${username} - 💰 ${user.coins.toLocaleString()}`;
        image.print({
          font: smallFont,
          x: 50,
          y: yPos,
          text: lineText,
          maxWidth: 700
        });

        yPos += 80;
      }

      // Sua posição no final
      const yourText = `📊 Você está em #${userRank} com ${userCoins.toLocaleString()} moedas`;
      image.print({
        font: smallFont,
        x: 50,
        y: 520,
        text: yourText,
        maxWidth: 700
      });

      // Salvar imagem
      const tempPath = path.join('/tmp', `rank_${Date.now()}.png`);
      await image.write(tempPath);

      // Criar attachment
      const attachment = new AttachmentBuilder(tempPath, { name: 'ranking.png' });

      // Editar mensagem com a imagem
      await loadingMsg.edit({ 
        content: '',
        files: [attachment] 
      });

      // Limpar arquivo temporário
      fs.unlink(tempPath, () => {});
    } catch (error) {
      console.error('Erro no comando rank:', error);
      message.reply('❌ Erro ao gerar o ranking!');
    }
  }
};
