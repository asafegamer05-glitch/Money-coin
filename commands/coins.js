const { getUserCoins } = require('../data/economy');
const { MessageEmbed } = require('discord.js');

module.exports = {
  name: 'coins',
  aliases: ['money', 'saldo', 'moedas','dinheiro','atm','dindin'],
  description: 'Mostra quantas moedas você tem',
  execute: (message, args) => {
    const coins = getUserCoins(message.author.id);
    
    // Criando o embed
    const embed = new MessageEmbed()
      .setColor('#FFD700') // Cor dourada para combinar com moedas
      .setTitle('💰 Saldo de Moedas')
      .setDescription(`${message.author.username}, você tem **${coins} moedas**!`)
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
      .addField('👤 Usuário', message.author.tag, true)
      .addField('🆔 ID', message.author.id, true)
      .addField('💰 Saldo', `${coins} moedas`, true)
      .setFooter({
        text: `Comando executado por ${message.author.tag}`,
        iconURL: message.author.displayAvatarURL({ dynamic: true })
      })
      .setTimestamp(); // Isso vai mostrar o horário da execução

    message.channel.send({ embeds: [embed] });
  },
};