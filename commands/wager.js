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

    // ID único para este desafio
    const wagerID = `${userId}_${mention.id}_${Date.now()}`;

    // Criar botões de aceitar/recusar
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`wager_accept_${wagerID}`)
          .setLabel('✅ Aceitar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`wager_reject_${wagerID}`)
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

    await message.reply({ embeds: [embed], components: [row] });

    // Armazenar desafio
    pendingWagers.set(wagerID, {
      challenger: userId,
      challengerTag: message.author.username,
      target: mention.id,
      targetTag: mention.username,
      amount: wagerAmount,
      expiresAt: Date.now() + 60000,
      client: message.client
    });

    // Limpar após 60 segundos
    setTimeout(() => {
      pendingWagers.delete(wagerID);
    }, 61000);
  },

  handleInteraction(interaction) {
    if (!interaction.isButton()) return;

    if (interaction.customId.startsWith('wager_accept_')) {
      handleWagerAccept(interaction, pendingWagers);
    } else if (interaction.customId.startsWith('wager_reject_')) {
      handleWagerReject(interaction, pendingWagers);
    } else if (interaction.customId.startsWith('wager_number_')) {
      handleNumberSelection(interaction);
    }
  }
};

async function handleWagerAccept(interaction, pendingWagers) {
  const wagerID = interaction.customId.replace('wager_accept_', '');
  const wager = pendingWagers.get(wagerID);

  if (!wager) {
    return interaction.reply({ content: '❌ Este desafio expirou!', ephemeral: true });
  }

  if (interaction.user.id !== wager.target) {
    return interaction.reply({ content: '❌ Apenas o desafiado pode aceitar!', ephemeral: true });
  }

  // Deferred
  await interaction.deferUpdate();

  // Iniciar jogo
  startWagerGame(wager, interaction, pendingWagers);
  pendingWagers.delete(wagerID);
}

async function handleWagerReject(interaction, pendingWagers) {
  const wagerID = interaction.customId.replace('wager_reject_', '');
  const wager = pendingWagers.get(wagerID);

  if (!wager) {
    return interaction.reply({ content: '❌ Este desafio expirou!', ephemeral: true });
  }

  if (interaction.user.id !== wager.target) {
    return interaction.reply({ content: '❌ Apenas o desafiado pode recusar!', ephemeral: true });
  }

  const embed = new EmbedBuilder()
    .setTitle('❌ Aposta Recusada')
    .setColor(0xFF0000)
    .setDescription(`${interaction.user} recusou a aposta!`);

  await interaction.update({ embeds: [embed], components: [] });
  pendingWagers.delete(wagerID);
}

async function startWagerGame(wager, interaction, pendingWagers) {
  const gameID = `${wager.challenger}_${wager.target}_${Date.now()}`;
  const winningNumber = Math.floor(Math.random() * 100) + 1;

  const gameEmbed = new EmbedBuilder()
    .setTitle('🎰 Aposta Aceita! Vamos Jogar!')
    .setColor(0x00FF00)
    .setDescription(`**${wager.challengerTag}** vs **${wager.targetTag}**\n\nApostando: **${wager.amount} moedas** cada um!`)
    .addFields(
      { name: 'Próximo passo', value: 'Vocês vão receber uma mensagem privada para escolher um número entre 1-100!', inline: false }
    )
    .setFooter({ text: 'Cada jogador tem 30 segundos para escolher!' });

  await interaction.editReply({ embeds: [gameEmbed], components: [] });

  // Armazenar jogo
  global.wagerGames = global.wagerGames || new Map();
  global.wagerGames.set(gameID, {
    challenger: wager.challenger,
    challengerTag: wager.challengerTag,
    target: wager.target,
    targetTag: wager.targetTag,
    amount: wager.amount,
    winningNumber: winningNumber,
    selections: { challenger: null, target: null },
    channelId: interaction.channelId,
    expiresAt: Date.now() + 30000,
    client: interaction.client
  });

  // Enviar DMs
  try {
    const challenger = await interaction.client.users.fetch(wager.challenger);
    const target = await interaction.client.users.fetch(wager.target);

    challenger.send({
      content: `🎮 **Desafio de Aposta!**\n\nVocê está apostando **${wager.amount} moedas** contra **${wager.targetTag}**!\n\nDigite um número entre **1-100** aqui na DM (você tem 30 segundos):`
    }).catch(() => {});

    target.send({
      content: `🎮 **Desafio de Aposta!**\n\nVocê está apostando **${wager.amount} moedas** contra **${wager.challengerTag}**!\n\nDigite um número entre **1-100** aqui na DM (você tem 30 segundos):`
    }).catch(() => {});

    // Coletar respostas
    collectWagerAnswers(challenger, wager.challenger, gameID);
    collectWagerAnswers(target, wager.target, gameID);

    // Timeout do jogo
    setTimeout(() => {
      finishWagerGame(gameID);
    }, 31000);
  } catch (e) {
    console.error('Erro ao enviar DMs:', e);
  }
}

async function collectWagerAnswers(user, userId, gameID) {
  try {
    const dmChannel = user.dmChannel || await user.createDM();
    const filter = m => m.author.id === userId;
    const collected = await dmChannel.awaitMessages({ filter, max: 1, time: 30000 });

    if (collected.size === 0) {
      user.send('⏱️ Tempo esgotado! A aposta foi cancelada.').catch(() => {});
      return;
    }

    const userNumber = parseInt(collected.first().content);

    if (isNaN(userNumber) || userNumber < 1 || userNumber > 100) {
      user.send('❌ Número inválido! Precisa estar entre 1-100.').catch(() => {});
      return;
    }

    // Registrar número
    const game = global.wagerGames.get(gameID);
    if (game) {
      if (userId === game.challenger) {
        game.selections.challenger = userNumber;
      } else {
        game.selections.target = userNumber;
      }

      // Se ambos responderam, finalizar
      if (game.selections.challenger !== null && game.selections.target !== null) {
        finishWagerGame(gameID);
      }
    }

    user.send('✅ Número recebido! Aguardando o outro jogador...').catch(() => {});
  } catch (e) {
    console.error('Erro ao coletar resposta:', e);
  }
}

async function finishWagerGame(gameID) {
  const game = global.wagerGames.get(gameID);

  if (!game) return;

  // Se algum não respondeu
  if (game.selections.challenger === null || game.selections.target === null) {
    const channel = await game.client.channels.fetch(game.channelId).catch(() => null);
    if (channel) {
      channel.send('❌ **Aposta cancelada!** Um dos jogadores não respondeu a tempo.').catch(() => {});
    }
    global.wagerGames.delete(gameID);
    return;
  }

  const challengerDistance = Math.abs(game.selections.challenger - game.winningNumber);
  const targetDistance = Math.abs(game.selections.target - game.winningNumber);

  let winner, loser, winnerDist, loserDist, winnerNum, loserNum;

  if (challengerDistance < targetDistance) {
    winner = game.challenger;
    loser = game.target;
    winnerDist = challengerDistance;
    loserDist = targetDistance;
    winnerNum = game.selections.challenger;
    loserNum = game.selections.target;
  } else if (targetDistance < challengerDistance) {
    winner = game.target;
    loser = game.challenger;
    winnerDist = targetDistance;
    loserDist = challengerDistance;
    winnerNum = game.selections.target;
    loserNum = game.selections.challenger;
  } else {
    // Empate
    const embed = new EmbedBuilder()
      .setTitle('🤝 Empate!')
      .setColor(0xFFFF00)
      .setDescription(
        `Ambos escolheram números à mesma distância!\n\n` +
        `**Número Sorteado:** ${game.winningNumber}\n` +
        `**${game.challengerTag}:** ${game.selections.challenger} (distância: ${challengerDistance})\n` +
        `**${game.targetTag}:** ${game.selections.target} (distância: ${targetDistance})\n\n` +
        `✅ Moedas devolvidas a ambos!`
      );

    const channel = await game.client.channels.fetch(game.channelId).catch(() => null);
    if (channel) {
      channel.send({ embeds: [embed] }).catch(() => {});
    }

    global.wagerGames.delete(gameID);
    return;
  }

  // Transferir moedas
  removeCoins(loser, game.amount);
  addCoins(winner, game.amount);

  const resultEmbed = new EmbedBuilder()
    .setTitle('🏆 Resultado da Aposta!')
    .setColor(0x00FF00)
    .setDescription(winner === game.challenger ? `**${game.challengerTag}** venceu! 🎉` : `**${game.targetTag}** venceu! 🎉`)
    .addFields(
      { name: '🎲 Número Sorteado', value: `**${game.winningNumber}**`, inline: false },
      {
        name: `🥇 Vencedor`,
        value: `**${winner === game.challenger ? game.challengerTag : game.targetTag}**\nEscolheu: **${winnerNum}**\nDistância: **${winnerDist}**`,
        inline: true
      },
      {
        name: `🥈 Perdedor`,
        value: `**${loser === game.challenger ? game.challengerTag : game.targetTag}**\nEscolheu: **${loserNum}**\nDistância: **${loserDist}**`,
        inline: true
      },
      { name: '💰 Prêmio', value: `**+${game.amount * 2} moedas**!`, inline: false }
    );

  const channel = await game.client.channels.fetch(game.channelId).catch(() => null);
  if (channel) {
    channel.send({ embeds: [resultEmbed] }).catch(() => {});
  }

  global.wagerGames.delete(gameID);
}

async function handleNumberSelection(interaction) {
  // Para futura expansão
}
