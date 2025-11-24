const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'vipinfo',
  aliases: ['vip', 'infovip', 'vipbenefits'],
  description: 'Mostra como conseguir VIP e seus benefícios',
  
  execute(message, args) {
    const embed = new EmbedBuilder()
      .setTitle('⭐ VIP - Informações e Benefícios')
      .setColor(0xCC6600)
      .setDescription('Quer se tornar VIP? Veja os benefícios e como conseguir!')
      .addFields(
        {
          name: '🌟 Benefícios VIP',
          value: 
            '💰 **Daily 2x Maior**: Ganhe **1000 moedas** ao invés de 500 no `C!daily`\n' +
            '💼 **Work 2x Melhor**: Ganhe **400-650 moedas** ao invés de 100-350 no `C!work`\n' +
            '⚡ **Work Cooldown 30min**: Ao invés de 1 hora\n' +
            '⭐ **Distintivo VIP**: Seu perfil ficará com cor especial (amarelo claro)',
          inline: false
        },
        {
          name: '💵 Preço',
          value: 
            '• **10.000 sonhos por semana** OU\n' +
            '• **R$1,00 por semana**\n\n' +
            '*(Renovação semanal)*',
          inline: false
        },
        {
          name: '📨 Como Comprar VIP',
          value: 
            '1️⃣ Mande **add** para **@asafgamer_123** no Discord\n' +
            '2️⃣ Você receberá uma DM do dono\n' +
            '3️⃣ **Negocie** o pagamento na DM\n' +
            '4️⃣ Após o pagamento, você receberá o VIP! ✅',
          inline: false
        },
        {
          name: '⚠️ Importante',
          value: 
            '• Você precisa enviar **add** para conseguir enviar mensagens diretas\n' +
            '• A negociação é **100% com o dono**\n' +
            '• Nick do dono: **asafgamer_123**',
          inline: false
        }
      )
      .setFooter({
        text: '⭐ Aproveite os benefícios VIP!',
        iconURL: message.client.user.displayAvatarURL()
      })
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }
};
