const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

const commands = {
  economia: [
    { name: 'C!coins', description: 'Mostra quantas moedas você tem' },
    { name: 'C!daily', description: 'Receba sua recompensa diária (500 ou 1000 se VIP) - 24h cooldown' },
    { name: 'C!work', description: 'Trabalhe e ganhe 100-350 moedas - 1h cooldown' },
    { name: 'C!profile [@user]', description: 'Mostra seu perfil ou de outro usuário' },
    { name: 'C!rank', description: 'Mostra o ranking global de moedas' }
  ],
  cassino: [
    { name: 'C!slot [valor]', description: 'Jogue no caça-níqueis - Girar e ganhar!' },
    { name: 'C!coinflip [cara/coroa] [valor]', description: 'Aposte em cara ou coroa - 50/50!' },
    { name: 'C!roleta [vermelho/preto/verde] [valor]', description: 'Jogue na roleta - Escolha sua cor' },
    { name: 'C!blackjack bot [valor]', description: 'Jogue Blackjack contra o bot' },
    { name: 'C!blackjack pvp @user [valor]', description: 'Jogue Blackjack contra outro jogador' },
    { name: 'C!wager @user [valor]', description: 'Desafie em número aleatório - Escolham 1-100' },
    { name: 'C!cassino @user [valor]', description: 'Duelo de cassino - Adicione dinheiro ou passe (50% risco)' }
  ],
  sistema: [
    { name: 'C!vipinfo', description: 'Mostra como conseguir VIP e seus benefícios' },
    { name: 'C!setvip add/remove @user', description: 'Adicionar/remover VIP (apenas para o dono)' },
    { name: 'C!admin', description: 'Painel de admin (apenas para o dono)' },
    { name: 'C!help', description: 'Mostra este menu de comandos' }
  ],
  diversao: [
    { name: 'C!ping', description: 'Mostra a latência do bot' },
    { name: 'C!test', description: 'Mostra uma mensagem de teste com componentes' }
  ]
};

module.exports = {
  name: 'help',
  aliases: ['commands', 'cmds', 'ajuda'],
  description: 'Mostra todos os comandos disponíveis',
  
  execute(message, args) {
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('help_category')
      .setPlaceholder('Escolha uma categoria...')
      .addOptions(
        { label: '💰 Economia', value: 'economia', emoji: '💰' },
        { label: '🎰 Cassino', value: 'cassino', emoji: '🎰' },
        { label: '⚙️ Sistema', value: 'sistema', emoji: '⚙️' },
        { label: '🎮 Diversão', value: 'diversao', emoji: '🎮' }
      );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const embed = new EmbedBuilder()
      .setTitle('📚 COMANDOS DISPONÍVEIS')
      .setColor(0x3498db)
      .setDescription('Escolha uma categoria no menu abaixo para ver os comandos!\n\n' +
        '**Categorias:**\n' +
        '💰 Economia - Gerenciar moedas e perfil\n' +
        '🎰 Cassino - Jogos de apostas\n' +
        '⚙️ Sistema - Configurações e VIP\n' +
        '🎮 Diversão - Outros comandos')
      .setFooter({
        text: `Use ${message.client.prefix || 'C!'}[comando] para executar`,
        iconURL: message.client.user.displayAvatarURL()
      })
      .setTimestamp();

    message.reply({ embeds: [embed], components: [row] });
  },

  handleInteraction(interaction) {
    if (!interaction.isStringSelectMenu()) return;

    if (interaction.customId === 'help_category') {
      const category = interaction.values[0];
      const categoryCommands = commands[category];

      if (!categoryCommands) {
        return interaction.reply({ content: '❌ Categoria não encontrada!', ephemeral: true });
      }

      // Criar descrição dos comandos
      let commandsText = '';
      const categoryEmojis = {
        economia: '💰',
        cassino: '🎰',
        sistema: '⚙️',
        diversao: '🎮'
      };

      const categoryTitles = {
        economia: 'Economia',
        cassino: 'Cassino',
        sistema: 'Sistema',
        diversao: 'Diversão'
      };

      for (const cmd of categoryCommands) {
        commandsText += `**${cmd.name}** - ${cmd.description}\n`;
      }

      const embed = new EmbedBuilder()
        .setTitle(`${categoryEmojis[category]} ${categoryTitles[category].toUpperCase()}`)
        .setColor(0x3498db)
        .setDescription(commandsText)
        .setFooter({
          text: 'Money Coin Bot | Use os comandos com o prefixo C!',
          iconURL: interaction.client.user.displayAvatarURL()
        })
        .setTimestamp();

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('help_category')
        .setPlaceholder('Escolha outra categoria...')
        .addOptions(
          { label: '💰 Economia', value: 'economia', emoji: '💰' },
          { label: '🎰 Cassino', value: 'cassino', emoji: '🎰' },
          { label: '⚙️ Sistema', value: 'sistema', emoji: '⚙️' },
          { label: '🎮 Diversão', value: 'diversao', emoji: '🎮' }
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      interaction.update({ embeds: [embed], components: [row] });
    }
  }
};
