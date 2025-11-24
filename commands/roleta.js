const { EmbedBuilder } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

module.exports = {
  name: 'roleta',
  aliases: ['roulette', 'rlt'],
  description: 'Jogue na roleta! Aposte em vermelho, preto ou verde',
  
  execute(message, args) {
    const color = args[0]?.toLowerCase();
    const bet = parseInt(args[1]);
    const userId = message.author.id;
    const userCoins = getUserCoins(userId);

    if (!color || !['vermelho', 'preto', 'verde', 'red', 'black', 'green'].includes(color)) {
      return message.reply('❌ Use: `C!roleta [vermelho/preto/verde] [valor]`\n\n🔴 **Vermelho** - 2x\n⚫ **Preto** - 2x\n🟢 **Verde** - 14x');
    }

    if (!bet || bet <= 0) {
      return message.reply('❌ Use: `C!roleta [vermelho/preto/verde] [valor]`');
    }

    if (bet < 10) {
      return message.reply('❌ A aposta mínima é de **10 moedas**!');
    }

    if (userCoins < bet) {
      return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
    }

    removeCoins(userId, bet);

    const userChoice = (color === 'vermelho' || color === 'red') ? 'vermelho' : 
                       (color === 'preto' || color === 'black') ? 'preto' : 'verde';

    const random = Math.random() * 100;
    let result;
    let emoji;
    
    if (random < 2) {
      result = 'verde';
      emoji = '🟢';
    } else if (random < 51) {
      result = 'vermelho';
      emoji = '🔴';
    } else {
      result = 'preto';
      emoji = '⚫';
    }

    const won = userChoice === result;
    let winnings = 0;
    let multiplier = 0;

    if (won) {
      if (result === 'verde') {
        multiplier = 14;
        winnings = bet * 14;
      } else {
        multiplier = 2;
        winnings = bet * 2;
      }
      addCoins(userId, winnings);
    }

    const newBalance = getUserCoins(userId);
    const profit = winnings - bet;

    const embed = new EmbedBuilder()
      .setTitle('🎡 ROLETA 🎡')
      .setColor(won ? 0x00ff00 : 0xff0000)
      .setDescription(
        `🎰 A roleta girou...\n\n` +
        `**Resultado:** ${emoji} **${result.toUpperCase()}**\n` +
        `**Sua aposta:** ${userChoice === 'vermelho' ? '🔴' : userChoice === 'preto' ? '⚫' : '🟢'} **${userChoice.toUpperCase()}**\n\n` +
        `${won ? `✅ **VOCÊ GANHOU! (${multiplier}x)**` : '❌ **VOCÊ PERDEU!**'}`
      )
      .addFields(
        { name: '💰 Aposta', value: `${bet} moedas`, inline: true },
        { name: profit >= 0 ? '✅ Ganho' : '❌ Perda', value: `${profit >= 0 ? '+' : ''}${profit} moedas`, inline: true },
        { name: '💵 Saldo', value: `${newBalance} moedas`, inline: true }
      )
      .setFooter({
        text: `${message.author.username} | 🔴 Vermelho 2x • ⚫ Preto 2x • 🟢 Verde 14x`,
        iconURL: message.author.displayAvatarURL()
      })
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }
};
