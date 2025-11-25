const { getUserCoins, addCoins, removeCoins } = require('../data/economy');
const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'steal',
  aliases: ['roubar', 'roubo'],
  description: 'Tenta roubar dinheiro de alguém (com risco de perder moedas)',
  
  execute: (message, args) => {
    const targetUser = message.mentions.users.first();
    
    if (!targetUser) {
      return message.reply('❌ Mencione alguém para roubar!');
    }

    if (targetUser.id === message.author.id) {
      return message.reply('❌ Você não pode roubar de si mesmo!');
    }

    if (targetUser.bot) {
      return message.reply('❌ Você não pode roubar de bots!');
    }

    const stealerCoins = getUserCoins(message.author.id);
    const targetCoins = getUserCoins(targetUser.id);

    // Mínimo de 100 moedas para tentar roubar
    if (stealerCoins < 100) {
      return message.reply('❌ Você precisa de pelo menos 100 moedas para tentar roubar!');
    }

    if (targetCoins < 50) {
      return message.reply(`❌ ${targetUser.username} não tem moedas suficientes para roubar (precisa de pelo menos 50)!`);
    }

    // 60% de chance de sucesso
    const successChance = Math.random();
    const isSuccess = successChance > 0.4; // 60% de chance

    let embed;

    if (isSuccess) {
      // Roubo bem-sucedido - roubar entre 10% a 30% das moedas da vítima
      const minSteal = Math.floor(targetCoins * 0.1);
      const maxSteal = Math.floor(targetCoins * 0.3);
      const stolenAmount = Math.floor(Math.random() * (maxSteal - minSteal + 1)) + minSteal;
      
      addCoins(message.author.id, stolenAmount);
      removeCoins(targetUser.id, stolenAmount);

      embed = new EmbedBuilder()
        .setColor(0x00FF00)
        .setTitle('✅ Roubo bem-sucedido!')
        .setDescription(`${message.author.username} conseguiu roubar **${stolenAmount} moedas** de ${targetUser.username}!`)
        .addFields(
          { name: '💰 Roubadas', value: `${stolenAmount} moedas`, inline: true },
          { name: `👤 ${message.author.username}`, value: `Novo saldo: ${getUserCoins(message.author.id)} moedas`, inline: false },
          { name: `👤 ${targetUser.username}`, value: `Novo saldo: ${getUserCoins(targetUser.id)} moedas`, inline: false }
        )
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setTimestamp();
    } else {
      // Roubo falhado - o ladrão perde 50% do seu dinheiro
      const lostAmount = Math.floor(stealerCoins * 0.5);
      
      removeCoins(message.author.id, lostAmount);

      embed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Roubo falhado!')
        .setDescription(`${message.author.username} foi pego tentando roubar de ${targetUser.username}!`)
        .addFields(
          { name: '⚠️ Punição', value: `Você perdeu **${lostAmount} moedas** como punição!`, inline: false },
          { name: `👤 ${message.author.username}`, value: `Novo saldo: ${getUserCoins(message.author.id)} moedas`, inline: true },
          { name: `👤 ${targetUser.username}`, value: `Saldo preservado: ${targetCoins} moedas`, inline: true }
        )
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setTimestamp();
    }

    message.channel.send({ embeds: [embed] });
  }
};
