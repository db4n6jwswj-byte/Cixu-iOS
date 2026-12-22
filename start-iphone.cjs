const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { toQR } = require('toqr');
const { PNG } = require('pngjs');

process.chdir(__dirname);
const port = 8082;
const lan = Object.entries(os.networkInterfaces())
  .filter(([name]) => !/vEthernet|VMware|VirtualBox|Tailscale|Loopback|Meta|VPN|TUN\d*$/i.test(name))
  .flatMap(([, interfaces]) => interfaces)
  .filter(ip => ip.family === 'IPv4' && !ip.internal &&
    /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address));
const host = process.env.REACT_NATIVE_PACKAGER_HOSTNAME || lan[0]?.address;
if (!host) {
  console.error('没有找到局域网地址。请连接路由器，再重新启动。');
  process.exit(1);
}

const address = host + ':' + port;
const url = 'exp://' + address;
const qrFile = path.resolve(__dirname, 'iPhone-QR.png');
function writeQR() {
  const data = toQR(url);
  const n = Math.sqrt(data.length);
  const scale = 10;
  const size = (n + 8) * scale;
  const image = new PNG({ width: size, height: size });
  image.data.fill(255);
  for (let y = 0; y < n * scale; y++) {
    for (let x = 0; x < n * scale; x++) {
      if (data[Math.floor(y / scale) * n + Math.floor(x / scale)]) {
        const offset = ((y + 4 * scale) * size + x + 4 * scale) * 4;
        image.data.fill(0, offset, offset + 3);
      }
    }
  }
  fs.writeFileSync(qrFile, PNG.sync.write(image));
  console.log('iPhone 相机扫码  ' + url + '\n二维码文件  ' + qrFile);
}

async function start() {
  const response = await fetch('http://127.0.0.1:' + port + '/', {
    headers: { 'expo-platform': 'ios', accept: 'application/expo+json' },
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  }).catch(e => {
    if (e.cause?.code !== 'ECONNREFUSED') throw e;
  });
  if (response) {
    const manifest = await response.json().catch(() => null);
    const client = manifest?.extra?.expoClient;
    if (client?.slug !== require('./app.json').expo.slug || client.hostUri !== address ||
        manifest.extra.expoGo?.developer?.projectRoot !== __dirname) {
      throw new Error('词序的 8082 端口已占用或局域网地址已更改。请先停止词序预览，再重新启动。');
    }
    writeQR();
    console.log('预览已在运行，打开 iPhone-QR.png 即可扫码。');
    return;
  }
  process.env.REACT_NATIVE_PACKAGER_HOSTNAME = host;
  writeQR();
  process.argv = [process.execPath, require.resolve('expo/bin/cli'), 'start', '--go', '--lan', '--port', String(port), ...process.argv.slice(2)];
  require('expo/bin/cli');
}
start().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
