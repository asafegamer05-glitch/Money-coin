const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { getUserCoins, removeCoins, addCoins } = require('../data/economy.js');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

class Card {
  constructor(suit, rank) {
    this.suit = suit;
    this.rank = rank;
  }

  get rankValue() {
    const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    return values[this.rank];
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

function isStraight(ranks) {
  const sorted = ranks.map(r => getRankValue(r)).sort((a, b) => a - b);
  const unique = [...new Set(sorted)];
  
  if (unique.length < 5) return false;
  
  for (let i = 0; i <= unique.length - 5; i++) {
    let isStraight = true;
    for (let j = 1; j < 5; j++) {
      if (unique[i + j] - unique[i + j - 1] !== 1) {
        isStraight = false;
        break;
      }
    }
    if (isStraight) return true;
  }
  
  return false;
}

function isFlush(cards) {
  const suitCounts = {};
  cards.forEach(card => {
    suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  });
  return Object.values(suitCounts).some(count => count >= 5);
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
  
  if (straight && flush) return 8; // Straight Flush
  if (counts[0] === 4) return 7; // Four of a Kind
  if (counts[0] === 3 && counts[1] === 2) return 6; // Full House
  if (flush) return 5; // Flush
  if (straight) return 4; // Straight
  if (counts[0] === 3) return 3; // Three of a Kind
  if (counts[0] === 2 && counts[1] === 2) return 2; // Two Pair
  if (counts[0] === 2) return 1; // Pair
  return 0; // High Card
}

const lobbies = new Map();

module.exports = {
  name: 'holdem',
  aliases: ['texas', 'texasholdem', 'poker2'],
  description: 'Crie uma sala de Texas Hold\'em para até 4 jogadores! Use: C!holdem <buy-in>',
  
  async execute(message, args) {
    const userId = message.author.id;
    
    // Verificar se já tem lobby ativo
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
        { id: userId, name: message.author.username, coins: getUserCoins(userId), hand: [] }
      ],
      status: 'waiting',
      deck: [],
      communityCards: [],
      pot: buyIn,
      phase: 'pre-flop'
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
    
    // Verificar se já tá no jogo
    if (lobby.players.some(p => p.id === userId)) {
      return interaction.reply({ content: '❌ Você já está neste jogo!', ephemeral: true });
    }
    
    // Verificar se tá cheio
    if (lobby.players.length >= 4) {
      return interaction.reply({ content: '❌ O jogo está cheio!', ephemeral: true });
    }
    
    // Verificar se tem moedas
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
      folded: false,
      currentBet: 0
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
          value: `${lobby.players.length}/4 jogadores\n${lobby.status === 'waiting' ? 'Aguardando...' : 'Em andamento'}`,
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
    
  } else if (action === 'start') {
    if (interaction.user.id !== lobby.leader) {
      return interaction.reply({ content: '❌ Apenas o líder pode iniciar!', ephemeral: true });
    }
    
    if (lobby.players.length < 2) {
      return interaction.reply({ content: '❌ Precisa de pelo menos 2 jogadores!', ephemeral: true });
    }
    
    lobby.status = 'playing';
    lobby.deck = createDeck();
    
    // Distribuir cartas
    for (let player of lobby.players) {
      player.hand = [lobby.deck.pop(), lobby.deck.pop()];
      player.folded = false;
      player.currentBet = 0;
    }
    
    const embed = new EmbedBuilder()
      .setTitle('🎰 Texas Hold\'em - Começou!')
      .setColor(0xFF6600)
      .setDescription(`**Pote Total:** ${lobby.pot} moedas`)
      .addFields(
        {
          name: '🃏 Community Cards',
          value: 'Flop em breve...',
          inline: false
        },
        {
          name: '👥 Jogadores',
          value: lobby.players.map((p, i) => `${i + 1}. ${p.name} - 2 cartas`).join('\n'),
          inline: false
        }
      );
    
    // Mostrar cartas pra cada um
    for (let player of lobby.players) {
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle('🎰 Suas Cartas - Texas Hold\'em')
          .setColor(0x00AA00)
          .setDescription(`🃏 Cartas: ${player.hand[0].toString()} ${player.hand[1].toString()}\n\nPote: ${lobby.pot} moedas`)
          .setFooter({ text: `Aguardando outros jogadores...` });
        
        const user = await interaction.client.users.fetch(player.id);
        await user.send({ embeds: [dmEmbed] });
      } catch (err) {
        console.log(`Erro ao enviar DM para ${player.name}`);
      }
    }
    
    await interaction.update({ embeds: [embed], components: [] });
    
  } else if (action === 'cancel') {
    if (interaction.user.id !== lobby.leader) {
      return interaction.reply({ content: '❌ Apenas o líder pode cancelar o lobby!', ephemeral: true });
    }
    
    // Devolver moedas para todos
    for (let player of lobby.players) {
      addCoins(player.id, lobby.buyIn);
    }
    
    lobbies.delete(lobbyId);
    
    const embed = new EmbedBuilder()
      .setTitle('❌ Lobby Cancelado')
      .setColor(0xFF0000)
      .setDescription('O lobby foi cancelado pelo líder.\n\n✅ Moedas devolvidas para todos os jogadores!');
    
    await interaction.update({ embeds: [embed], components: [] });
  }
};
