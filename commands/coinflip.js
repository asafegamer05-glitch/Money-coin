const { EmbedBuilder } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

module.exports = {
  name: 'coinflip',
  aliases: ['cf', 'flip', 'cara'],
  description: 'Aposte em cara ou coroa!',
  
  execute(message, args) {
    const choice = args[0]?.toLowerCase();
    const bet = parseInt(args[1]);
    const userId = message.author.id;
    const userCoins = getUserCoins(userId);

    if (!choice || !['cara', 'coroa', 'heads', 'tails'].includes(choice)) {
      return message.reply('❌ Use: `C!coinflip [cara/coroa] [valor]`');
    }

    if (!bet || bet <= 0) {
      return message.reply('❌ Use: `C!coinflip [cara/coroa] [valor]`');
    }

    if (bet < 10) {
      return message.reply('❌ A aposta mínima é de **10 moedas**!');
    }

    if (userCoins < bet) {
      return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
    }

    removeCoins(userId, bet);

    const userChoice = (choice === 'cara' || choice === 'heads') ? 'cara' : 'coroa';
    const result = Math.random() < 0.5 ? 'cara' : 'coroa';
    const won = userChoice === result;

    let winnings = 0;
    if (won) {
      winnings = bet * 2;
      addCoins(userId, winnings);
    }

    const newBalance = getUserCoins(userId);
    const profit = winnings - bet;

    const embed = new EmbedBuilder()
      .setTitle('🪙 CARA OU COROA 🪙')
      .setColor(won ? 0x00ff00 : 0xff0000)
      .setDescription(
        `🎲 A moeda girou...\n\n` +
        `**Resultado:** ${result === 'cara' ? '👤 CARA' : '🔰 COROA'}\n` +
        `**Sua escolha:** ${userChoice === 'cara' ? '👤 CARA' : '🔰 COROA'}\n\n` +
        `${won ? '✅ **VOCÊ GANHOU!**' : '❌ **VOCÊ PERDEU!**'}`
      )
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
