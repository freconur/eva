const os = require('os');

const port = process.env.PORT || '3000';
const interfaces = os.networkInterfaces();
const lanAddresses = [];

for (const ifaceList of Object.values(interfaces)) {
  if (!ifaceList) continue;
  for (const details of ifaceList) {
    const isIPv4 = details.family === 'IPv4' || details.family === 4;
    if (isIPv4 && !details.internal) {
      lanAddresses.push(details.address);
    }
  }
}

if (lanAddresses.length > 0) {
  console.log('\n🌐 Acceso desde otros dispositivos en tu red local:');
  for (const ip of lanAddresses) {
    console.log(`   ➜ http://${ip}:${port}`);
  }
  console.log('');
}
