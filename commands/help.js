const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'help',
  aliases: ['commands', 'cmds', 'ajuda'],
  description: 'Mostra todos os comandos disponíveis',
  
  execute(message, args) {
    const commands = [
      { name: 'C!coins', description: 'Mostra quantas moedas você tem' },
      { name: 'C!daily', description: 'Receba sua recompensa diária (500 moedas)' },
      { name: 'C!admin', description: 'Painel de admin (apenas para o dono)' },
      { name: 'C!setvip add/remove @user', description: 'Adicionar/remover VIP (apenas para o dono)' },
      { name: 'C!slot [valor]', description: 'Jogue no caça-níqueis' },
      { name: 'C!coinflip [cara/coroa] [valor]', description: 'Aposte em cara ou coroa' },
      { name: 'C!roleta [vermelho/preto/verde] [valor]', description: 'Jogue na roleta' },
      { name: 'C!blackjack bot [valor]', description: 'Jogue Blackjack contra o bot' },
      { name: 'C!blackjack pvp @user [valor]', description: 'Jogue Blackjack contra outro jogador' },
      { name: 'C!profile [@user]', description: 'Mostra seu perfil ou de outro usuário' },
      { name: 'C!vipinfo', description: 'Mostra como conseguir VIP e seus benefícios' },
      { name: 'C!help', description: 'Mostra este menu de comandos' }
    ];

    const embed = new EmbedBuilder()
      .setTitle('📚 COMANDOS DISPONÍVEIS')
      .setColor(0x3498db)
      .setDescription('Aqui estão todos os comandos que você pode usar!');

    for (const cmd of commands) {
      embed.addFields({
        name: `${cmd.name}`,
        value: `${cmd.description}`,
        inline: false
      });
    }

    embed.setFooter({
      text: `Use C!help [comando] para mais informações | Prefixo: C!`,
      iconURL: message.client.user.displayAvatarURL()
    })
    .setTimestamp();

    message.reply({ embeds: [embed] });
  }
};
