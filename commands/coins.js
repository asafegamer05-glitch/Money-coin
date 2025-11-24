const { getUserCoins } = require('../data/economy');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'coins',
  aliases: ['money', 'saldo', 'moedas','dinheiro','atm','dindin'],
  description: 'Mostra quantas moedas você tem',
  execute: (message, args) => {
    const coins = getUserCoins(message.author.id);
    
    // Criando o embed
    const embed = new EmbedBuilder()
      .setColor('#FFD700')
      .setTitle('💰 Saldo de Moedas')
      .setDescription(`${message.author.username}, você tem **${coins} moedas**!`)
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: '👤 Usuário', value: message.author.tag, inline: true },
        { name: '🆔 ID', value: message.author.id, inline: true },
        { name: '💰 Saldo', value: `${coins} moedas`, inline: true }
      )
      .setFooter({
        text: `Comando executado por ${message.author.tag}`,
        iconURL: message.author.displayAvatarURL({ dynamic: true })
      })
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  },
};