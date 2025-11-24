const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

// Armazenar desafios pendentes
const pendingWagers = new Map();

module.exports = {
  name: 'wager',
  aliases: ['aposta', 'bet', 'challenge'],
  description: 'Desafie outro usuário a uma aposta!',
  
  async execute(message, args) {
    const userId = message.author.id;
    const userCoins = getUserCoins(userId);

    // Validar argumentos
    if (args.length < 2) {
      return message.reply('❌ Use: `C!wager @user [valor]`\n\nExemplo: `C!wager @amigo 100`');
    }

    const mention = message.mentions.users.first();
    if (!mention) {
      return message.reply('❌ Você precisa mencionar alguém!');
    }

    if (mention.id === userId) {
      return message.reply('❌ Você não pode apostar consigo mesmo!');
    }

    if (mention.bot) {
      return message.reply('❌ Você não pode apostar com um bot!');
    }

    const wagerAmount = parseInt(args[1]);
    if (isNaN(wagerAmount) || wagerAmount <= 0) {
      return message.reply('❌ Digite um valor válido!');
    }

    if (userCoins < wagerAmount) {
      return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
    }

    const targetCoins = getUserCoins(mention.id);
    if (targetCoins < wagerAmount) {
      return message.reply(`❌ ${mention.username} não tem **${wagerAmount} moedas**! Ele tem apenas **${targetCoins} moedas**.`);
    }

    // Criar botões de aceitar/recusar
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`wager_accept_${userId}_${wagerAmount}`)
          .setLabel('✅ Aceitar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`wager_reject_${userId}`)
          .setLabel('❌ Recusar')
          .setStyle(ButtonStyle.Danger)
      );

    const embed = new EmbedBuilder()
      .setTitle('🎰 Desafio de Aposta!')
      .setColor(0xFFD700)
      .setDescription(`${message.author} desafiou ${mention} para uma aposta!`)
      .addFields(
        { name: '💰 Valor da Aposta', value: `**${wagerAmount} moedas**`, inline: true },
        { name: '🎮 Modo de Jogo', value: 'Número Aleatório (1-100)', inline: true },
        { name: '📝 Como Funciona', value: 'Ambos escolhem um número.\nQuem se aproximar mais do número sorteado ganha! 🏆', inline: false }
      )
      .setFooter({ text: `${mention.username}, você tem 60 segundos para decidir!` });

    const challengeMsg = await message.reply({ embeds: [embed], components: [row] });

    // Armazenar desafio
    pendingWagers.set(`${userId}_${mention.id}`, {
      challenger: userId,
      target: mention.id,
      amount: wagerAmount,
      messageId: challengeMsg.id,
      expiresAt: Date.now() + 60000
    });

    // Limpar após 60 segundos
    setTimeout(() => {
      pendingWagers.delete(`${userId}_${mention.id}`);
    }, 60000);
  },

  handleInteraction(interaction, client) {
    if (interaction.isButton()) {
      if (interaction.customId.startsWith('wager_accept_')) {
        const [, challengerId, wagerAmount] = interaction.customId.split('_');
        const targetId = interaction.user.id;

        const wagerKey = `${challengerId}_${targetId}`;
        const wager = pendingWagers.get(wagerKey);

        if (!wager) {
          return interaction.reply({ content: '❌ Este desafio expirou!', ephemeral: true });
        }

        if (interaction.user.id !== wager.target) {
          return interaction.reply({ content: '❌ Apenas o desafiado pode aceitar!', ephemeral: true });
        }

        // Iniciar jogo
        startWagerGame(interaction, wager, client);
        pendingWagers.delete(wagerKey);
      }

      if (interaction.customId.startsWith('wager_reject_')) {
        const challengerId = interaction.customId.split('_')[2];
        const targetId = interaction.user.id;
        const wagerKey = `${challengerId}_${targetId}`;

        if (interaction.user.id !== pendingWagers.get(wagerKey)?.target) {
          return interaction.reply({ content: '❌ Apenas o desafiado pode recusar!', ephemeral: true });
        }

        const embed = new EmbedBuilder()
          .setTitle('❌ Aposta Recusada')
          .setColor(0xFF0000)
          .setDescription(`${interaction.user} recusou a aposta!`);

        interaction.reply({ embeds: [embed] });
        pendingWagers.delete(wagerKey);
      }

      // Botões do jogo
      if (interaction.customId.startsWith('wager_number_')) {
        handleNumberSelection(interaction);
      }
    }
  }
};

async function startWagerGame(interaction, wager, client) {
  const challenger = await client.users.fetch(wager.challenger);
  const target = await client.users.fetch(wager.target);

  const gameEmbed = new EmbedBuilder()
    .setTitle('🎰 Aposta Aceita! Vamos Jogar!')
    .setColor(0x00FF00)
    .setDescription(`**${challenger.username}** vs **${target.username}**\n\nApostando: **${wager.amount} moedas** cada um!`)
    .addFields(
      { name: `${challenger.username}`, value: 'Escolhendo número... 🤔', inline: true },
      { name: `${target.username}`, value: 'Escolhendo número... 🤔', inline: true }
    )
    .setFooter({ text: 'Cada jogador tem 30 segundos para escolher um número entre 1-100!' });

  await interaction.reply({ embeds: [gameEmbed] });

  // Criar números aleatórios para teste
  const winningNumber = Math.floor(Math.random() * 100) + 1;

  // Armazenar seleções
  const selections = {
    challenger: null,
    target: null
  };

  // Enviar DMs para os jogadores escolherem
  try {
    // Mensagem para challenger
    const challengerRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`wager_number_${wager.challenger}_${wager.target}_${wager.amount}`)
          .setLabel('Escolher Número')
          .setStyle(ButtonStyle.Primary)
      );

    await challenger.send({
      content: `Você desafiou **${target.username}** para uma aposta de **${wager.amount} moedas**!\n\nEscolha um número entre **1-100**. Use o botão abaixo!`,
      components: [challengerRow]
    });

    // Mensagem para target
    const targetRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`wager_number_${wager.target}_${wager.challenger}_${wager.amount}`)
          .setLabel('Escolher Número')
          .setStyle(ButtonStyle.Primary)
      );

    await target.send({
      content: `Você foi desafiado por **${challenger.username}** para uma aposta de **${wager.amount} moedas**!\n\nEscolha um número entre **1-100**. Use o botão abaixo!`,
      components: [targetRow]
    });

    // Armazenar info do jogo
    global.activeWagers = global.activeWagers || new Map();
    global.activeWagers.set(`${wager.challenger}_${wager.target}`, {
      challenger: wager.challenger,
      target: wager.target,
      amount: wager.amount,
      winningNumber: winningNumber,
      selections: selections,
      channelId: interaction.channelId,
      expiresAt: Date.now() + 30000
    });
  } catch (e) {
    interaction.followUp('❌ Erro ao enviar mensagens diretas! Verifique se os DMs estão habilitados.');
  }
}

async function handleNumberSelection(interaction) {
  // Defer update
  await interaction.deferUpdate();

  const parts = interaction.customId.split('_');
  const userId = parts[2];
  const opponentId = parts[3];
  const amount = parseInt(parts[4]);

  global.activeWagers = global.activeWagers || new Map();
  const gameKey = `${userId}_${opponentId}`;
  const reverseKey = `${opponentId}_${userId}`;

  const game = global.activeWagers.get(gameKey) || global.activeWagers.get(reverseKey);

  if (!game) {
    return interaction.followUp({ content: '❌ Jogo não encontrado!', ephemeral: true });
  }

  // Perguntar número
  await interaction.user.send({
    content: `Digite um número entre **1-100** (responda nesta conversa):`,
  });

  // Coletar resposta
  const filter = m => m.author.id === interaction.user.id;
  try {
    const collected = await interaction.user.dmChannel.awaitMessages({ filter, max: 1, time: 25000 });
    const userNumber = parseInt(collected.first().content);

    if (isNaN(userNumber) || userNumber < 1 || userNumber > 100) {
      return interaction.user.send('❌ Número inválido! Ele precisa estar entre 1-100.');
    }

    // Registrar seleção
    if (userId === game.challenger) {
      game.selections.challenger = userNumber;
    } else {
      game.selections.target = userNumber;
    }

    // Verificar se ambos escolheram
    if (game.selections.challenger !== null && game.selections.target !== null) {
      finishWagerGame(game, interaction.client);
    }
  } catch (e) {
    interaction.user.send('⏱️ Tempo esgotado para escolher o número!').catch(() => {});
  }
}

async function finishWagerGame(game, client) {
  const challenger = await client.users.fetch(game.challenger);
  const target = await client.users.fetch(game.target);

  const challengerDistance = Math.abs(game.selections.challenger - game.winningNumber);
  const targetDistance = Math.abs(game.selections.target - game.winningNumber);

  let winner, loser, winnerDistance, loserDistance;

  if (challengerDistance < targetDistance) {
    winner = game.challenger;
    loser = game.target;
    winnerDistance = challengerDistance;
    loserDistance = targetDistance;
  } else if (targetDistance < challengerDistance) {
    winner = game.target;
    loser = game.challenger;
    winnerDistance = targetDistance;
    loserDistance = challengerDistance;
  } else {
    // Empate - devolve moedas
    const embed = new EmbedBuilder()
      .setTitle('🤝 Empate!')
      .setColor(0xFFFF00)
      .setDescription(`Ambos escolheram números à mesma distância!\n\n**Número Sorteado:** ${game.winningNumber}\n**${challenger.username}:** ${game.selections.challenger} (distância: ${challengerDistance})\n**${target.username}:** ${game.selections.target} (distância: ${targetDistance})\n\n✅ Moedas devolvidas a ambos!`)
      .setFooter({ text: 'Melhor sorte na próxima! 🍀' });

    try {
      const channel = await client.channels.fetch('1257311678891163722').catch(() => null);
      if (channel && channel.isTextBased()) {
        channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (e) {}

    return;
  }

  // Transferir moedas
  removeCoins(loser, game.amount);
  addCoins(winner, game.amount);

  const winnerUser = await client.users.fetch(winner);
  const loserUser = await client.users.fetch(loser);

  const resultEmbed = new EmbedBuilder()
    .setTitle('🏆 Resultado da Aposta!')
    .setColor(0x00FF00)
    .setDescription(`**${winnerUser.username}** venceu! 🎉`)
    .addFields(
      { name: '🎲 Número Sorteado', value: `**${game.winningNumber}**`, inline: false },
      { name: `🥇 ${winnerUser.username}`, value: `Escolheu: **${game.selections[winner === game.challenger ? 'challenger' : 'target']}**\nDistância: **${winnerDistance}**`, inline: true },
      { name: `🥈 ${loserUser.username}`, value: `Escolheu: **${game.selections[loser === game.challenger ? 'challenger' : 'target']}**\nDistância: **${loserDistance}**`, inline: true },
      { name: '💰 Prêmio', value: `**+${game.amount * 2} moedas** para ${winnerUser.username}!`, inline: false }
    )
    .setFooter({ text: 'Parabéns! 🍀' });

  try {
    const channel = await client.channels.fetch(game.channelId).catch(() => null);
    if (channel && channel.isTextBased()) {
      channel.send({ embeds: [resultEmbed] }).catch(() => {});
    }
  } catch (e) {}

  // Limpar
  global.activeWagers.delete(`${game.challenger}_${game.target}`);
  global.activeWagers.delete(`${game.target}_${game.challenger}`);
}
