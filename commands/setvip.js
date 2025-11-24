const { EmbedBuilder } = require('discord.js');
const { setVIP, isVIP } = require('../data/vip.js');

const OWNER_ID = '1257311678891163722';

module.exports = {
  name: 'setvip',
  aliases: ['addvip', 'removevip', 'vip'],
  description: 'Adicionar ou remover VIP de um usuário (apenas dono)',
  
  execute(message, args) {
    if (message.author.id !== OWNER_ID) {
      return message.reply('❌ Você não tem permissão para usar este comando!');
    }

    const targetUser = message.mentions.users.first();
    const action = args[0]?.toLowerCase();

    if (!targetUser) {
      return message.reply('❌ Use: `C!setvip add @user` ou `C!setvip remove @user`');
    }

    if (!action || !['add', 'remove'].includes(action)) {
      return message.reply('❌ Use: `C!setvip add @user` ou `C!setvip remove @user`');
    }

    const isCurrentlyVIP = isVIP(targetUser.id);

    if (action === 'add') {
      if (isCurrentlyVIP) {
        return message.reply(`⚠️ ${targetUser.username} já é VIP!`);
      }
      
      setVIP(targetUser.id, true);
      
      const embed = new EmbedBuilder()
        .setTitle('✅ VIP Adicionado!')
        .setColor(0xFFFF99)
        .setDescription(`${targetUser} agora é **VIP**! 🌟`)
        .addFields(
          { name: '👤 Usuário', value: targetUser.tag, inline: true },
          { name: '⭐ Status', value: 'VIP ✅', inline: true }
        )
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      return message.reply({ embeds: [embed] });
    } else if (action === 'remove') {
      if (!isCurrentlyVIP) {
        return message.reply(`⚠️ ${targetUser.username} não é VIP!`);
      }
      
      setVIP(targetUser.id, false);
      
      const embed = new EmbedBuilder()
        .setTitle('✅ VIP Removido!')
        .setColor(0xFF6B6B)
        .setDescription(`${targetUser} não é mais **VIP**`)
        .addFields(
          { name: '👤 Usuário', value: targetUser.tag, inline: true },
          { name: '⭐ Status', value: 'Normal ❌', inline: true }
        )
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      return message.reply({ embeds: [embed] });
    }
  }
};
