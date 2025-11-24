const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, removeCoins, addCoins } = require('../data/economy.js');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

class Card {
  constructor(suit, rank) {
    this.suit = suit;
    this.rank = rank;
  }

  get rankValue() {    return values[this.rank];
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

function drawCards(deck, count) {
  return deck.splice(0, count);
}

function getRankValue(rank) {
  const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
  return values[rank];
}

function isStraight(ranks) {
  const sorted = ranks.sort((a, b) => getRankValue(a) - getRankValue(b));
  
  // Check for wheel (A-2-3-4-5)
  if (sorted.join('') === '2345A') return true;
  
  for (let i = 1; i < sorted.length; i++) {
    if (getRankValue(sorted[i]) - getRankValue(sorted[i - 1]) !== 1) {
      return false;
    }
  }
  return true;
}

function isFlush(cards) {
  const suit = cards[0].suit;
  return cards.every(card => card.suit === suit);
}

function evaluateHand(cards) {
  const ranks = cards.map(c => c.rank);
  const rankCounts = {};
  ranks.forEach(rank => {
    rankCounts[rank] = (rankCounts[rank] || 0) + 1;
  });
  
  const counts = Object.values(rankCounts).sort((a, b) => b - a);
  const flush = isFlush(cards);
  const straight = isStraight(ranks);
  
  // Royal Flush
  if (flush && straight && ranks.includes('A') && ranks.includes('K')) {
    return { hand: 'Royal Flush', rank: 10, payout: 800 };
  }
  
  // Straight Flush
  if (flush && straight) {
    return { hand: 'Straight Flush', rank: 9, payout: 600 };
  }
  
  // Four of a Kind
  if (counts[0] === 4) {
    return { hand: 'Four of a Kind', rank: 8, payout: 400 };
  }
  
  // Full House
  if (counts[0] === 3 && counts[1] === 2) {
    return { hand: 'Full House', rank: 7, payout: 150 };
  }
  
  // Flush
  if (flush) {
    return { hand: 'Flush', rank: 6, payout: 100 };
  }
  
  // Straight
  if (straight) {
    return { hand: 'Straight', rank: 5, payout: 80 };
  }
  
  // Three of a Kind
  if (counts[0] === 3) {
    return { hand: 'Three of a Kind', rank: 4, payout: 40 };
  }
  
  // Two Pair
  if (counts[0] === 2 && counts[1] === 2) {
    return { hand: 'Two Pair', rank: 3, payout: 20 };
  }
  
  // Pair of Jacks or Higher
  if (counts[0] === 2) {
    const pair = Object.entries(rankCounts).find(([rank, count]) => count === 2)[0];
    if (getRankValue(pair) >= 11) { // J, Q, K, A
      return { hand: 'Pair of Jacks+', rank: 2, payout: 10 };
    }
  }
  
  // No Win
  return { hand: 'No Win', rank: 0, payout: 0 };
}

const activeGames = new Map();

module.exports = {
  name: 'poker',
  aliases: ['videpoker', 'vpk', 'poquer'],
  description: 'Jogue Video Poker e tente ganhar moedas! Use: C!poker <valor aposta>',
  
  async execute(message, args) {
    const userId = message.author.id;
    
    if (activeGames.has(userId)) {
      return message.reply('❌ Você já tem um jogo em andamento!');
    }
    
    const bet = parseInt(args[0]);
    
    if (!bet || bet < 100) {
      return message.reply('❌ Aposta mínima é 100 moedas! Use: `C!poker <valor>`');
    }
    
    const userCoins = getUserCoins(userId);
    if (userCoins < bet) {
      return message.reply(`❌ Você não tem moedas suficientes! Seu saldo: **${userCoins}**`);
    }
    
    // Remove coins at the start
    removeCoins(userId, bet);
    
    // Create game state
    const deck = createDeck();
    const hand = drawCards(deck, 5);
    
    activeGames.set(userId, {
      hand,
      deck,
      bet,
      step: 'discard'
    });
    
    const cardStrings = hand.map((card, idx) => `${idx + 1}. ${card}`);
    
    const embed = new EmbedBuilder()
      .setTitle('♠️ Video Poker ♠️')
      .setColor(0x00AA00)
      .setDescription(`**Sua Aposta:** ${bet} moedas\n\n**Suas Cartas:**\n${cardStrings.join('\n')}\n\nClique nos botões para descartar cartas (escolha até 5):`)
      .setFooter({ text: `Saldo antes: ${userCoins} | Aposta: ${bet}` });
    
    const buttons = [
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_0`)
        .setLabel('1️⃣')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_1`)
        .setLabel('2️⃣')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_2`)
        .setLabel('3️⃣')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_3`)
        .setLabel('4️⃣')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_4`)
        .setLabel('5️⃣')
        .setStyle(ButtonStyle.Secondary),
    ];
    
    const row1 = new ActionRowBuilder().addComponents(buttons.slice(0, 5));
    
    const row2 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`poker_deal_${userId}`)
        .setLabel('✅ Comprar Cartas')
        .setStyle(ButtonStyle.Success)
    );
    
    await message.reply({ embeds: [embed], components: [row1, row2] });
  }
};

module.exports.handleInteraction = async function(interaction) {
  if (!interaction.customId.startsWith('poker_')) return;
  
  const parts = interaction.customId.split('_');
  const action = parts[1]; // 'toggle' ou 'deal'
  const userId = parts[2]; // ID do usuário
  const index = parts[3]; // índice da carta (se existir)
  
  if (interaction.user.id !== userId) {
    return interaction.reply({ content: '❌ Este jogo não é seu!', ephemeral: true });
  }
  
  const game = activeGames.get(userId);
  if (!game) {
    return interaction.reply({ content: '❌ Jogo expirado!', ephemeral: true });
  }
  
  if (interaction.customId.includes('toggle')) {
    const cardIndex = parseInt(index);
    
    if (!game.toDiscard) game.toDiscard = new Set();
    
    if (game.toDiscard.has(cardIndex)) {
      game.toDiscard.delete(cardIndex);
    } else {
      game.toDiscard.add(cardIndex);
    }
    
    const cardStrings = game.hand.map((card, idx) => {
      const mark = game.toDiscard.has(idx) ? ' ❌' : '';
      return `${idx + 1}. ${card}${mark}`;
    });
    
    const embed = new EmbedBuilder()
      .setTitle('♠️ Video Poker ♠️')
      .setColor(0x00AA00)
      .setDescription(`**Sua Aposta:** ${game.bet} moedas\n\n**Suas Cartas:**\n${cardStrings.join('\n')}\n\n✅ = Descartar\n\nClique em ✅ Comprar Cartas quando estiver pronto!`);
    
    const buttons = [
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_0`)
        .setLabel('1️⃣')
        .setStyle(game.toDiscard.has(0) ? ButtonStyle.Danger : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_1`)
        .setLabel('2️⃣')
        .setStyle(game.toDiscard.has(1) ? ButtonStyle.Danger : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_2`)
        .setLabel('3️⃣')
        .setStyle(game.toDiscard.has(2) ? ButtonStyle.Danger : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_3`)
        .setLabel('4️⃣')
        .setStyle(game.toDiscard.has(3) ? ButtonStyle.Danger : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`poker_toggle_${userId}_4`)
        .setLabel('5️⃣')
        .setStyle(game.toDiscard.has(4) ? ButtonStyle.Danger : ButtonStyle.Secondary),
    ];
    
    const row1 = new ActionRowBuilder().addComponents(buttons);
    const row2 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`poker_deal_${userId}`)
        .setLabel('✅ Comprar Cartas')
        .setStyle(ButtonStyle.Success)
    );
    
    return interaction.update({ embeds: [embed], components: [row1, row2] });
  }
  
  if (interaction.customId.includes('deal')) {
    if (!game.toDiscard) game.toDiscard = new Set();
    
    // Replace discarded cards
    for (let idx of game.toDiscard) {
      const newCard = drawCards(game.deck, 1)[0];
      game.hand[idx] = newCard;
    }
    
    // Evaluate final hand
    const result = evaluateHand(game.hand);
    const winnings = game.bet * result.payout;
    
    const cardStrings = game.hand.map(card => card.toString());
    
    let resultColor = 0xff0000;
    let resultEmoji = '❌';
    
    if (result.payout > 0) {
      addCoins(userId, winnings);
      resultColor = 0x00ff00;
      resultEmoji = '✅';
    }
    
    const finalBalance = getUserCoins(userId);
    
    const embed = new EmbedBuilder()
      .setTitle(`${resultEmoji} ${result.hand}`)
      .setColor(resultColor)
      .setDescription(
        `**Mão Final:** ${cardStrings.join(' ')}\n\n` +
        `**Aposta:** ${game.bet} moedas\n` +
        `**Multiplicador:** ${result.payout}x\n` +
        `**Ganhos:** ${winnings} moedas\n\n` +
        `**Novo Saldo:** ${finalBalance} moedas`
      )
      .setFooter({ text: `Mão: ${result.rank}/10` });
    
    activeGames.delete(userId);
    
    return interaction.update({ embeds: [embed], components: [] });
  }
};
