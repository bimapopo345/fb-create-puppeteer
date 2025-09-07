# Facebook Mobile Bot 🤖

Bot Puppeteer yang dapat mengemulasi perangkat mobile dengan sempurna untuk mengakses Facebook (mbasic.facebook.com) dengan sesi persistent dan logging lengkap.

## ✨ Fitur Utama

- **Emulasi Mobile Sempurna**: User agent, viewport, dan DPR sesuai perangkat asli
- **Persistent Sessions**: Sesi dan cookies tetap tersimpan antar restart
- **Logging Lengkap**: Request/response, console, network, dan timing
- **Error Monitoring**: Rekam error JS, status, dan timing
- **CLI Interface**: Opsi lengkap untuk kustomisasi
- **Multi-Device Support**: iPhone 12, iPhone 13 Pro, Samsung Galaxy S21, dll.

## 🚀 Quick Start

### Instalasi

```bash
# Clone atau copy project files
npm install

# Atau install dependencies manual
npm install puppeteer commander chalk winston
```

### Penggunaan Dasar

```bash
# Jalankan dengan default settings (iPhone 12)
npm start

# Jalankan dengan device tertentu
npm start -- --device iPhone13Pro

# Jalankan dengan login otomatis
npm start -- --email your@email.com --password yourpassword

# Jalankan dalam mode visible (non-headless)
npm run dev

# Jalankan demo mode
npm start -- --demo --screenshot
```

## 📱 Device yang Didukung

- `iPhone12` - iPhone 12 (default)
- `iPhone13Pro` - iPhone 13 Pro
- `iPhone14` - iPhone 14
- `SamsungGalaxyS21` - Samsung Galaxy S21
- `PixelXL` - Google Pixel XL

## ⚙️ Opsi CLI Lengkap

```bash
node src/index.js [options]

Options:
  --headless [value]        Run browser in headless mode (default: true)
  --device <device>         Device to emulate (default: iPhone12)
  --baseUrl <url>          Base URL untuk Facebook (default: https://mbasic.facebook.com)
  --slowMo <ms>            Slow down operations by specified milliseconds (default: 0)
  --retries <count>        Number of retries for failed operations (default: 3)
  --timeout <ms>           Timeout for operations in milliseconds (default: 30000)
  --userDataDir <path>     Path to user data directory (default: ./user-data)
  --email <email>          Email for login (optional)
  --password <password>    Password for login (optional)
  --screenshot             Take screenshot after operations
  --verbose                Enable verbose logging
  --demo                   Run demo mode with predefined actions
  -V, --version            output the version number
  -h, --help               display help for command
```

## 💻 Penggunaan Programmatic

```javascript
const { FacebookBot, devices, logger } = require('./src/index');

async function example() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false,
    slowMo: 100,
    retries: 3
  });

  try {
    // Initialize bot
    await bot.initialize();
    
    // Login (optional)
    await bot.login('your@email.com', 'password');
    
    // Navigate to page
    await bot.navigateToPage('/');
    
    // Get page info
    const info = await bot.getPageInfo();
    console.log('Page info:', info);
    
    // Take screenshot
    await bot.takeScreenshot();
    
    // Interact with elements
    await bot.clickElement('a[href="/home.php"]');
    await bot.typeText('input[name="q"]', 'search query');
    
  } catch (error) {
    logger.error('Error:', error);
  } finally {
    await bot.close();
  }
}

example();
```

## 📊 Logging & Monitoring

Bot ini menyediakan logging yang sangat lengkap:

### Console Logs
- JavaScript console messages
- Error dan warning dari browser
- Network requests dan responses

### File Logs
- `logs/combined.log` - Semua log activities
- `logs/error.log` - Khusus error logs

### Network Monitoring
- Request/response timing
- Status codes
- Resource types dan sizes
- Failed requests

### Screenshots
- Otomatis tersimpan di folder `screenshots/`
- Format: `screenshot-YYYY-MM-DDTHH-mm-ss.png`

## 🔧 Konfigurasi Advanced

### Custom Device Configuration

```javascript
// Tambahkan device baru di src/config/devices.js
const customDevice = {
  name: 'Custom iPhone',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)...',
  viewport: {
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    isLandscape: false
  }
};
```

### Browser Launch Options

Bot menggunakan optimasi khusus untuk mobile emulation:

```javascript
const launchOptions = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--force-device-scale-factor=3',
  '--user-agent=...'
];
```

## 📁 Struktur Project

```
facebook-mobile-bot/
├── src/
│   ├── config/
│   │   └── devices.js          # Konfigurasi perangkat mobile
│   ├── core/
│   │   ├── browser.js          # Browser manager dengan emulasi
│   │   └── facebook-bot.js     # Main bot class
│   ├── utils/
│   │   └── logger.js           # Winston logger configuration
│   ├── cli.js                  # Command line interface
│   └── index.js                # Entry point
├── logs/                       # Log files
├── screenshots/                # Screenshot outputs
├── user-data/                  # Persistent browser data
├── package.json
└── README.md
```

## 🛡️ Security & Best Practices

- **Persistent Sessions**: Cookies dan session data tersimpan aman
- **Rate Limiting**: Built-in delays dan retry mechanisms
- **Error Handling**: Comprehensive error catching dan logging
- **Mobile Detection**: Perfect mobile emulation untuk bypass detection

## 🐛 Troubleshooting

### Browser tidak terbuka
```bash
# Install dependencies yang missing
sudo apt-get install -y gconf-service libasound2 libatk1.0-0 libc6 libcairo2
```

### Login gagal
- Pastikan credentials benar
- Check logs untuk error messages
- Coba dengan `--slowMo 500` untuk debugging

### Network errors
- Check internet connection
- Increase timeout: `--timeout 60000`
- Enable verbose logging: `--verbose`

## 📝 Examples

### Basic Usage
```bash
# Jalankan bot dengan iPhone 12
npm start

# Jalankan dengan screenshot
npm start -- --screenshot --demo
```

### Advanced Usage
```bash
# Custom configuration
node src/index.js \
  --device SamsungGalaxyS21 \
  --baseUrl https://mbasic.facebook.com \
  --slowMo 200 \
  --retries 5 \
  --screenshot \
  --verbose
```

## 🤝 Contributing

Silakan buat issue atau pull request untuk improvements!

## 📄 License

MIT License - silakan gunakan untuk project apapun.