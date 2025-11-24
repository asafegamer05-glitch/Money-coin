const { EmbedBuilder } = require('discord.js');
const { getUserCoins } = require('../data/economy.js');
const { isVIP } = require('../data/vip.js');

module.exports = {
  name: 'profile',
  aliases: ['perfil', 'p', 'user'],
  description: 'Mostra seu perfil ou de outro usuário',
  
  async execute(message, args) {
    let targetUser = message.mentions.users.first() || message.author;
    
    const userId = targetUser.id;
    const coins = getUserCoins(userId);
    const vip = isVIP(userId);
    
    const createdAt = targetUser.createdAt;
    const formattedDate = createdAt.toLocaleDateString('pt-BR');
    const banner = targetUser.bannerURL({ size: 512 }) || targetUser.hexAccentColor || '#5865F2';

    const embed = new EmbedBuilder()
      .setAuthor({
        name: `Perfil de ${targetUser.username}`,
        iconURL: targetUser.displayAvatarURL({ dynamic: true })
      })
      .setColor(vip ? 0xFFD700 : 0x3498db)
      .addFields(
        { name: '🆔 ID', value: `\`${userId}\``, inline: true },
        { name: '👤 Nome', value: `${targetUser.username}`, inline: true },
        { name: '📅 Data de Criação', value: `${formattedDate}`, inline: true },
        { name: '💰 Moedas', value: `${coins}`, inline: true },
        { name: '⭐ VIP', value: vip ? '✅ SIM' : '❌ NÃO', inline: true },
        { name: '📝 Tag', value: `\`${targetUser.tag}\``, inline: true }
      )
      .setThumbnail(targetUser.displayAvatarURL({ dynamic: true, size: 512 }))
      .setTimestamp();

    if (banner && typeof banner === 'string' && banner.startsWith('http')) {
      embed.setImage(banner);
    }

    message.reply({ embeds: [embed] });
  }
};
