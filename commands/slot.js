const { EmbedBuilder } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

const SLOTS = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣'];

module.exports = {
  name: 'slot',
  aliases: ['slots', 'slotmachine', 'caça'],
  description: 'Jogue no caça-níqueis!',
  
  execute(message, args) {
    const bet = parseInt(args[0]);
    const userId = message.author.id;
    const userCoins = getUserCoins(userId);

    if (!bet || bet <= 0) {
      return message.reply('❌ Use: `C!slot [valor]` (mínimo: 10 moedas)');
    }

    if (bet < 10) {
      return message.reply('❌ A aposta mínima é de **10 moedas**!');
    }

    if (userCoins < bet) {
      return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
    }

    removeCoins(userId, bet);

    const slot1 = SLOTS[Math.floor(Math.random() * SLOTS.length)];
    const slot2 = SLOTS[Math.floor(Math.random() * SLOTS.length)];
    const slot3 = SLOTS[Math.floor(Math.random() * SLOTS.length)];

    let winnings = 0;
    let result = '';

    if (slot1 === slot2 && slot2 === slot3) {
      if (slot1 === '💎') {
        winnings = bet * 10;
        result = '💎 **JACKPOT MEGA!** 💎';
      } else if (slot1 === '7️⃣') {
        winnings = bet * 7;
        result = '🎰 **JACKPOT!** 🎰';
      } else {
        winnings = bet * 3;
        result = '🎉 **TRÊS IGUAIS!** 🎉';
      }
    } else if (slot1 === slot2 || slot2 === slot3 || slot1 === slot3) {
      winnings = bet * 1.5;
      result = '✨ **DOIS IGUAIS!** ✨';
    } else {
      result = '❌ **Não foi dessa vez...**';
    }

    if (winnings > 0) {
      addCoins(userId, Math.floor(winnings));
    }

    const newBalance = getUserCoins(userId);
    const profit = Math.floor(winnings - bet);

    const embed = new EmbedBuilder()
      .setTitle('🎰 CAÇA-NÍQUEIS 🎰')
      .setColor(winnings > 0 ? 0x00ff00 : 0xff0000)
      .setDescription(`**[ ${slot1} | ${slot2} | ${slot3} ]**\n\n${result}`)
      .addFields(
        { name: '💰 Aposta', value: `${bet} moedas`, inline: true },
        { name: profit >= 0 ? '✅ Ganho' : '❌ Perda', value: `${profit >= 0 ? '+' : ''}${profit} moedas`, inline: true },
        { name: '💵 Saldo', value: `${newBalance} moedas`, inline: true }
      )
      .setFooter({
        text: `${message.author.username}`,
        iconURL: message.author.displayAvatarURL()
      })
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }
};
