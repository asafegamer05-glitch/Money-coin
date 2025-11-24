const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, addCoins, removeCoins } = require('../data/economy.js');

const activeGames = new Map();

const suits = ['♠️', '♥️', '♣️', '♦️'];
const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

class BlackjackGame {
  constructor(player1Id, player2Id, bet, mode) {
    this.player1Id = player1Id;
    this.player2Id = player2Id;
    this.bet = bet;
    this.mode = mode; // 'bot' ou 'pvp'
    this.deck = this.createDeck();
    this.player1Hand = [this.drawCard(), this.drawCard()];
    this.player2Hand = [this.drawCard(), this.drawCard()];
    this.player1Stand = false;
    this.player2Stand = false;
    this.currentTurn = player1Id;
    this.gameOver = false;
  }

  createDeck() {
    const deck = [];
    for (let suit of suits) {
      for (let value of values) {
        deck.push({ suit, value });
      }
    }
    return this.shuffle(deck);
  }

  shuffle(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  drawCard() {
    return this.deck.pop();
  }

  cardValue(card) {
    if (card.value === 'A') return 11;
    if (['J', 'Q', 'K'].includes(card.value)) return 10;
    return parseInt(card.value);
  }

  handValue(hand) {
    let value = 0;
    let aces = 0;

    for (let card of hand) {
      value += this.cardValue(card);
      if (card.value === 'A') aces++;
    }

    while (value > 21 && aces > 0) {
      value -= 10;
      aces--;
    }

    return value;
  }

  formatHand(hand, hideFirst = false) {
    if (hideFirst) {
      return `🂠 ${hand[1].value}${hand[1].suit}`;
    }
    return hand.map(card => `${card.value}${card.suit}`).join(' ');
  }

  hit(playerId) {
    if (playerId === this.player1Id) {
      this.player1Hand.push(this.drawCard());
      if (this.handValue(this.player1Hand) >= 21) {
        this.player1Stand = true;
        this.switchTurn();
      }
    } else {
      this.player2Hand.push(this.drawCard());
      if (this.handValue(this.player2Hand) >= 21) {
        this.player2Stand = true;
      }
    }
  }

  stand(playerId) {
    if (playerId === this.player1Id) {
      this.player1Stand = true;
      this.switchTurn();
    } else {
      this.player2Stand = true;
    }
  }

  switchTurn() {
    if (this.mode === 'pvp') {
      this.currentTurn = this.currentTurn === this.player1Id ? this.player2Id : this.player1Id;
    }
  }

  botPlay() {
    while (this.handValue(this.player2Hand) < 17) {
      this.player2Hand.push(this.drawCard());
    }
    this.player2Stand = true;
  }

  checkWinner() {
    const p1Value = this.handValue(this.player1Hand);
    const p2Value = this.handValue(this.player2Hand);

    if (p1Value > 21 && p2Value > 21) {
      return 'tie';
    } else if (p1Value > 21) {
      return 'player2';
    } else if (p2Value > 21) {
      return 'player1';
    } else if (p1Value > p2Value) {
      return 'player1';
    } else if (p2Value > p1Value) {
      return 'player2';
    } else {
      return 'tie';
    }
  }

  isGameOver() {
    if (this.mode === 'bot') {
      return this.player1Stand;
    }
    return this.player1Stand && this.player2Stand;
  }
}

module.exports = {
  name: 'blackjack',
  aliases: ['bj', '21'],
  description: 'Jogue Blackjack contra o bot ou contra outro jogador!',
  
  execute: async function(message, args) {
    const userId = message.author.id;

    if (activeGames.has(userId)) {
      return message.reply('❌ Você já está em um jogo! Termine ele primeiro.');
    }

    const mode = args[0]?.toLowerCase();
    
    if (!mode || !['bot', 'pvp'].includes(mode)) {
      const helpEmbed = new EmbedBuilder()
        .setTitle('🃏 BLACKJACK - Como Jogar')
        .setColor(0x2ecc71)
        .setDescription(
          '**Objetivo:** Chegar o mais próximo de 21 sem ultrapassar!\n\n' +
          '**Modos de Jogo:**\n' +
          '🤖 `C!blackjack bot [valor]` - Jogar contra o bot\n' +
          '👥 `C!blackjack pvp @jogador [valor]` - Jogar contra outro jogador\n\n' +
          '**Valores das Cartas:**\n' +
          '• A = 11 (ou 1 se passar de 21)\n' +
          '• J, Q, K = 10\n' +
          '• 2-10 = valor da carta\n\n' +
          '**Aposta mínima:** 50 moedas'
        )
        .setFooter({ text: 'Boa sorte! 🍀' });
      
      return message.reply({ embeds: [helpEmbed] });
    }

    if (mode === 'bot') {
      const bet = parseInt(args[1]);
      
      if (!bet || bet < 50) {
        return message.reply('❌ Use: `C!blackjack bot [valor]` (mínimo: 50 moedas)');
      }

      const userCoins = getUserCoins(userId);
      if (userCoins < bet) {
        return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
      }

      removeCoins(userId, bet);

      const game = new BlackjackGame(userId, 'bot', bet, 'bot');
      activeGames.set(userId, game);

      await sendGameEmbed(message, game);
    } else if (mode === 'pvp') {
      const opponent = message.mentions.users.first();
      const bet = parseInt(args[2]);

      if (!opponent) {
        return message.reply('❌ Use: `C!blackjack pvp @jogador [valor]`');
      }

      if (opponent.id === userId) {
        return message.reply('❌ Você não pode jogar contra si mesmo!');
      }

      if (opponent.bot) {
        return message.reply('❌ Você não pode jogar contra um bot! Use `C!blackjack bot [valor]`');
      }

      if (!bet || bet < 50) {
        return message.reply('❌ Use: `C!blackjack pvp @jogador [valor]` (mínimo: 50 moedas)');
      }

      const userCoins = getUserCoins(userId);
      const opponentCoins = getUserCoins(opponent.id);

      if (userCoins < bet) {
        return message.reply(`❌ Você não tem moedas suficientes! Você tem **${userCoins} moedas**.`);
      }

      if (opponentCoins < bet) {
        return message.reply(`❌ ${opponent.username} não tem moedas suficientes para essa aposta!`);
      }

      if (activeGames.has(opponent.id)) {
        return message.reply(`❌ ${opponent.username} já está em um jogo!`);
      }

      removeCoins(userId, bet);
      removeCoins(opponent.id, bet);

      const game = new BlackjackGame(userId, opponent.id, bet, 'pvp');
      activeGames.set(userId, game);
      activeGames.set(opponent.id, game);

      await sendGameEmbed(message, game);
    }
  }
};

async function sendGameEmbed(message, game, gameMessage = null) {
  const p1Value = game.handValue(game.player1Hand);
  const p2Value = game.handValue(game.player2Hand);

  let description = '';
  
  if (game.mode === 'bot') {
    description = 
      `**Sua mão:** ${game.formatHand(game.player1Hand)} = **${p1Value}**\n` +
      `**Mão do Bot:** ${game.player1Stand ? game.formatHand(game.player2Hand) : game.formatHand(game.player2Hand, true)}${game.player1Stand ? ` = **${p2Value}**` : ''}\n\n` +
      `💰 **Aposta:** ${game.bet} moedas`;
  } else {
    const player1 = await message.client.users.fetch(game.player1Id);
    const player2 = await message.client.users.fetch(game.player2Id);
    
    description = 
      `**${player1.username}:** ${game.formatHand(game.player1Hand)} = **${p1Value}** ${game.player1Stand ? '✋ PAROU' : ''}\n` +
      `**${player2.username}:** ${game.formatHand(game.player2Hand)} = **${p2Value}** ${game.player2Stand ? '✋ PAROU' : ''}\n\n` +
      `💰 **Aposta de cada:** ${game.bet} moedas\n` +
      `🎯 **Vez de:** ${game.currentTurn === game.player1Id ? player1.username : player2.username}`;
  }

  if (game.isGameOver()) {
    if (game.mode === 'bot') {
      game.botPlay();
    }
    
    const winner = game.checkWinner();
    let resultText = '';
    
    if (winner === 'player1') {
      addCoins(game.player1Id, game.bet * 2);
      resultText = `\n\n🎉 **VOCÊ GANHOU! +${game.bet} moedas**`;
    } else if (winner === 'player2') {
      if (game.mode === 'bot') {
        resultText = `\n\n❌ **O BOT GANHOU! -${game.bet} moedas**`;
      } else {
        addCoins(game.player2Id, game.bet * 2);
        const player2 = await message.client.users.fetch(game.player2Id);
        resultText = `\n\n🎉 **${player2.username.toUpperCase()} GANHOU!**`;
      }
    } else {
      addCoins(game.player1Id, game.bet);
      if (game.mode === 'pvp') {
        addCoins(game.player2Id, game.bet);
      }
      resultText = '\n\n🤝 **EMPATE! Apostas devolvidas**';
    }

    description += resultText;

    const embed = new EmbedBuilder()
      .setTitle('🃏 BLACKJACK - RESULTADO FINAL')
      .setColor(winner === 'player1' ? 0x00ff00 : winner === 'tie' ? 0xffff00 : 0xff0000)
      .setDescription(description)
      .setTimestamp();

    activeGames.delete(game.player1Id);
    if (game.mode === 'pvp') {
      activeGames.delete(game.player2Id);
    }

    if (gameMessage) {
      await gameMessage.edit({ embeds: [embed], components: [] });
    } else {
      return message.reply({ embeds: [embed] });
    }
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle('🃏 BLACKJACK')
    .setColor(0x2ecc71)
    .setDescription(description)
    .setFooter({ text: 'Hit = Pegar carta | Stand = Parar' })
    .setTimestamp();

  const currentPlayerId = game.currentTurn || game.player1Id;
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`bj_hit_${currentPlayerId}`)
        .setLabel('HIT 🎴')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`bj_stand_${currentPlayerId}`)
        .setLabel('STAND ✋')
        .setStyle(ButtonStyle.Danger)
    );

  let reply;
  if (gameMessage) {
    await gameMessage.edit({ embeds: [embed], components: [row] });
    reply = gameMessage;
  } else {
    reply = await message.reply({ embeds: [embed], components: [row] });
  }

  const player1Id = game.player1Id;
  const collector = reply.createMessageComponentCollector({ time: 120000 });

  collector.on('collect', async interaction => {
    try {
      await interaction.deferUpdate();
    } catch (err) {
      console.error('Erro ao defer update:', err);
      return;
    }

    const currentGame = activeGames.get(player1Id);
    if (!currentGame) return;

    const [action, , playerId] = interaction.customId.split('_');

    if (interaction.user.id !== currentGame.currentTurn && currentGame.mode !== 'bot') {
      return;
    }

    if (currentGame.mode === 'bot' && interaction.user.id !== player1Id) {
      return;
    }

    if (action === 'hit') {
      currentGame.hit(interaction.user.id);
    } else if (action === 'stand') {
      currentGame.stand(interaction.user.id);
    }

    if (currentGame.isGameOver()) {
      collector.stop();
    }
    
    await sendGameEmbed(message, currentGame, reply);
  });

  collector.on('end', () => {
    if (activeGames.has(player1Id)) {
      const currentGame = activeGames.get(player1Id);
      addCoins(currentGame.player1Id, currentGame.bet);
      if (currentGame.mode === 'pvp') {
        addCoins(currentGame.player2Id, currentGame.bet);
      }
      activeGames.delete(currentGame.player1Id);
      if (currentGame.mode === 'pvp') {
        activeGames.delete(currentGame.player2Id);
      }
      message.channel.send('⏱️ Tempo esgotado! Apostas devolvidas.');
    }
  });
}
