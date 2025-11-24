const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
  name: 'test',
  aliases: ['components', 'comp'],
  description: 'Teste de componentes v2',
  
  execute(message, args) {
    const embed = new EmbedBuilder()
      .setTitle('🧪 Teste de Componentes V2')
      .setColor(0x9C27B0)
      .setDescription('Esta é uma mensagem de teste com componentes v2 do Discord.js!')
      .addFields(
        { name: '🔘 Buttons', value: 'Clique nos botões abaixo!', inline: false },
        { name: '📋 Select Menu', value: 'Escolha uma opção no menu!', inline: false }
      );

    // Criar buttons
    const buttonRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('btn_primary')
          .setLabel('Botão Primário')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('btn_success')
          .setLabel('Botão Sucesso')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('btn_danger')
          .setLabel('Botão Perigo')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('btn_secondary')
          .setLabel('Botão Secundário')
          .setStyle(ButtonStyle.Secondary)
      );

    // Criar select menu
    const selectRow = new ActionRowBuilder()
      .addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('select_test')
          .setPlaceholder('Escolha uma opção...')
          .addOptions(
            { label: 'Opção 1', value: 'opt1', emoji: '1️⃣' },
            { label: 'Opção 2', value: 'opt2', emoji: '2️⃣' },
            { label: 'Opção 3', value: 'opt3', emoji: '3️⃣' },
            { label: 'Opção 4', value: 'opt4', emoji: '4️⃣' }
          )
      );

    message.reply({ 
      embeds: [embed], 
      components: [buttonRow, selectRow]
    });
  }
};
