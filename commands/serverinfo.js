const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'serverinfo',
  aliases: ['sinfo', 'server', 'guildinfo'],
  description: 'Mostra informações do servidor',
  
  async execute(message, args) {
    try {
      const guild = message.guild;

      if (!guild) {
        return message.reply('❌ Este comando só pode ser usado em servidores!');
      }

      // Buscar o dono
      const owner = await guild.fetchOwner().catch(() => null);

      // Contar membros por role
      const botCount = guild.members.cache.filter(m => m.user.bot).size;
      const humanCount = guild.members.cache.filter(m => !m.user.bot).size;

      // Data de criação formatada
      const createdAt = guild.createdAt;
      const formattedDate = createdAt.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });

      // Contar canais por tipo
      const textChannels = guild.channels.cache.filter(c => c.isTextBased()).size;
      const voiceChannels = guild.channels.cache.filter(c => c.isVoiceBased()).size;

      // Nível de verificação
      const verificationLevels = {
        0: 'Nenhuma',
        1: 'Email verificado',
        2: 'Discord verificado há mais de 5 minutos',
        3: 'Servidor verificado há mais de 10 minutos',
        4: 'SMS verificado'
      };

      const embed = new EmbedBuilder()
        .setTitle(`🏠 ${guild.name}`)
        .setColor(0x3498db)
        .setThumbnail(guild.iconURL({ dynamic: true }))
        .addFields(
          {
            name: '📍 ID do Servidor',
            value: `\`${guild.id}\``,
            inline: true
          },
          {
            name: '👑 Dono',
            value: owner ? `${owner.user.username}` : 'Desconhecido',
            inline: true
          },
          {
            name: '📅 Criado em',
            value: formattedDate,
            inline: true
          },
          {
            name: '👥 Membros',
            value: 
              `Total: **${guild.memberCount}**\n` +
              `👤 Humanos: **${humanCount}**\n` +
              `🤖 Bots: **${botCount}**`,
            inline: true
          },
          {
            name: '📢 Canais',
            value: 
              `Total: **${guild.channels.cache.size}**\n` +
              `💬 Texto: **${textChannels}**\n` +
              `🔊 Voz: **${voiceChannels}**`,
            inline: true
          },
          {
            name: '🏷️ Roles',
            value: `**${guild.roles.cache.size}** roles`,
            inline: true
          },
          {
            name: '🔐 Nível de Verificação',
            value: verificationLevels[guild.verificationLevel] || 'Desconhecido',
            inline: true
          },
          {
            name: '🚀 Boost',
            value: 
              `Nível: **${guild.premiumTier}**\n` +
              `Boosts: **${guild.premiumSubscriptionCount}**`,
            inline: true
          }
        )
        .setFooter({
          text: 'Server Info | Money Coin Bot',
          iconURL: message.client.user.displayAvatarURL()
        })
        .setTimestamp();

      message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Erro no comando serverinfo:', error);
      message.reply('❌ Erro ao buscar informações do servidor!');
    }
  }
};
