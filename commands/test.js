const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
  name: 'test',
  aliases: ['components', 'comp'],
  description: 'Teste de componentes v2 do Discord.js v14',
  
  execute(message, args) {
    // Embed elegante SEM LINHA EM VOLTA (padrão do v14 com EmbedBuilder)
    const embed = new EmbedBuilder()
      .setTitle('🧪 Componentes V2 Discord.js v14')
      .setColor(0x9C27B0)
      .setDescription('Exemplo completo de componentes modernos! Sem linhas em volta no embed.')
      .addFields(
        { name: '🔘 Botões Coloridos', value: 'Cada botão com estilo diferente', inline: false },
        { name: '📋 Menu de Seleção', value: 'Escolha entre várias opções', inline: false },
        { name: '✨ Dicas', value: '• Botões podem ter emojis\n• Select menus mostram opções\n• Todos os componentes são interativos!', inline: false }
      )
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .setTimestamp()
      .setFooter({ text: 'Componentes v2 - Discord.js v14' });

    // Row 1: Botões com diferentes estilos
    const buttonRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('btn_primary')
          .setLabel('Azul')
          .setEmoji('🔵')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('btn_success')
          .setLabel('Verde')
          .setEmoji('🟢')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('btn_danger')
          .setLabel('Vermelho')
          .setEmoji('🔴')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('btn_secondary')
          .setLabel('Cinza')
          .setEmoji('⚪')
          .setStyle(ButtonStyle.Secondary)
      );

    // Row 2: Botão desativado + Link
    const secondButtonRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('btn_disabled')
          .setLabel('Desativado')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true),
        new ButtonBuilder()
          .setLabel('🔗 Visit Discord.js')
          .setURL('https://discord.js.org/')
          .setStyle(ButtonStyle.Link)
      );

    // Row 3: Menu de seleção
    const selectRow = new ActionRowBuilder()
      .addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('select_test')
          .setPlaceholder('📌 Escolha uma categoria...')
          .setMaxValues(1)
          .setMinValues(1)
          .addOptions(
            { label: 'Jogos', value: 'games', emoji: '🎮', description: 'Veja os jogos disponíveis' },
            { label: 'Moedas', value: 'coins', emoji: '💰', description: 'Sistema de economia' },
            { label: 'Ajuda', value: 'help', emoji: '❓', description: 'Precisa de ajuda?' },
            { label: 'Sobre', value: 'about', emoji: 'ℹ️', description: 'Informações do bot' }
          )
      );

    const response = message.reply({ 
      embeds: [embed], 
      components: [buttonRow, secondButtonRow, selectRow],
      fetchReply: true
    });

    // Coletor para botões e menu (interativo)
    response.then(msg => {
      const collector = msg.createMessageComponentCollector({ time: 60000 });

      collector.on('collect', async (interaction) => {
        // Verificar se é o mesmo usuário
        if (interaction.user.id !== message.author.id) {
          return interaction.reply({ 
            content: '❌ Você não pode usar botões de outra pessoa!', 
            ephemeral: true 
          });
        }

        if (interaction.isButton()) {
          // Resposta para botões
          const buttonId = interaction.customId;
          const responses = {
            'btn_primary': '🔵 Você clicou no botão azul!',
            'btn_success': '🟢 Você clicou no botão verde!',
            'btn_danger': '🔴 Você clicou no botão vermelho!',
            'btn_secondary': '⚪ Você clicou no botão cinza!'
          };

          await interaction.deferUpdate();
          await interaction.followUp({ 
            content: responses[buttonId] || '❌ Botão não reconhecido',
            ephemeral: true 
          });
        } 
        
        if (interaction.isStringSelectMenu()) {
          // Resposta para menu de seleção
          const selected = interaction.values[0];
          const menuResponses = {
            'games': '🎮 **Jogos Disponíveis**: Slot, Hold\'em, Blackjack, Video Poker, Roleta, Coinflip',
            'coins': '💰 **Sistema de Moedas**: Use C!give, C!steal, C!moneymail para gerenciar moedas',
            'help': '❓ **Ajuda**: Digite C!help para ver todos os comandos disponíveis',
            'about': 'ℹ️ **Sobre**: Money Coin Bot - Sistema de economia e cassino completo!'
          };

          await interaction.deferUpdate();
          await interaction.followUp({ 
            content: menuResponses[selected] || '❌ Opção não reconhecida',
            ephemeral: true 
          });
        }
      });

      collector.on('end', () => {
        // Desativar componentes após tempo expirar (opcional)
        msg.edit({ components: [] }).catch(() => {});
      });
    });
  }
};
