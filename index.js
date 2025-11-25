const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.commands = new Collection();
client.aliases = new Collection(); // pra aliases

// asafgamee-Carregar comandos da pasta 'commands'
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(`./commands/${file}`);
  client.commands.set(command.name, command);

  if (command.aliases && Array.isArray(command.aliases)) {
    command.aliases.forEach(alias => {
      client.aliases.set(alias, command.name);
    });
  }
}

client.on('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}!`);
  console.log(`📊 Estou em ${client.guilds.cache.size} servidor(es)`);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ ERRO: Token do Discord não encontrado!');
  process.exit(1);
}

// rt-PREFIXO ATUAL
// asafgamer- mudei o prefixo pra C!
const prefix = 'C!';

client.on('messageCreate', message => {
  // Verificar se o bot foi mencionado DIRETAMENTE (não reply)
  if (message.mentions.has(client.user) && !message.author.bot && !message.reference) {
    const { EmbedBuilder } = require('discord.js');
    
    const aboutEmbed = new EmbedBuilder()
      .setTitle('👋 Olá! Sou o Money Coin Bot')
      .setColor(0xFFD700)
      .setDescription('Um bot de economia e cassino para Discord!')
      .addFields(
        {
          name: '🎮 Funcionalidades',
          value: 
            '💰 Sistema de economia com moedas\n' +
            '🎰 Jogos de cassino (slot, coinflip, roleta, blackjack)\n' +
            '⭐ Sistema VIP com benefícios\n' +
            '🏆 Ranking global de moedas',
          inline: false
        },
        {
          name: '📝 Prefixo',
          value: `\`${prefix}\` (exemplo: \`${prefix}help\`)`,
          inline: false
        },
        {
          name: '👨‍💻 Criador: asafgamer_123',
          value: 
            '🤖 Gosta de programar bots e fazer jogos\n' +
            '🎵 Fez músicas algumas vezes\n' +
            '🚪 Bateu recorde mundial em **"Doors but kinda Cheap and Shorter"**\n' +
            '⚠️ Perdeu o recorde para um adm que ganhou usando poder de adm 😭',
          inline: false
        },
        {
          name: '📖 Como usar',
          value: `Digite \`${prefix}help\` para ver todos os comandos disponíveis!`,
          inline: false
        }
      )
      .setFooter({
        text: 'Money Coin Bot | Feito com ❤️',
        iconURL: client.user.displayAvatarURL()
      })
      .setTimestamp();

    return message.reply({ embeds: [aboutEmbed] });
  }

  if (!message.content.startsWith(prefix) || message.author.bot) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  let commandName = args.shift().toLowerCase();

  // Verifica se é alias
  if (client.aliases.has(commandName)) {
    commandName = client.aliases.get(commandName);
  }

  const command = client.commands.get(commandName);
  if (!command) return;

  try {
    command.execute(message, args);
  } catch (error) {
    console.error(error);
    message.reply('❌ Ocorreu um erro ao executar esse comando!');
  }
});

// Event para buttons e select menus
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton() && !interaction.isStringSelectMenu()) return;

  // Procurar todos os comandos que têm handleInteraction
  for (const command of client.commands.values()) {
    if (command.handleInteraction) {
      try {
        command.handleInteraction(interaction, client);
      } catch (error) {
        console.error(error);
      }
    }
  }
});

client.login(token).catch(error => {
  console.error('❌ Erro ao fazer login:', error);
  process.exit(1);
});