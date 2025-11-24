const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

// ID do dono
const OWNER_ID = '1257311678891163722';

// Função para ler dados
function readEconomyData() {
  const filePath = path.join(__dirname, '../data/economy.json');
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

module.exports = {
  name: 'cassinodash',
  aliases: ['cassino-dash', 'casinodash', 'cdashboard'],
  description: 'Dashboard do cassino (apenas para o dono)',
  
  async execute(message, args) {
    // Verificar se é o dono
    if (message.author.id !== OWNER_ID) {
      return message.reply('❌ Apenas o dono pode usar este comando!');
    }

    try {
      const client = message.client;
      const economyData = readEconomyData();

      // Pegar top 3
      const ranking = Object.entries(economyData)
        .map(([id, coins]) => ({ id, coins: coins || 0 }))
        .sort((a, b) => b.coins - a.coins)
        .slice(0, 3);

      // Contar servidores
      const serverCount = client.guilds.cache.size;

      // Contar membros totais
      let totalMembers = 0;
      client.guilds.cache.forEach(guild => {
        totalMembers += guild.memberCount;
      });

      // Preparar top 3
      let top3Text = '';
      const medals = ['🥇', '🥈', '🥉'];

      for (let i = 0; i < ranking.length; i++) {
        const user = ranking[i];
        try {
          const discordUser = await client.users.fetch(user.id).catch(() => null);
          const username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
          top3Text += `${medals[i]} **${username}** - \`${user.coins.toLocaleString()} moedas\`\n`;
        } catch (e) {
          top3Text += `${medals[i]} Unknown - \`${user.coins.toLocaleString()} moedas\`\n`;
        }
      }

      if (top3Text === '') {
        top3Text = 'Sem dados ainda';
      }

      const embed = new EmbedBuilder()
        .setTitle('🎰 CASSINO DASHBOARD 🎰')
        .setColor(0xFFD700)
        .setDescription('Informações gerenciais do cassino Money Coin Bot')
        .addFields(
          {
            name: '🏆 Top 3 Maiores Fortunas',
            value: top3Text,
            inline: false
          },
          {
            name: '📊 Estatísticas Globais',
            value: 
              `🖥️ **Servidores:** ${serverCount}\n` +
              `👥 **Membros Totais:** ${totalMembers.toLocaleString()}\n` +
              `💾 **Usuários com Moedas:** ${Object.keys(economyData).length}`,
            inline: false
          },
          {
            name: '🎮 Jogos em META (Hype)',
            value: 
              `✅ **Slot Machine** - Jogo clássico\n` +
              `✅ **Coinflip** - Simples e direto`,
            inline: true
          },
          {
            name: '🚀 Jogos em BETA',
            value: 
              `⚠️ **Blackjack** - Em testes\n` +
              `⚠️ **Wager** - Em desenvolvimento`,
            inline: true
          },
          {
            name: '📈 Jogos Disponíveis',
            value: 
              `🎲 **Roleta** - Funcionando\n` +
              `🎰 **Blackjack Bot** - Modo PvE\n` +
              `🎰 **Blackjack PvP** - Modo Multijogador`,
            inline: false
          }
        )
        .setFooter({
          text: `Money Coin Bot | Dashboard Privado | ${new Date().toLocaleTimeString('pt-BR')}`,
          iconURL: client.user.displayAvatarURL()
        })
        .setTimestamp();

      message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro no cassino dashboard:', error);
      message.reply('❌ Erro ao gerar o dashboard!');
    }
  }
};
