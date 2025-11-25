const { getMailbox, deleteMail, markMailAsRead } = require('../data/economy');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
  name: 'mailbox',
  aliases: ['mail-inbox', 'inbox', 'cartas', 'emails'],
  description: 'Vê suas mensagens no Money Mail',
  
  execute: async (message, args) => {
    const mailbox = getMailbox(message.author.id);

    if (mailbox.length === 0) {
      const embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('📭 Sua Caixa de Entrada está vazia')
        .setDescription('Você não tem nenhuma mensagem no Money Mail')
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setTimestamp();
      return message.channel.send({ embeds: [embed] });
    }

    // Mostrar lista de mails
    const unreadCount = mailbox.filter(m => !m.read).length;
    
    const embed = new EmbedBuilder()
      .setColor(0x00AEFF)
      .setTitle('📧 Money Mail - Caixa de Entrada')
      .setDescription(`Você tem **${mailbox.length}** mensagens (${unreadCount} não lidas)`)
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .setTimestamp();

    // Adicionar campo com lista de mails
    let mailList = '';
    mailbox.forEach((mail, index) => {
      const unreadIndicator = mail.read ? '✅' : '🔴';
      const amountIndicator = mail.amount > 0 ? ` (+${mail.amount}💰)` : '';
      const date = new Date(mail.timestamp).toLocaleString('pt-BR');
      mailList += `${unreadIndicator} **${index + 1}.** De: ${mail.fromUsername}${amountIndicator}\n   ${date}\n`;
    });

    embed.addFields({ name: '📬 Mensagens', value: mailList || 'Nenhuma mensagem' });

    // Botões para navegar
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('mailbox_select')
      .setPlaceholder('Selecione uma mensagem para ler...')
      .setMaxValues(1);

    mailbox.forEach((mail, index) => {
      const unreadIndicator = mail.read ? '✅' : '🔴';
      const amountText = mail.amount > 0 ? ` (+${mail.amount} moedas)` : '';
      selectMenu.addOptions({
        label: `${unreadIndicator} De: ${mail.fromUsername}${amountText}`,
        value: `mail_${mail.id}`,
        description: `De ${mail.fromUsername}`,
        emoji: '📧'
      });
    });

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const response = await message.channel.send({ embeds: [embed], components: [row] });

    // Coletor para interações do select menu
    const collector = response.createMessageComponentCollector({ time: 60000 });

    collector.on('collect', async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({ content: '❌ Você não pode interagir com este menu!', ephemeral: true });
      }

      if (interaction.isStringSelectMenu()) {
        const selectedMailId = parseInt(interaction.values[0].split('_')[1]);
        const selectedMail = mailbox.find(m => m.id === selectedMailId);

        if (!selectedMail) {
          return interaction.reply({ content: '❌ Mensagem não encontrada!', ephemeral: true });
        }

        // Marcar como lido
        markMailAsRead(message.author.id, selectedMailId);

        const mailEmbed = new EmbedBuilder()
          .setColor(0x00AEFF)
          .setTitle('📧 Money Mail')
          .setDescription(selectedMail.message || '*(Sem mensagem)*')
          .addFields(
            { name: '👤 De', value: selectedMail.fromUsername, inline: true },
            { name: '💰 Moedas', value: `${selectedMail.amount} moedas`, inline: true },
            { name: '📅 Data', value: new Date(selectedMail.timestamp).toLocaleString('pt-BR'), inline: false }
          )
          .setThumbnail('https://cdn-icons-png.flaticon.com/512/126/126472.png')
          .setTimestamp();

        const deleteButton = new ButtonBuilder()
          .setCustomId(`delete_mail_${selectedMailId}`)
          .setLabel('🗑️ Deletar')
          .setStyle('Danger');

        const closeButton = new ButtonBuilder()
          .setCustomId('close_mail')
          .setLabel('✖️ Fechar')
          .setStyle('Secondary');

        const buttonRow = new ActionRowBuilder().addComponents(deleteButton, closeButton);

        const mailResponse = await interaction.reply({ embeds: [mailEmbed], components: [buttonRow], ephemeral: true });

        const buttonCollector = mailResponse.createMessageComponentCollector({ time: 30000 });

        buttonCollector.on('collect', async (btnInteraction) => {
          if (btnInteraction.user.id !== message.author.id) {
            return btnInteraction.reply({ content: '❌ Você não pode interagir com este botão!', ephemeral: true });
          }

          if (btnInteraction.customId === `delete_mail_${selectedMailId}`) {
            deleteMail(message.author.id, selectedMailId);
            await btnInteraction.reply({ content: '✅ Mensagem deletada!', ephemeral: true });
            buttonCollector.stop();
          } else if (btnInteraction.customId === 'close_mail') {
            await btnInteraction.reply({ content: '✅ Fechado', ephemeral: true });
            buttonCollector.stop();
          }
        });
      }
    });

    collector.on('end', () => {
      row.components[0].setDisabled(true);
      response.edit({ components: [row] }).catch(() => {});
    });
  }
};
