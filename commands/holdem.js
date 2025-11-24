const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, removeCoins, addCoins } = require('../data/economy.js');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

class Card {
  constructor(suit, rank) {
    this.suit = suit;
    this.rank = rank;
  }
  toString() {
    return `${this.rank}${this.suit}`;
  }
}

function createDeck() {
  const deck = [];
  for (let suit of SUITS) {
    for (let rank of RANKS) {
      deck.push(new Card(suit, rank));
    }
  }
  return deck.sort(() => Math.random() - 0.5);
}

function getRankValue(rank) {
  const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
  return values[rank];
}

const lobbies = new Map();
const gameTimers = new Map();

module.exports = {
  name: 'holdem',
  aliases: ['texas', 'texasholdem', 'poker2'],
  description: 'Crie uma sala de Texas Hold\'em para até 4 jogadores! Use: C!holdem <buy-in>',
  
  async execute(message, args) {
    const userId = message.author.id;
    
    for (let [lobbyId, lobby] of lobbies) {
      if (lobby.leader === userId && lobby.status === 'waiting') {
        return message.reply('❌ Você já tem um lobby ativo!');
      }
    }
    
    const buyIn = parseInt(args[0]);
    
    if (!buyIn || buyIn < 100) {
      return message.reply('❌ Buy-in mínimo é 100 moedas! Use: `C!holdem <buy-in>`');
    }
    
    const userCoins = getUserCoins(userId);
    if (userCoins < buyIn) {
      return message.reply(`❌ Você não tem moedas suficientes! Seu saldo: **${userCoins}**`);
    }
    
    const lobbyId = `${userId}-${Date.now()}`;
    removeCoins(userId, buyIn);
    
    const lobby = {
      id: lobbyId,
      leader: userId,
      leaderName: message.author.username,
      buyIn,
      players: [
        { id: userId, name: message.author.username, coins: getUserCoins(userId), hand: [], stack: buyIn, bet: 0, folded: false }
      ],
      status: 'waiting',
      deck: [],
      communityCards: [],
      pot: buyIn,
      phase: 'waiting',
      currentPlayerIndex: 0,
      smallBlind: Math.floor(buyIn / 20),
      bigBlind: Math.floor(buyIn / 10)
    };
    
    lobbies.set(lobbyId, lobby);
    
    const embed = new EmbedBuilder()
      .setTitle('🎰 Lobby de Texas Hold\'em')
      .setColor(0x00AA00)
      .setDescription(`**Líder:** ${message.author.username}\n**Buy-in:** ${buyIn} moedas`)
      .addFields(
        {
          name: '👥 Jogadores',
          value: `${message.author.username}`,
          inline: false
        },
        {
          name: 'ℹ️ Informações',
          value: `Máximo: 4 jogadores\nAguardando jogadores...`,
          inline: false
        }
      )
      .setFooter({ text: `Lobby ID: ${lobbyId}` });
    
    const joinButton = new ButtonBuilder()
      .setCustomId(`holdem_join_${lobbyId}`)
      .setLabel('Entrar')
      .setStyle(ButtonStyle.Success);
    
    const startButton = new ButtonBuilder()
      .setCustomId(`holdem_start_${lobbyId}`)
      .setLabel('Iniciar Jogo')
      .setStyle(ButtonStyle.Primary);
    
    const cancelButton = new ButtonBuilder()
      .setCustomId(`holdem_cancel_${lobbyId}`)
      .setLabel('Cancelar Lobby')
      .setStyle(ButtonStyle.Danger);
    
    const row1 = new ActionRowBuilder().addComponents(joinButton, cancelButton);
    const row2 = new ActionRowBuilder().addComponents(startButton);
    
    await message.reply({ embeds: [embed], components: [row1, row2] });
  }
};

module.exports.handleInteraction = async function(interaction) {
  if (!interaction.customId.startsWith('holdem_')) return;
  
  const [, action, lobbyId] = interaction.customId.split('_');
  const lobby = lobbies.get(lobbyId);
  
  if (!lobby) {
    return interaction.reply({ content: '❌ Este lobby não existe mais!', ephemeral: true });
  }
  
  if (action === 'join') {
    const userId = interaction.user.id;
    
    if (lobby.players.some(p => p.id === userId)) {
      return interaction.reply({ content: '❌ Você já está neste jogo!', ephemeral: true });
    }
    
    if (lobby.players.length >= 4) {
      return interaction.reply({ content: '❌ O jogo está cheio!', ephemeral: true });
    }
    
    const userCoins = getUserCoins(userId);
    if (userCoins < lobby.buyIn) {
      return interaction.reply({ 
        content: `❌ Você não tem ${lobby.buyIn} moedas! Seu saldo: **${userCoins}**`,
        ephemeral: true 
      });
    }
    
    removeCoins(userId, lobby.buyIn);
    lobby.players.push({
      id: userId,
      name: interaction.user.username,
      coins: getUserCoins(userId),
      hand: [],
      stack: lobby.buyIn,
      bet: 0,
      folded: false
    });
    lobby.pot += lobby.buyIn;
    
    const playersList = lobby.players.map(p => p.name).join('\n');
    
    const embed = new EmbedBuilder()
      .setTitle('🎰 Lobby de Texas Hold\'em')
      .setColor(0x00AA00)
      .setDescription(`**Líder:** ${lobby.leaderName}\n**Buy-in:** ${lobby.buyIn} moedas\n**Pote:** ${lobby.pot} moedas`)
      .addFields(
        {
          name: '👥 Jogadores',
          value: playersList,
          inline: false
        },
        {
          name: 'ℹ️ Informações',
          value: `${lobby.players.length}/4 jogadores`,
          inline: false
        }
      )
      .setFooter({ text: `Lobby ID: ${lobbyId}` });
    
    const joinButton = new ButtonBuilder()
      .setCustomId(`holdem_join_${lobbyId}`)
      .setLabel('Entrar')
      .setStyle(ButtonStyle.Success)
      .setDisabled(lobby.players.length >= 4);
    
    const cancelButton = new ButtonBuilder()
      .setCustomId(`holdem_cancel_${lobbyId}`)
      .setLabel('Cancelar Lobby')
      .setStyle(ButtonStyle.Danger);
    
    const startButton = new ButtonBuilder()
      .setCustomId(`holdem_start_${lobbyId}`)
      .setLabel('Iniciar Jogo')
      .setStyle(ButtonStyle.Primary);
    
    const row1 = new ActionRowBuilder().addComponents(joinButton, cancelButton);
    const row2 = new ActionRowBuilder().addComponents(startButton);
    
    await interaction.update({ embeds: [embed], components: [row1, row2] });
    
  } else if (action === 'cancel') {
    if (interaction.user.id !== lobby.leader) {
      return interaction.reply({ content: '❌ Apenas o líder pode cancelar o lobby!', ephemeral: true });
    }
    
    for (let player of lobby.players) {
      addCoins(player.id, lobby.buyIn);
    }
    
    lobbies.delete(lobbyId);
    
    const embed = new EmbedBuilder()
      .setTitle('❌ Lobby Cancelado')
      .setColor(0xFF0000)
      .setDescription('O lobby foi cancelado pelo líder.\n\n✅ Moedas devolvidas para todos os jogadores!');
    
    await interaction.update({ embeds: [embed], components: [] });
    
  } else if (action === 'start') {
    if (interaction.user.id !== lobby.leader) {
      return interaction.reply({ content: '❌ Apenas o líder pode iniciar!', ephemeral: true });
    }
    
    if (lobby.players.length < 2) {
      return interaction.reply({ content: '❌ Precisa de pelo menos 2 jogadores!', ephemeral: true });
    }
    
    lobby.status = 'playing';
    lobby.deck = createDeck();
    lobby.phase = 'preflop';
    
    // Distribuir cartas
    for (let player of lobby.players) {
      player.hand = [lobby.deck.pop(), lobby.deck.pop()];
      player.folded = false;
      player.bet = 0;
    }
    
    const embed = new EmbedBuilder()
      .setTitle('🎰 Texas Hold\'em - Começou!')
      .setColor(0xFF6600)
      .setDescription(`**Fase:** Pre-Flop\n**Pote:** ${lobby.pot} moedas\n\n⏳ Bet em breve...`);
    
    for (let player of lobby.players) {
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle('🎰 Suas Cartas - Texas Hold\'em')
          .setColor(0x00AA00)
          .setDescription(`🃏 Cartas: ${player.hand[0].toString()} ${player.hand[1].toString()}`);
        
        const user = await interaction.client.users.fetch(player.id);
        await user.send({ embeds: [dmEmbed] });
      } catch (err) {
        console.log(`Erro ao enviar DM para ${player.name}`);
      }
    }
    
    await interaction.update({ embeds: [embed], components: [] });
    
    // Iniciar o jogo com delay
    setTimeout(() => startBetting(interaction.client, lobby), 2000);
  } else if (action === 'check') {
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    player.folded = false;
    await interaction.reply({ content: '✅ Check!', ephemeral: true });
    advancePhase(interaction.client, lobby);
    
  } else if (action === 'fold') {
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    player.folded = true;
    await interaction.reply({ content: '✅ Folded!', ephemeral: true });
    advancePhase(interaction.client, lobby);
  }
};

async function startBetting(client, lobby) {
  lobby.currentPlayerIndex = 0;
  showBettingRound(client, lobby);
}

async function showBettingRound(client, lobby) {
  // Pular players folded
  while (lobby.players[lobby.currentPlayerIndex]?.folded) {
    lobby.currentPlayerIndex++;
  }
  
  if (lobby.currentPlayerIndex >= lobby.players.length) {
    advancePhase(client, lobby);
    return;
  }
  
  const player = lobby.players[lobby.currentPlayerIndex];
  const channelId = lobby.messageChannelId;
  
  try {
    const user = await client.users.fetch(player.id);
    const dmEmbed = new EmbedBuilder()
      .setTitle(`🎰 Sua Vez - ${lobby.phase.toUpperCase()}`)
      .setColor(0xFF6600)
      .setDescription(`**Suas Cartas:** ${player.hand[0]} ${player.hand[1]}\n**Pote:** ${lobby.pot}\n**Seu Stack:** ${player.stack}`);
    
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`holdem_check_${lobby.id}`)
        .setLabel('Check')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`holdem_fold_${lobby.id}`)
        .setLabel('Fold')
        .setStyle(ButtonStyle.Danger)
    );
    
    await user.send({ embeds: [dmEmbed], components: [row] });
  } catch (err) {
    console.log(`Erro ao enviar DM para ${player.name}`);
  }
}

async function advancePhase(client, lobby) {
  lobby.currentPlayerIndex++;
  
  if (lobby.currentPlayerIndex >= lobby.players.length || lobby.players.filter(p => !p.folded).length <= 1) {
    // Próxima fase
    switch(lobby.phase) {
      case 'preflop':
        lobby.phase = 'flop';
        lobby.communityCards = [lobby.deck.pop(), lobby.deck.pop(), lobby.deck.pop()];
        showPhase(client, lobby);
        break;
      case 'flop':
        lobby.phase = 'turn';
        lobby.communityCards.push(lobby.deck.pop());
        showPhase(client, lobby);
        break;
      case 'turn':
        lobby.phase = 'river';
        lobby.communityCards.push(lobby.deck.pop());
        showPhase(client, lobby);
        break;
      case 'river':
        endGame(client, lobby);
        break;
    }
  } else {
    showBettingRound(client, lobby);
  }
}

async function showPhase(client, lobby) {
  const cardsStr = lobby.communityCards.map(c => c.toString()).join(' ');
  
  const activePlayers = lobby.players.filter(p => !p.folded);
  if (activePlayers.length === 1) {
    endGame(client, lobby);
    return;
  }
  
  lobby.currentPlayerIndex = 0;
  
  for (let player of lobby.players) {
    if (!player.folded) {
      try {
        const user = await client.users.fetch(player.id);
        const dmEmbed = new EmbedBuilder()
          .setTitle(`🎰 ${lobby.phase.toUpperCase()}`)
          .setColor(0xFF6600)
          .setDescription(`**Community Cards:** ${cardsStr}\n**Suas Cartas:** ${player.hand[0]} ${player.hand[1]}\n**Pote:** ${lobby.pot}`);
        await user.send({ embeds: [dmEmbed] });
      } catch (err) {}
    }
  }
  
  setTimeout(() => showBettingRound(client, lobby), 2000);
}

async function endGame(client, lobby) {
  const activePlayers = lobby.players.filter(p => !p.folded);
  
  if (activePlayers.length === 1) {
    // Alguém venceu por fold
    const winner = activePlayers[0];
    addCoins(winner.id, lobby.pot);
    
    const embed = new EmbedBuilder()
      .setTitle('🏆 Jogo Encerrado!')
      .setColor(0xFFD700)
      .setDescription(`**Vencedor:** ${winner.name}\n**Todos os outros fizeram fold!**\n**Ganhos:** ${lobby.pot} moedas`);
    
    for (let player of lobby.players) {
      try {
        const user = await client.users.fetch(player.id);
        await user.send({ embeds: [embed] });
      } catch (err) {}
    }
  } else {
    // Showdown
    const embed = new EmbedBuilder()
      .setTitle('🏆 SHOWDOWN!')
      .setColor(0xFFD700)
      .setDescription(`**Community:** ${lobby.communityCards.map(c => c.toString()).join(' ')}\n\n` +
        activePlayers.map(p => `${p.name}: ${p.hand[0]} ${p.hand[1]}`).join('\n') +
        `\n\n**Pote:** ${lobby.pot}`);
    
    for (let player of lobby.players) {
      try {
        const user = await client.users.fetch(player.id);
        await user.send({ embeds: [embed] });
      } catch (err) {}
    }
    
    // Simplicidade: split the pot entre todos
    const share = Math.floor(lobby.pot / activePlayers.length);
    for (let player of activePlayers) {
      addCoins(player.id, share);
    }
  }
  
  lobbies.delete(lobby.id);
}
