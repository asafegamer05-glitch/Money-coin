const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function readEconomyData() {
  const filePath = path.join(__dirname, '../data/economy.json');
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function generateRankingSVG(top5Data, userRank, userCoins) {
  const width = 800;
  const height = 600;
  
  let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style="stop-color:#1a1a2e;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#0f3460;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <rect width="${width}" height="${height}" fill="url(#grad)"/>
    
    <rect x="50" y="20" width="700" height="60" fill="none" stroke="#FFD700" stroke-width="3" rx="5"/>
    <text x="400" y="55" font-size="40" font-weight="bold" fill="#FFD700" text-anchor="middle" font-family="Arial, sans-serif">🏆 TOP 5 RANKING 🏆</text>
  `;

  const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
  top5Data.forEach((user, idx) => {
    const y = 120 + (idx * 90);
    const bgColor = idx % 2 === 0 ? '#16213e' : '#0f3460';
    
    svg += `<rect x="50" y="${y}" width="700" height="80" fill="${bgColor}" stroke="#FFD700" stroke-width="2" rx="5"/>
    <text x="80" y="${y + 50}" font-size="32" font-weight="bold" fill="#FFD700" text-anchor="start" font-family="Arial, sans-serif">${medals[idx]}</text>
    <text x="150" y="${y + 50}" font-size="24" font-weight="bold" fill="#FFFFFF" text-anchor="start" font-family="Arial, sans-serif">${user.username}</text>
    <text x="720" y="${y + 50}" font-size="26" font-weight="bold" fill="#FFD700" text-anchor="end" font-family="Arial, sans-serif">💰 ${user.score}</text>`;
  });

  svg += `<rect x="50" y="520" width="700" height="50" fill="#0f3460" stroke="#00FF00" stroke-width="2" rx="5"/>
    <text x="400" y="550" font-size="16" font-weight="bold" fill="#00FF00" text-anchor="middle" font-family="Arial, sans-serif">📊 Você está em #${userRank}º lugar com ${userCoins.toLocaleString()} moedas</text>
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

      const ranking = Object.entries(economyData)
        .filter(([id, coins]) => !id.startsWith('mailbox_'))
        .map(([id, coins]) => ({ id, coins: typeof coins === 'number' ? coins : 0 }))
        .sort((a, b) => b.coins - a.coins);

      const userRank = ranking.findIndex(u => u.id === userId) + 1;
      const userCoins = economyData[userId] || 0;
      const top5 = ranking.slice(0, 5);

      const imageData = [];
      for (let i = 0; i < top5.length; i++) {
        const user = top5[i];
        try {
          const discordUser = await message.client.users.fetch(user.id).catch(() => null);
          const username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
          imageData.push({ username, score: user.coins.toLocaleString() });
        } catch (e) {
          imageData.push({ username: `User ${user.id.slice(0, 6)}`, score: user.coins.toLocaleString() });
        }
      }

      const svg = generateRankingSVG(imageData, userRank, userCoins);
      const svgBase64 = Buffer.from(svg).toString('base64');
      const dataUrl = `data:image/svg+xml;base64,${svgBase64}`;

      const embed = new EmbedBuilder()
        .setTitle('🏆 RANKING GLOBAL DE MOEDAS 🏆')
        .setColor(0xFFD700)
        .setImage(dataUrl)
        .setDescription(`📊 Você está em **#${userRank}º lugar** com **${userCoins.toLocaleString()} moedas**!`)
        .setFooter({ text: '💰 Ganhe moedas jogando, apostando e completando dailys!' })
        .setTimestamp();

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro no comando rank:', error);
      message.reply('❌ Erro ao gerar o ranking!');
    }
  }
};
