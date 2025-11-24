const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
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
      
      // Criar select menu
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('cassino_category')
        .setPlaceholder('Escolha uma categoria...')
        .addOptions(
          { label: '🏆 Top Fortunas', value: 'top', emoji: '🏆' },
          { label: '📊 Estatísticas', value: 'stats', emoji: '📊' },
          { label: '🎮 Status dos Jogos', value: 'games', emoji: '🎮' }
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      const embed = new EmbedBuilder()
        .setTitle('🎰 CASSINO DASHBOARD 🎰')
        .setColor(0xFFD700)
        .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
        .setDescription('Informações gerenciais do cassino Money Coin Bot\n\nEscolha uma categoria abaixo!')
        .setFooter({
          text: `Money Coin Bot | Dashboard Privado`,
          iconURL: client.user.displayAvatarURL()
        })
        .setTimestamp();

      message.reply({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error('Erro no cassino dashboard:', error);
      message.reply('❌ Erro ao gerar o dashboard!');
    }
  },

  handleInteraction(interaction) {
    if (!interaction.isStringSelectMenu()) return;

    if (interaction.customId === 'cassino_category') {
      // Verificar se é o dono
      if (interaction.user.id !== OWNER_ID) {
        return interaction.reply({ content: '❌ Apenas o dono pode usar isto!', ephemeral: true });
      }

      const category = interaction.values[0];
      const client = interaction.client;
      const economyData = readEconomyData();

      let embed;

      if (category === 'top') {
        // Top 3
        const ranking = Object.entries(economyData)
          .map(([id, coins]) => ({ id, coins: coins || 0 }))
          .sort((a, b) => b.coins - a.coins)
          .slice(0, 3);

        let top3Text = '';
        const medals = ['🥇', '🥈', '🥉'];

        if (ranking.length === 0) {
          top3Text = 'Sem dados ainda';
        } else {
          for (let i = 0; i < ranking.length; i++) {
            const user = ranking[i];
            try {
              const discordUser = client.users.cache.get(user.id);
              const username = discordUser?.username || `User ${user.id.slice(0, 6)}`;
              top3Text += `${medals[i]} **${username}** - \`${user.coins.toLocaleString()} moedas\`\n`;
            } catch (e) {
              top3Text += `${medals[i]} Unknown - \`${user.coins.toLocaleString()} moedas\`\n`;
            }
          }
        }

        embed = new EmbedBuilder()
          .setTitle('🏆 TOP 3 MAIORES FORTUNAS')
          .setColor(0xFFD700)
          .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
          .setDescription(top3Text)
          .setFooter({ text: 'Money Coin Bot | Dashboard' });
      } else if (category === 'stats') {
        // Estatísticas globais
        const serverCount = client.guilds.cache.size;
        let totalMembers = 0;
        client.guilds.cache.forEach(guild => {
          totalMembers += guild.memberCount;
        });

        embed = new EmbedBuilder()
          .setTitle('📊 ESTATÍSTICAS GLOBAIS')
          .setColor(0x3498db)
          .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
          .addFields(
            { name: '🖥️ Servidores', value: `**${serverCount}**`, inline: true },
            { name: '👥 Membros Totais', value: `**${totalMembers.toLocaleString()}**`, inline: true },
            { name: '💾 Usuários com Moedas', value: `**${Object.keys(economyData).length}**`, inline: true }
          )
          .setFooter({ text: 'Money Coin Bot | Dashboard' });
      } else if (category === 'games') {
        // Status dos jogos
        embed = new EmbedBuilder()
          .setTitle('🎮 STATUS DOS JOGOS')
          .setColor(0x00FF00)
          .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
          .addFields(
            {
              name: '✅ GAMES EM META (Hype)',
              value: 
                `🎰 **Slot Machine** - Jogo clássico de cassino\n` +
                `🪙 **Coinflip** - Cara ou coroa simples`,
              inline: false
            },
            {
              name: '⚠️ GAMES EM BETA',
              value: 
                `🃏 **Blackjack** - Em testes e ajustes\n` +
                `🎲 **Wager** - Em desenvolvimento`,
              inline: false
            },
            {
              name: '📈 OUTROS GAMES',
              value: 
                `🎡 **Roleta** - Vermelho, preto ou verde\n` +
                `🃏 **Blackjack Bot** - Modo contra bot\n` +
                `🃏 **Blackjack PvP** - Modo multijogador`,
              inline: false
            }
          )
          .setFooter({ text: 'Money Coin Bot | Dashboard' });
      }

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('cassino_category')
        .setPlaceholder('Escolha outra categoria...')
        .addOptions(
          { label: '🏆 Top Fortunas', value: 'top', emoji: '🏆' },
          { label: '📊 Estatísticas', value: 'stats', emoji: '📊' },
          { label: '🎮 Status dos Jogos', value: 'games', emoji: '🎮' }
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      interaction.update({ embeds: [embed], components: [row] });
    }
  }
};