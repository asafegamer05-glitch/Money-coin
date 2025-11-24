const { EmbedBuilder } = require('discord.js');
const { getUserCoins, addCoins } = require('../data/economy.js');
const { isVIP } = require('../data/vip.js');
const fs = require('fs');
const path = require('path');

const cooldownPath = path.join(__dirname, '../data/dailyCooldown.json');

function readCooldown() {
  if (!fs.existsSync(cooldownPath)) fs.writeFileSync(cooldownPath, '{}');
  return JSON.parse(fs.readFileSync(cooldownPath, 'utf8'));
}

function writeCooldown(data) {
  fs.writeFileSync(cooldownPath, JSON.stringify(data, null, 2));
}

module.exports = {
  name: 'daily',
  aliases: ['d'],
  description: 'Receba sua recompensa diária!',
  
  execute(message, args) {
    const userId = message.author.id;
    const cooldown = readCooldown();

    const now = Date.now();
    const vip = isVIP(userId);
    const dailyAmount = vip ? 1000 : 500;
    const cooldownTime = 24 * 60 * 60 * 1000;

    if (cooldown[userId] && now - cooldown[userId] < cooldownTime) {
      const remaining = cooldownTime - (now - cooldown[userId]);
      const hours = Math.floor(remaining / (60 * 60 * 1000));
      const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));

      const embed = new EmbedBuilder()
        .setTitle('⛔ Daily já coletado!')
        .setColor(0xff0000)
        .setDescription(`Você já coletou o **daily** hoje!\n\nVolte em **${hours}h ${minutes}m**.`)
        .setFooter({ 
          text: `Executado por ${message.author.username} • ${new Date().toLocaleTimeString()}`,
          iconURL: message.author.displayAvatarURL()
        });

      return message.reply({ embeds: [embed] });
    }

    addCoins(userId, dailyAmount);

    cooldown[userId] = now;
    writeCooldown(cooldown);

    const totalCoins = getUserCoins(userId);

    const embed = new EmbedBuilder()
      .setTitle('🎁 Recompensa Diária Coletada!')
      .setColor(0x00ff80)
      .setDescription(
        vip 
          ? `Como você tem VIP você ganhou **${dailyAmount} moedas**!\n` +
            `Agora você tem **${totalCoins} moedas**.`
          : `Você ganhou **${dailyAmount} moedas** hoje!\n` +
            `Agora você tem **${totalCoins} moedas**.`
      )
      .setFooter({
        text: `Executado por ${message.author.username} • ${new Date().toLocaleTimeString()}`,
        iconURL: message.author.displayAvatarURL()
      });

    message.reply({ embeds: [embed] });
  }
};
