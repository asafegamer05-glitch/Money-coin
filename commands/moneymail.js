const { getUserCoins, sendMail } = require('../data/economy');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'moneymail',
  aliases: ['mail', 'enviarmail', 'email'],
  description: 'Envia uma mensagem/moeda via Money Mail',
  
  execute: async (message, args) => {
    const targetUser = message.mentions.users.first();
    const amount = parseInt(args[1]);
    const messageContent = args.slice(2).join(' ') || 'Sem mensagem';

    if (!targetUser) {
      return message.reply('❌ Mencione alguém para enviar Money Mail!');
    }

    if (targetUser.id === message.author.id) {
      return message.reply('❌ Você não pode enviar Mail para si mesmo!');
    }

    if (targetUser.bot) {
      return message.reply('❌ Você não pode enviar Mail para bots!');
    }

    if (!amount || isNaN(amount) || amount < 0) {
      return message.reply('❌ Especifique uma quantidade válida de moedas (pode ser 0)!');
    }

    if (amount > 0) {
      const senderCoins = getUserCoins(message.author.id);
      if (senderCoins < amount) {
        return message.reply(`❌ Você não tem moedas suficientes! (Você tem: ${senderCoins} moedas)`);
      }
    }

    try {
      // Enviar o mail
      sendMail(message.author.id, message.author.username, targetUser.id, amount, messageContent);

      // Se tiver moedas, descontar
      if (amount > 0) {
        const { removeCoins } = require('../data/economy');
        removeCoins(message.author.id, amount);
      }

      const embed = new EmbedBuilder()
        .setColor(0x00AEFF)
        .setTitle('📧 Money Mail Enviado!')
        .setDescription(`Sua mensagem foi enviada para ${targetUser.username}`)
        .addFields(
          { name: '👤 Destinatário', value: targetUser.username, inline: true },
          { name: '💰 Moedas Enviadas', value: `${amount} moedas`, inline: true },
          { name: '📝 Mensagem', value: messageContent, inline: false }
        )
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Erro ao enviar Money Mail:', error);
      message.reply('❌ Erro ao enviar Money Mail!');
    }
  }
};
