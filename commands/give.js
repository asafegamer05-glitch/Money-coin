const { getUserCoins, addCoins, removeCoins } = require('../data/economy');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'give',
  aliases: ['dar', 'enviar'],
  description: 'Dá dinheiro para outro jogador',
  
  execute: (message, args) => {
    const targetUser = message.mentions.users.first();
    const amount = parseInt(args[1]);

    if (!targetUser) {
      return message.reply('❌ Mencione alguém para dar moedas!');
    }

    if (!amount || isNaN(amount) || amount <= 0) {
      return message.reply('❌ Especifique uma quantidade válida de moedas!');
    }

    if (targetUser.id === message.author.id) {
      return message.reply('❌ Você não pode dar moedas para si mesmo!');
    }

    if (targetUser.bot) {
      return message.reply('❌ Você não pode dar moedas para bots!');
    }

    const senderCoins = getUserCoins(message.author.id);

    if (senderCoins < amount) {
      return message.reply(`❌ Você não tem moedas suficientes! (Você tem: ${senderCoins} moedas)`);
    }

    // Fazer a transação
    removeCoins(message.author.id, amount);
    addCoins(targetUser.id, amount);

    const embed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('💸 Transferência bem-sucedida!')
      .setDescription(`${message.author.username} deu **${amount} moedas** para ${targetUser.username}!`)
      .addFields(
        { name: `👤 ${message.author.username}`, value: `Novo saldo: ${getUserCoins(message.author.id)} moedas`, inline: true },
        { name: `👤 ${targetUser.username}`, value: `Novo saldo: ${getUserCoins(targetUser.id)} moedas`, inline: true }
      )
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  }
};
