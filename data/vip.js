const fs = require('fs');
const path = require('path');
const filePath = path.join(__dirname, 'vip.json');

function readData() {
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '{}');
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function isVIP(userId) {
  const data = readData();
  return data[userId]?.vip || false;
}

function setVIP(userId, vip = true) {
  const data = readData();
  if (!data[userId]) data[userId] = {};
  data[userId].vip = vip;
  writeData(data);
}

module.exports = { isVIP, setVIP };
