const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

const activeDuels = new Map();

module.exports = {
  name: 'cassino',
  aliases: ['duelo', 'duel', 'cassino-duelo'],
  description: 'Desafie alguém para um duelo de cassino',
  
  async execute(message, args) {
    const userId = message.author.id;
    const userCoins = getUserCoins(userId);

    if (args.length < 2) {
      return message.reply('❌ Use: `C!cassino @user [valor inicial]`\n\nExemplo: `C!cassino @amigo 100`');
    }

    const mention = message.mentions.users.first();
    if (!mention) {
      return message.reply('❌ Você precisa mencionar alguém!');
    }

    if (mention.id === userId) {
      return message.reply('❌ Você não pode desafiar a si mesmo!');
    }

    if (mention.bot) {
      return message.reply('❌ Você não pode desafiar um bot!');
    }

    const initialBet = parseInt(args[1]);
    if (isNaN(initialBet) || initialBet <= 0) {
      return message.reply('❌ Digite um valor válido!');
    }

    if (userCoins < initialBet) {
      return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
    }

    const targetCoins = getUserCoins(mention.id);
    if (targetCoins < initialBet) {
      return message.reply(`❌ ${mention.username} não tem **${initialBet} moedas**!`);
    }

    const duelID = `${userId}_${mention.id}_${Date.now()}`;

    const acceptRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`cassino_accept_${duelID}`)
          .setLabel('✅ Aceitar')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`cassino_reject_${duelID}`)
          .setLabel('❌ Recusar')
          .setStyle(ButtonStyle.Danger)
      );

    const embed = new EmbedBuilder()
      .setTitle('🎰 DUELO DE CASSINO! 🎰')
      .setColor(0xFFD700)
      .setDescription(`${message.author} desafiou ${mention} para um duelo de cassino!`)
      .addFields(
        { name: '💰 Aposta Inicial', value: `**${initialBet} moedas**`, inline: true },
        { name: '⚠️ Risco', value: '**50% de chance de perder tudo em cada turno!**', inline: true },
        { name: '📝 Como Funciona', value: 'Cada jogador na sua vez pode:\n1️⃣ Adicionar mais dinheiro\n2️⃣ Passar turno (50% de risco!)\n⏱️ Máximo 50 turnos!' }
      )
      .setFooter({ text: `${mention.username}, você tem 60 segundos para decidir!` });

    await message.reply({ embeds: [embed], components: [acceptRow] });

    activeDuels.set(duelID, {
      challenger: userId,
      challengerTag: message.author.username,
      target: mention.id,
      targetTag: mention.username,
      initialBet: initialBet,
      bets: { [userId]: initialBet, [mention.id]: initialBet },
      currentTurn: userId,
      totalPot: initialBet * 2,
      expiresAt: Date.now() + 60000,
      client: message.client
    });

    setTimeout(() => {
      activeDuels.delete(duelID);
    }, 61000);
  },

  handleInteraction(interaction) {
    if (!interaction.isButton()) return;

    if (interaction.customId.startsWith('cassino_accept_')) {
      handleDuelAccept(interaction, activeDuels);
    } else if (interaction.customId.startsWith('cassino_reject_')) {
      handleDuelReject(interaction, activeDuels);
    } else if (interaction.customId.startsWith('cassino_turn_')) {
      handleTurnAction(interaction, activeDuels);
    }
  }
};

async function handleDuelAccept(interaction, activeDuels) {
  const duelID = interaction.customId.replace('cassino_accept_', '');
  const duel = activeDuels.get(duelID);

  if (!duel) {
    return interaction.reply({ content: '❌ Este duelo expirou!', ephemeral: true });
  }

  if (interaction.user.id !== duel.target) {
    return interaction.reply({ content: '❌ Apenas o desafiado pode aceitar!', ephemeral: true });
  }

  await interaction.deferUpdate();
  
  removeCoins(duel.challenger, duel.initialBet);
  removeCoins(duel.target, duel.initialBet);

  startCasinoDuel(duel, interaction, activeDuels);
  activeDuels.delete(duelID);
}

async function handleDuelReject(interaction, activeDuels) {
  const duelID = interaction.customId.replace('cassino_reject_', '');
  const duel = activeDuels.get(duelID);

  if (!duel) {
    return interaction.reply({ content: '❌ Este duelo expirou!', ephemeral: true });
  }

  if (interaction.user.id !== duel.target) {
    return interaction.reply({ content: '❌ Apenas o desafiado pode recusar!', ephemeral: true });
  }

  const embed = new EmbedBuilder()
    .setTitle('❌ Duelo Recusado')
    .setColor(0xFF0000)
    .setDescription(`${interaction.user} recusou o duelo!`);

  await interaction.update({ embeds: [embed], components: [] });
  activeDuels.delete(duelID);
}

async function startCasinoDuel(duel, interaction, activeDuels) {
  const turnEmbed = new EmbedBuilder()
    .setTitle('🎰 DUELO INICIADO! 🎰')
    .setColor(0xFFD700)
    .setDescription(`**${duel.challengerTag}** vs **${duel.targetTag}**`)
    .addFields(
      { name: '💰 Pote Total', value: `**${duel.totalPot} moedas**`, inline: false },
      { name: '🎯 Turno Atual', value: `**${duel.currentTurn === duel.challenger ? duel.challengerTag : duel.targetTag}**`, inline: true },
      { name: '⚠️ Risco', value: '**20% de chance de perder tudo!**', inline: true }
    );

  const turnRow = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`cassino_turn_add_${interaction.id}_${duel.challenger}_${duel.target}`)
        .setLabel('➕ Adicionar 100')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`cassino_turn_pass_${interaction.id}_${duel.challenger}_${duel.target}`)
        .setLabel('🎲 Passar Turno')
        .setStyle(ButtonStyle.Danger)
    );

  await interaction.editReply({ embeds: [turnEmbed], components: [turnRow] });

  global.casinoDuels = global.casinoDuels || new Map();
  duel.turnCount = 0;
  duel.maxTurns = 50;
  global.casinoDuels.set(interaction.id, duel);
}

async function handleTurnAction(interaction, activeDuels) {
  const parts = interaction.customId.split('_');
  const action = parts[2];
  const messageId = parts[3];
  const challenger = parts[4];
  const target = parts[5];

  global.casinoDuels = global.casinoDuels || new Map();
  const duel = global.casinoDuels.get(messageId);

  if (!duel) {
    return interaction.reply({ content: '❌ Duelo não encontrado!', ephemeral: true });
  }

  if (interaction.user.id !== duel.currentTurn) {
    return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
  }

  await interaction.deferUpdate();

  if (action === 'add') {
    // Adicionar mais 100 moedas
    duel.bets[interaction.user.id] = (duel.bets[interaction.user.id] || 0) + 100;
    duel.totalPot += 100;

    const updateEmbed = new EmbedBuilder()
      .setTitle('🎰 DUELO DE CASSINO 🎰')
      .setColor(0xFFD700)
      .setDescription(`**${duel.challengerTag}** vs **${duel.targetTag}**`)
      .addFields(
        { name: '💰 Pote Total', value: `**${duel.totalPot} moedas**`, inline: false },
        { name: '🎯 Turno Atual', value: `**${interaction.user.username}** adicionou 100 moedas!`, inline: false }
      );

    const turnRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`cassino_turn_add_${messageId}_${challenger}_${target}`)
          .setLabel('➕ Adicionar 100')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`cassino_turn_pass_${messageId}_${challenger}_${target}`)
          .setLabel('🎲 Passar Turno')
          .setStyle(ButtonStyle.Danger)
      );

    await interaction.editReply({ embeds: [updateEmbed], components: [turnRow] });

  } else if (action === 'pass') {
    duel.turnCount++;

    // Verificar se atingiu o limite de turnos
    if (duel.turnCount >= duel.maxTurns) {
      // Quem tem mais moedas apostadas ganha
      const chalBet = duel.bets[duel.challenger] || 0;
      const targBet = duel.bets[duel.target] || 0;
      const winner = chalBet > targBet ? duel.challenger : duel.target;
      const winnerTag = chalBet > targBet ? duel.challengerTag : duel.targetTag;

      removeCoins(duel.challenger, duel.bets[duel.challenger]);
      removeCoins(duel.target, duel.bets[duel.target]);
      addCoins(winner, duel.totalPot);

      const limitEmbed = new EmbedBuilder()
        .setTitle('⏱️ LIMITE DE TURNOS ATINGIDO!')
        .setColor(0xFFFF00)
        .setDescription(`Após **${duel.turnCount} turnos**, o duelo terminou!`)
        .addFields(
          { name: '🏆 Vencedor', value: `**${winnerTag}** ganhou **${duel.totalPot} moedas**!`, inline: false },
          { name: '📊 Aposta do Vencedor', value: `**${chalBet > targBet ? chalBet : targBet} moedas**`, inline: true }
        );

      await interaction.editReply({ embeds: [limitEmbed], components: [] });
      global.casinoDuels.delete(messageId);
      return;
    }

    // 50% de chance de perder
    const chancePerder = Math.random() * 100 < 50;

    if (chancePerder) {
      // Perdeu!
      const winner = duel.currentTurn === duel.challenger ? duel.target : duel.challenger;
      const winnerTag = duel.currentTurn === duel.challenger ? duel.targetTag : duel.challengerTag;
      const loserTag = duel.currentTurn === duel.challenger ? duel.challengerTag : duel.targetTag;

      removeCoins(duel.currentTurn, duel.bets[duel.currentTurn]);
      addCoins(winner, duel.totalPot);

      const loseEmbed = new EmbedBuilder()
        .setTitle('💥 VOCÊ PERDEU! 💥')
        .setColor(0xFF0000)
        .setDescription(`**${winnerTag}** VENCEU o duelo!`)
        .addFields(
          { name: '😭 Infeliz do Perdedor', value: `**${loserTag}** perdeu **${duel.bets[duel.currentTurn]} moedas**!`, inline: true },
          { name: '🏆 Vencedor Feliz', value: `**${winnerTag}** ganhou **${duel.totalPot} moedas**! 🎉`, inline: true }
        );

      await interaction.editReply({ embeds: [loseEmbed], components: [] });
      global.casinoDuels.delete(messageId);

    } else {
      // Não perdeu, passa pro outro
      duel.currentTurn = duel.currentTurn === duel.challenger ? duel.target : duel.challenger;

      const passEmbed = new EmbedBuilder()
        .setTitle('🎰 DUELO DE CASSINO 🎰')
        .setColor(0xFFD700)
        .setDescription(`**${duel.challengerTag}** vs **${duel.targetTag}**`)
        .addFields(
          { name: '💰 Pote Total', value: `**${duel.totalPot} moedas**`, inline: false },
          { name: '✅ Sorte!', value: `**${interaction.user.username}** não perdeu! Turno passou!`, inline: false },
          { name: '🎯 Próximo Turno', value: `**${duel.currentTurn === duel.challenger ? duel.challengerTag : duel.targetTag}**`, inline: true },
          { name: '📊 Turnos Jogados', value: `**${duel.turnCount}/${duel.maxTurns}**`, inline: true }
        );

      const turnRow = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId(`cassino_turn_add_${messageId}_${duel.challenger}_${duel.target}`)
            .setLabel('➕ Adicionar 100')
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId(`cassino_turn_pass_${messageId}_${duel.challenger}_${duel.target}`)
            .setLabel('🎲 Passar Turno')
            .setStyle(ButtonStyle.Danger)
        );

      await interaction.editReply({ embeds: [passEmbed], components: [turnRow] });
    }
  }
}
