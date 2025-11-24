const { EmbedBuilder } = require('discord.js');
const { getUserCoins, addCoins } = require('../data/economy.js');
const fs = require('fs');
const path = require('path');

const cooldownPath = path.join(__dirname, '../data/workCooldown.json');

function readCooldown() {
  if (!fs.existsSync(cooldownPath)) fs.writeFileSync(cooldownPath, '{}');
  return JSON.parse(fs.readFileSync(cooldownPath, 'utf8'));
}

function writeCooldown(data) {
  fs.writeFileSync(cooldownPath, JSON.stringify(data, null, 2));
}

module.exports = {
  name: 'work',
  aliases: ['trabalhar', 'job', 'trabalho'],
  description: 'Trabalhe e ganhe moedas! (1 hora de cooldown)',
  
  execute(message, args) {
    const userId = message.author.id;
    const cooldown = readCooldown();
    const now = Date.now();
    const reward = Math.floor(Math.random() * (350 - 100 + 1)) + 100;
    const cooldownTime = 60 * 60 * 1000; // 1 hora

    if (cooldown[userId] && now - cooldown[userId] < cooldownTime) {
      const remaining = cooldownTime - (now - cooldown[userId]);
      const hours = Math.floor(remaining / (60 * 60 * 1000));
      const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));

      const embed = new EmbedBuilder()
        .setTitle('⛔ Você já trabalhou!')
        .setColor(0xff0000)
        .setDescription(`Você já trabalhou recentemente!\n\nVolte em **${hours}h ${minutes}m**.`)
        .setFooter({ 
          text: `Executado por ${message.author.username} • ${new Date().toLocaleTimeString()}`,
          iconURL: message.author.displayAvatarURL()
        });

      return message.reply({ embeds: [embed] });
    }

    addCoins(userId, reward);
    cooldown[userId] = now;
    writeCooldown(cooldown);

    const totalCoins = getUserCoins(userId);

    const embed = new EmbedBuilder()
      .setTitle('💼 Você trabalhou!')
      .setColor(0x00ff80)
      .setDescription(
        `Você ganhou **${reward} moedas** trabalhando!\n` +
        `Agora você tem **${totalCoins} moedas**.`
      )
      .setFooter({
        text: `Executado por ${message.author.username} • ${new Date().toLocaleTimeString()}`,
        iconURL: message.author.displayAvatarURL()
      });

    message.reply({ embeds: [embed] });
  }
};
