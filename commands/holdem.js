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

function evaluatePokerHand(cards) {
  const ranks = cards.map(c => c.rank);
  const rankCounts = {};
  ranks.forEach(rank => {
    rankCounts[rank] = (rankCounts[rank] || 0) + 1;
  });

  const counts = Object.values(rankCounts).sort((a, b) => b - a);
  const rankValues = ranks.map(r => getRankValue(r)).sort((a, b) => b - a);
  
  // Flush
  const suits = {};
  cards.forEach(c => suits[c.suit] = (suits[c.suit] || 0) + 1);
  const isFlush = Object.values(suits).some(c => c === 5);
  
  // Straight
  const sortedUnique = [...new Set(rankValues)].sort((a, b) => a - b);
  let isStraight = false;
  let straightHigh = 0;
  
  if (sortedUnique.length >= 5) {
    for (let i = 0; i <= sortedUnique.length - 5; i++) {
      let straight = true;
      for (let j = 1; j < 5; j++) {
        if (sortedUnique[i + j] - sortedUnique[i + j - 1] !== 1) {
          straight = false;
          break;
        }
      }
      if (straight) {
        isStraight = true;
        straightHigh = sortedUnique[i + 4];
      }
    }
  }
  
  // Wheel (A-2-3-4-5)
  if (sortedUnique.includes(14) && sortedUnique.includes(2) && sortedUnique.includes(3) && 
      sortedUnique.includes(4) && sortedUnique.includes(5)) {
    isStraight = true;
    straightHigh = 5;
  }
  
  const getHandRank = (counts) => {
    if (counts[0] === 4) return 7; // Four of a kind
    if (counts[0] === 3 && counts[1] === 2) return 6; // Full house
    if (counts[0] === 3) return 3; // Three of a kind
    if (counts[0] === 2 && counts[1] === 2) return 2; // Two pair
    if (counts[0] === 2) return 1; // Pair
    return 0; // High card
  };

  // Determine hand rank
  if (isFlush && isStraight) {
    return { rank: 8, type: 'Straight Flush', high: straightHigh, kickers: rankValues };
  }
  if (counts[0] === 4) {
    return { rank: 7, type: 'Four of a Kind', high: getRankValue(Object.entries(rankCounts).find(([r, c]) => c === 4)[0]), kickers: rankValues };
  }
  if (counts[0] === 3 && counts[1] === 2) {
    return { rank: 6, type: 'Full House', high: getRankValue(Object.entries(rankCounts).find(([r, c]) => c === 3)[0]), kickers: rankValues };
  }
  if (isFlush) {
    return { rank: 5, type: 'Flush', high: rankValues[0], kickers: rankValues };
  }
  if (isStraight) {
    return { rank: 4, type: 'Straight', high: straightHigh, kickers: rankValues };
  }
  if (counts[0] === 3) {
    return { rank: 3, type: 'Three of a Kind', high: getRankValue(Object.entries(rankCounts).find(([r, c]) => c === 3)[0]), kickers: rankValues };
  }
  if (counts[0] === 2 && counts[1] === 2) {
    return { rank: 2, type: 'Two Pair', high: rankValues[0], kickers: rankValues };
  }
  if (counts[0] === 2) {
    return { rank: 1, type: 'Pair', high: getRankValue(Object.entries(rankCounts).find(([r, c]) => c === 2)[0]), kickers: rankValues };
  }
  return { rank: 0, type: 'High Card', high: rankValues[0], kickers: rankValues };
}

function getBestHand(holeCards, communityCards) {
  const allCards = [...holeCards, ...communityCards];
  
  function combinations(arr, r) {
    if (r === 1) return arr.map(v => [v]);
    let result = [];
    for (let i = 0; i < arr.length; i++) {
      const head = arr[i];
      const rest = combinations(arr.slice(i + 1), r - 1);
      for (let combo of rest) {
        result.push([head, ...combo]);
      }
    }
    return result;
  }
  
  const allCombos = combinations(allCards, 5);
  let bestHand = null;
  
  for (let combo of allCombos) {
    const handEval = evaluatePokerHand(combo);
    if (!bestHand || compareHands(handEval, bestHand) > 0) {
      bestHand = handEval;
    }
  }
  
  return bestHand;
}

function compareHands(hand1, hand2) {
  if (hand1.rank !== hand2.rank) return hand1.rank - hand2.rank;
  if (hand1.high !== hand2.high) return hand1.high - hand2.high;
  
  for (let i = 0; i < hand1.kickers.length; i++) {
    if (hand1.kickers[i] !== hand2.kickers[i]) {
      return hand1.kickers[i] - hand2.kickers[i];
    }
  }
  return 0;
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
        { id: userId, name: message.author.username, coins: getUserCoins(userId), hand: [], stack: buyIn, currentBet: 0, folded: false }
      ],
      status: 'waiting',
      deck: [],
      communityCards: [],
      pot: buyIn,
      phase: 'waiting',
      currentPlayerIndex: 0,
      roundBet: 0,
      lastAggressorIndex: -1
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
  
  const parts = interaction.customId.split('_');
  const lobbyId = parts[parts.length - 1]; // O lobby ID é sempre o último elemento
  const lobby = lobbies.get(lobbyId);
  
  if (!lobby) {
    return interaction.reply({ content: '❌ Este lobby não existe mais!', ephemeral: true });
  }
  
  const action = parts[1];
  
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
      currentBet: 0,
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
      player.currentBet = 0;
    }
    
    lobby.roundBet = 0;
    lobby.lastAggressorIndex = -1;
    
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
    if (player.currentBet < lobby.roundBet) {
      return interaction.reply({ content: '❌ Você precisa igualar a aposta ou fazer fold!', ephemeral: true });
    }
    await interaction.reply({ content: '✅ Check!', ephemeral: true });
    advanceBetting(interaction.client, lobby);
    
  } else if (action === 'fold') {
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    player.folded = true;
    await interaction.reply({ content: '✅ Folded!', ephemeral: true });
    advanceBetting(interaction.client, lobby);
    
  } else if (action === 'call') {
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    const amountNeeded = lobby.roundBet - player.currentBet;
    if (player.stack < amountNeeded) {
      return interaction.reply({ content: `❌ Você não tem moedas suficientes! Precisa de ${amountNeeded}`, ephemeral: true });
    }
    player.stack -= amountNeeded;
    player.currentBet = lobby.roundBet;
    lobby.pot += amountNeeded;
    await interaction.reply({ content: `✅ Call! +${amountNeeded} moedas`, ephemeral: true });
    advanceBetting(interaction.client, lobby);
    
  } else if (action === 'bet') {
    const betAmount = parseInt(parts[2]);
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    if (player.stack < betAmount || betAmount <= 0) {
      return interaction.reply({ content: '❌ Aposta inválida!', ephemeral: true });
    }
    player.stack -= betAmount;
    player.currentBet = betAmount;
    lobby.pot += betAmount;
    lobby.roundBet = betAmount;
    lobby.lastAggressorIndex = lobby.currentPlayerIndex;
    await interaction.reply({ content: `✅ Bet ${betAmount} moedas!`, ephemeral: true });
    advanceBetting(interaction.client, lobby);
    
  } else if (action === 'raise') {
    const raiseAmount = parseInt(parts[2]);
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    if (player.stack < raiseAmount) {
      return interaction.reply({ content: '❌ Você não tem moedas suficientes!', ephemeral: true });
    }
    if (raiseAmount <= lobby.roundBet && lobby.roundBet > 0) {
      return interaction.reply({ content: '❌ Raise deve ser maior que a aposta atual!', ephemeral: true });
    }
    const toAdd = raiseAmount - player.currentBet;
    player.stack -= toAdd;
    player.currentBet = raiseAmount;
    lobby.pot += toAdd;
    lobby.roundBet = raiseAmount;
    lobby.lastAggressorIndex = lobby.currentPlayerIndex;
    await interaction.reply({ content: `✅ Raise para ${raiseAmount} moedas!`, ephemeral: true });
    advanceBetting(interaction.client, lobby);
    
  } else if (action === 'allin') {
    const player = lobby.players[lobby.currentPlayerIndex];
    if (interaction.user.id !== player.id) {
      return interaction.reply({ content: '❌ Não é sua vez!', ephemeral: true });
    }
    if (player.stack <= 0) {
      return interaction.reply({ content: '❌ Você não tem moedas para all-in!', ephemeral: true });
    }
    const allInAmount = player.stack;
    const toAdd = allInAmount;
    player.stack = 0;
    player.currentBet += toAdd;
    lobby.pot += toAdd;
    if (player.currentBet > lobby.roundBet) {
      lobby.roundBet = player.currentBet;
      lobby.lastAggressorIndex = lobby.currentPlayerIndex;
    }
    await interaction.reply({ content: `✅ All-in com ${allInAmount} moedas! 🎰`, ephemeral: true });
    advanceBetting(interaction.client, lobby);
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
  
  try {
    const user = await client.users.fetch(player.id);
    const dmEmbed = new EmbedBuilder()
      .setTitle(`🎰 Sua Vez - ${lobby.phase.toUpperCase()}`)
      .setColor(0xFF6600)
      .setDescription(`**Suas Cartas:** ${player.hand[0]} ${player.hand[1]}\n**Pote Total:** ${lobby.pot}\n**Seu Stack:** ${player.stack}\n**Aposta da Rodada:** ${lobby.roundBet}`);
    
    const buttons = [
      new ButtonBuilder()
        .setCustomId(`holdem_fold_${lobby.id}`)
        .setLabel('Fold')
        .setStyle(ButtonStyle.Danger)
    ];
    
    if (player.currentBet >= lobby.roundBet && lobby.roundBet > 0) {
      buttons.push(new ButtonBuilder()
        .setCustomId(`holdem_check_${lobby.id}`)
        .setLabel('Check')
        .setStyle(ButtonStyle.Primary));
    } else if (lobby.roundBet > 0) {
      const amountNeeded = lobby.roundBet - player.currentBet;
      buttons.push(new ButtonBuilder()
        .setCustomId(`holdem_call_${lobby.id}`)
        .setLabel(`Call (${amountNeeded})`)
        .setStyle(ButtonStyle.Success));
    } else {
      buttons.push(new ButtonBuilder()
        .setCustomId(`holdem_check_${lobby.id}`)
        .setLabel('Check')
        .setStyle(ButtonStyle.Primary));
      const betAmount = Math.max(1, Math.min(100, player.stack));
      buttons.push(new ButtonBuilder()
        .setCustomId(`holdem_bet_${betAmount}_${lobby.id}`)
        .setLabel(`Bet ${betAmount}`)
        .setStyle(ButtonStyle.Success));
    }
    
    // Raise inteligente
    let raiseAmount;
    if (lobby.roundBet === 0) {
      raiseAmount = Math.max(1, Math.min(200, player.stack)); // 2x bet se nenhuma aposta foi feita
    } else {
      raiseAmount = Math.max(1, Math.min(Math.floor(lobby.roundBet * 2), player.stack)); // 2x da aposta atual
    }
    
    buttons.push(new ButtonBuilder()
      .setCustomId(`holdem_raise_${raiseAmount}_${lobby.id}`)
      .setLabel(`Raise ${raiseAmount}`)
      .setStyle(ButtonStyle.Secondary));
    
    // All-in button
    if (player.stack > 0) {
      buttons.push(new ButtonBuilder()
        .setCustomId(`holdem_allin_${lobby.id}`)
        .setLabel(`All-in (${player.stack})`)
        .setStyle(ButtonStyle.Danger));
    }
    
    const row1 = new ActionRowBuilder().addComponents(buttons.slice(0, 3));
    const row2 = new ActionRowBuilder().addComponents(buttons.slice(3));
    
    const components = row2.components.length > 0 ? [row1, row2] : [row1];
    await user.send({ embeds: [dmEmbed], components });
  } catch (err) {
    console.log(`Erro ao enviar DM para ${player.name}`);
  }
}

async function advanceBetting(client, lobby) {
  lobby.currentPlayerIndex++;
  
  // Pular players folded
  while (lobby.players[lobby.currentPlayerIndex]?.folded) {
    lobby.currentPlayerIndex++;
  }
  
  const activePlayers = lobby.players.filter(p => !p.folded);
  
  // Verificar se só falta um jogador ou se voltou ao agressor
  if (activePlayers.length === 1 || (lobby.currentPlayerIndex >= lobby.players.length && lobby.lastAggressorIndex >= 0)) {
    // Próxima fase
    lobby.currentPlayerIndex = 0;
    lobby.roundBet = 0;
    for (let p of lobby.players) p.currentBet = 0;
    advancePhase(client, lobby);
  } else if (lobby.currentPlayerIndex >= lobby.players.length) {
    lobby.currentPlayerIndex = 0;
    showBettingRound(client, lobby);
  } else {
    showBettingRound(client, lobby);
  }
}

async function advancePhase(client, lobby) {
  const activePlayers = lobby.players.filter(p => !p.folded);
  
  if (activePlayers.length <= 1) {
    endGame(client, lobby);
    return;
  }
  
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
    // Showdown - Comparar mãos
    const playerHands = activePlayers.map(p => ({
      player: p,
      bestHand: getBestHand(p.hand, lobby.communityCards)
    }));
    
    // Ordenar por melhor mão
    playerHands.sort((a, b) => compareHands(b.bestHand, a.bestHand));
    const winner = playerHands[0];
    
    addCoins(winner.player.id, lobby.pot);
    
    const resultStr = playerHands.map((ph, idx) => 
      `${idx + 1}. **${ph.player.name}**: ${ph.bestHand.type}`
    ).join('\n');
    
    const embed = new EmbedBuilder()
      .setTitle('🏆 SHOWDOWN - RESULTADO!')
      .setColor(0xFFD700)
      .setDescription(`**Community:** ${lobby.communityCards.map(c => c.toString()).join(' ')}\n\n**Mãos:**\n${resultStr}\n\n🏆 **Vencedor:** ${winner.player.name}\n**Ganhos:** ${lobby.pot} moedas`);
    
    for (let player of lobby.players) {
      try {
        const user = await client.users.fetch(player.id);
        await user.send({ embeds: [embed] });
      } catch (err) {}
    }
  }
  
  lobbies.delete(lobby.id);
}
