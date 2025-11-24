const { getUserCoins } = require('../data/economy');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'coins',
  aliases: ['money', 'saldo', 'moedas','dinheiro','atm','dindin'],
  description: 'Mostra quantas moedas você tem',
  execute: (message, args) => {
    // Verificar se há menção
    const targetUser = message.mentions.users.first() || message.author;
    const coins = getUserCoins(targetUser.id);
    
    // Criando o embed
    const embed = new EmbedBuilder()
      .setColor('#FFD700')
      .setTitle('💰 Saldo de Moedas')
      .setDescription(`${targetUser.username} tem **${coins} moedas**!`)
      .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: '👤 Usuário', value: targetUser.tag, inline: true },
        { name: '🆔 ID', value: targetUser.id, inline: true },
        { name: '💰 Saldo', value: `${coins} moedas`, inline: true }
      )
      .setFooter({
        text: `Consultado por ${message.author.tag}`,
        iconURL: message.author.displayAvatarURL({ dynamic: true })
      })
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  },
};