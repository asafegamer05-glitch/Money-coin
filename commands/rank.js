const { EmbedBuilder } = require('discord.js');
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
  description: 'Mostra o ranking global de moedas',
  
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

      // Criar descrição do top 5 (volta para embed, Jimp é complexo demais pra Replit)
      let rankingText = '';
      const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      
      for (let i = 0; i < top5.length; i++) {
        const user = top5[i];
        try {
          const discordUser = await message.client.users.fetch(user.id).catch(() => null);
          const username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
          rankingText += `${medals[i]} **${username}** - \`${user.coins.toLocaleString()} moedas\`\n`;
        } catch (e) {
          rankingText += `${medals[i]} Unknown User - \`${user.coins.toLocaleString()} moedas\`\n`;
        }
      }

      // Criar embed visual
      const embed = new EmbedBuilder()
        .setTitle('🏆 RANKING GLOBAL DE MOEDAS 🏆')
        .setColor(0xFFD700)
        .setDescription(rankingText || 'Ninguém tem moedas ainda...')
        .addFields(
          {
            name: '📊 Sua Posição',
            value: `Você está em **#${userRank}º lugar** com **${userCoins.toLocaleString()} moedas**!`,
            inline: false
          }
        )
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setFooter({
          text: '💰 Ganhe moedas jogando, apostando e completando dailys!',
          iconURL: message.client.user.displayAvatarURL()
        })
        .setTimestamp();

      message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro no comando rank:', error);
      message.reply('❌ Erro ao gerar o ranking!');
    }
  }
};
