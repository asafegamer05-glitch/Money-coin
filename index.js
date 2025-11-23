const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

client.on('ready', () => {
  console.log(`Bot conectado como ${client.user.tag}!`);
});

client.on('messageCreate', (message) => {
  if (message.author.bot) return;
  
  if (message.content === '!ping') {
    message.reply('Pong!');
  }
});

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error('❌ ERRO: Token do Discord não encontrado!');
  console.log('Por favor, adicione a variável de ambiente DISCORD_TOKEN com o token do seu bot.');
  process.exit(1);
}

client.login(token).catch(error => {
  console.error('❌ Erro ao fazer login:', error);
  process.exit(1);
});
