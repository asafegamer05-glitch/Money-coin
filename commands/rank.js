const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function readEconomyData() {
  const filePath = path.join(__dirname, '../data/economy.json');
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

// Criar SVG e converter para PNG simples
function generateRankingSVG(top5Data, userRank, userCoins) {
  const width = 800;
  const height = 600;
  const lineHeight = 100;
  
  let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style="stop-color:#1a1a2e;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#0f3460;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="${width}" height="${height}" fill="url(#grad)"/>
    
    <!-- Title -->
    <rect x="50" y="20" width="700" height="60" fill="none" stroke="#FFD700" stroke-width="3" rx="5"/>
    <text x="400" y="55" font-size="40" font-weight="bold" fill="#FFD700" text-anchor="middle">🏆 TOP 5 RANKING 🏆</text>
  `;

  // Top 5 entries
  const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
  top5Data.forEach((user, idx) => {
    const y = 120 + (idx * 90);
    const bgColor = idx % 2 === 0 ? '#16213e' : '#0f3460';
    
    svg += `
    <!-- Entry ${idx + 1} -->
    <rect x="50" y="${y}" width="700" height="80" fill="${bgColor}" stroke="#FFD700" stroke-width="2" rx="5"/>
    <text x="80" y="${y + 50}" font-size="32" font-weight="bold" fill="#FFD700">${medals[idx]}</text>
    <text x="150" y="${y + 50}" font-size="24" font-weight="bold" fill="#FFFFFF">${user.username}</text>
    <text x="720" y="${y + 50}" font-size="26" font-weight="bold" fill="#FFD700" text-anchor="end">💰 ${user.score}</text>
    `;
  });

  // User position at bottom
  svg += `
    <rect x="50" y="520" width="700" height="50" fill="#0f3460" stroke="#00FF00" stroke-width="2" rx="5"/>
    <text x="400" y="550" font-size="18" font-weight="bold" fill="#00FF00" text-anchor="middle">
      📊 Você está em #${userRank}º lugar com ${userCoins.toLocaleString()} moedas
    </text>
  </svg>`;

  return svg;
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

      // Preparar dados
      const imageData = [];
      for (let i = 0; i < top5.length; i++) {
        const user = top5[i];
        try {
          const discordUser = await message.client.users.fetch(user.id).catch(() => null);
          const username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
          imageData.push({
            username: username,
            score: user.coins.toLocaleString()
          });
        } catch (e) {
          imageData.push({
            username: `User ${user.id.slice(0, 6)}`,
            score: user.coins.toLocaleString()
          });
        }
      }

      // Gerar SVG
      const svg = generateRankingSVG(imageData, userRank, userCoins);

      // Converter SVG para PNG usando um serviço online simples
      // Usar o serviço gratuito de render de SVG
      const svgBase64 = Buffer.from(svg).toString('base64');
      const encodedSvg = encodeURIComponent(svg);
      
      // Salvar SVG localmente por enquanto (mostrar como imagem)
      const tempPath = path.join('/tmp', `rank_${Date.now()}.svg`);
      fs.writeFileSync(tempPath, svg);

      // Criar embed com fallback
      const embed = new EmbedBuilder()
        .setTitle('🏆 RANKING GLOBAL DE MOEDAS 🏆')
        .setColor(0xFFD700)
        .setDescription(imageData.map((u, i) => {
          const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
          return `${medals[i]} **${u.username}** - \`${u.score} moedas\``;
        }).join('\n'))
        .addFields({
          name: '📊 Sua Posição',
          value: `Você está em **#${userRank}º lugar** com **${userCoins.toLocaleString()} moedas**!`,
          inline: false
        })
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setFooter({
          text: '💰 Ganhe moedas jogando, apostando e completando dailys!',
          iconURL: message.client.user.displayAvatarURL()
        })
        .setTimestamp();

      // Tentar enviar com attachment SVG (Discord renderiza)
      try {
        const attachment = new AttachmentBuilder(tempPath, { name: 'ranking.svg' });
        await message.reply({ 
          embeds: [embed],
          files: [attachment]
        });
      } catch (e) {
        // Se não conseguir, enviar só o embed
        await message.reply({ embeds: [embed] });
      }

      // Limpar temp
      fs.unlink(tempPath, () => {});
    } catch (error) {
      console.error('Erro no comando rank:', error);
      message.reply('❌ Erro ao gerar o ranking!');
    }
  }
};
